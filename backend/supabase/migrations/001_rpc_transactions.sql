-- KOVA® Streetwear — Atomic Transactional RPC Functions for Supabase PostgreSQL
-- Run once in Supabase Dashboard -> SQL Editor.
--
-- Security model:
--   - All functions run as SECURITY INVOKER with a fixed search_path = public.
--   - Execution is REVOKED from PUBLIC, anon, and authenticated roles and
--     GRANTED exclusively to service_role (used server-side by FastAPI only).
--   - Every function validates ownership, active product state, stock levels,
--     and authoritative DB prices inside one atomic PostgreSQL transaction.

-- 0. Ensure backend-only `service_role` has required table & sequence privileges
--    (Do NOT grant broad write privileges to anon/authenticated; RLS policies in
--     002_rls_policies.sql enforce least-privilege access for client roles.)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 1. Atomic checkout: creates an order from the user's persisted cart,
--    deducts variant stock with row-level locks (FOR UPDATE), clears cart_items,
--    and rolls back automatically if ANY item fails validation or lacks stock.
CREATE OR REPLACE FUNCTION public.create_order_from_cart(
    p_user_id uuid,
    p_shipping_address jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_cart_id bigint;
    v_order_id bigint;
    v_total numeric(10, 2) := 0;
    v_item_count integer := 0;
    v_item record;
    v_unit_price numeric(10, 2);
    v_result jsonb;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'USER_ID_REQUIRED' USING ERRCODE = '22023';
    END IF;

    IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object' THEN
        RAISE EXCEPTION 'INVALID_SHIPPING_ADDRESS' USING ERRCODE = '22023';
    END IF;

    -- Lock the user's cart
    SELECT c.id INTO v_cart_id
    FROM public.carts c
    WHERE c.user_id = p_user_id
    FOR UPDATE;

    IF v_cart_id IS NULL THEN
        RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
    END IF;

    -- Lock all referenced cart_items + variants in deterministic order to avoid deadlocks
    FOR v_item IN
        SELECT
            ci.id AS cart_item_id,
            ci.quantity,
            pv.id AS variant_id,
            pv.color,
            pv.size,
            pv.stock,
            p.id AS product_id,
            p.name AS product_name,
            p.price,
            p.discount_price,
            p.is_active
        FROM public.cart_items ci
        JOIN public.product_variants pv ON pv.id = ci.variant_id
        JOIN public.products p ON p.id = pv.product_id
        WHERE ci.cart_id = v_cart_id
        ORDER BY pv.id ASC
        FOR UPDATE OF pv, ci
    LOOP
        v_item_count := v_item_count + 1;

        IF NOT COALESCE(v_item.is_active, false) THEN
            RAISE EXCEPTION 'PRODUCT_UNAVAILABLE: % is no longer active', v_item.product_name
                USING ERRCODE = 'P0001';
        END IF;

        IF COALESCE(v_item.stock, 0) < v_item.quantity THEN
            RAISE EXCEPTION 'INSUFFICIENT_STOCK: % (%, %) has only % left',
                v_item.product_name, v_item.color, v_item.size, COALESCE(v_item.stock, 0)
                USING ERRCODE = 'P0001';
        END IF;

        v_unit_price := COALESCE(v_item.discount_price, v_item.price);
        v_total := v_total + (v_unit_price * v_item.quantity);
    END LOOP;

    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
    END IF;

    -- Insert order with server-computed total_amount
    INSERT INTO public.orders (
        user_id,
        total_amount,
        status,
        payment_status,
        shipping_address
    )
    VALUES (
        p_user_id,
        round(v_total, 2),
        'pending',
        'pending',
        p_shipping_address
    )
    RETURNING id INTO v_order_id;

    -- Insert order_items with authoritative DB prices and deduct variant stock
    FOR v_item IN
        SELECT
            ci.quantity,
            pv.id AS variant_id,
            p.id AS product_id,
            COALESCE(p.discount_price, p.price) AS unit_price
        FROM public.cart_items ci
        JOIN public.product_variants pv ON pv.id = ci.variant_id
        JOIN public.products p ON p.id = pv.product_id
        WHERE ci.cart_id = v_cart_id
        ORDER BY pv.id ASC
    LOOP
        INSERT INTO public.order_items (
            order_id,
            product_id,
            variant_id,
            quantity,
            price
        )
        VALUES (
            v_order_id,
            v_item.product_id,
            v_item.variant_id,
            v_item.quantity,
            round(v_item.unit_price, 2)
        );

        UPDATE public.product_variants
        SET stock = stock - v_item.quantity
        WHERE id = v_item.variant_id AND stock >= v_item.quantity;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'INSUFFICIENT_STOCK: concurrent update detected'
                USING ERRCODE = 'P0001';
        END IF;
    END LOOP;

    -- Clear cart items atomically inside the same transaction
    DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

    SELECT jsonb_build_object(
        'id', o.id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'status', o.status,
        'payment_status', o.payment_status,
        'shipping_address', o.shipping_address,
        'created_at', o.created_at,
        'order_items', COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'id', oi.id,
                        'order_id', oi.order_id,
                        'product_id', oi.product_id,
                        'variant_id', oi.variant_id,
                        'quantity', oi.quantity,
                        'price', oi.price
                    )
                    ORDER BY oi.id
                )
                FROM public.order_items oi
                WHERE oi.order_id = o.id
            ),
            '[]'::jsonb
        )
    )
    INTO v_result
    FROM public.orders o
    WHERE o.id = v_order_id;

    RETURN v_result;
END;
$$;


-- 2. Atomic order cancellation & stock restoration (owner or admin only)
CREATE OR REPLACE FUNCTION public.cancel_order_and_restore_stock(
    p_order_id bigint,
    p_actor_user_id uuid,
    p_is_admin boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_order record;
    v_item record;
    v_result jsonb;
BEGIN
    SELECT o.* INTO v_order
    FROM public.orders o
    WHERE o.id = p_order_id
    FOR UPDATE;

    IF v_order.id IS NULL THEN
        RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
    END IF;

    IF NOT COALESCE(p_is_admin, false) AND v_order.user_id <> p_actor_user_id THEN
        RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
    END IF;

    IF v_order.status NOT IN ('pending', 'confirmed') THEN
        RAISE EXCEPTION 'INVALID_TRANSITION: order in status % cannot be cancelled', v_order.status
            USING ERRCODE = 'P0001';
    END IF;

    -- Restore stock for every variant in the order
    FOR v_item IN
        SELECT oi.variant_id, oi.quantity
        FROM public.order_items oi
        WHERE oi.order_id = p_order_id AND oi.variant_id IS NOT NULL
        ORDER BY oi.variant_id ASC
    LOOP
        UPDATE public.product_variants
        SET stock = COALESCE(stock, 0) + v_item.quantity
        WHERE id = v_item.variant_id;
    END LOOP;

    UPDATE public.orders
    SET status = 'cancelled'
    WHERE id = p_order_id;

    SELECT jsonb_build_object(
        'id', o.id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'status', o.status,
        'payment_status', o.payment_status,
        'shipping_address', o.shipping_address,
        'created_at', o.created_at,
        'order_items', COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'id', oi.id,
                        'order_id', oi.order_id,
                        'product_id', oi.product_id,
                        'variant_id', oi.variant_id,
                        'quantity', oi.quantity,
                        'price', oi.price
                    )
                    ORDER BY oi.id
                )
                FROM public.order_items oi
                WHERE oi.order_id = o.id
            ),
            '[]'::jsonb
        )
    )
    INTO v_result
    FROM public.orders o
    WHERE o.id = p_order_id;

    RETURN v_result;
END;
$$;


-- 3. Single-round-trip admin dashboard summary (service_role only)
CREATE OR REPLACE FUNCTION public.admin_dashboard_summary(
    p_low_stock_threshold integer DEFAULT 5
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
    SELECT jsonb_build_object(
        'total_products', (SELECT count(*)::int FROM public.products),
        'active_products', (SELECT count(*)::int FROM public.products WHERE is_active IS TRUE),
        'low_stock_variants', (SELECT count(*)::int FROM public.product_variants WHERE COALESCE(stock, 0) <= p_low_stock_threshold),
        'total_orders', (SELECT count(*)::int FROM public.orders),
        'pending_orders', (SELECT count(*)::int FROM public.orders WHERE status = 'pending'),
        'total_revenue', COALESCE((SELECT round(sum(total_amount), 2) FROM public.orders WHERE status <> 'cancelled'), 0.00),
        'total_users', (SELECT count(*)::int FROM public.profiles)
    );
$$;


-- Restrict RPC execution strictly to server-side service_role
REVOKE ALL ON FUNCTION public.create_order_from_cart(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_from_cart(uuid, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.cancel_order_and_restore_stock(bigint, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order_and_restore_stock(bigint, uuid, boolean) TO service_role;

REVOKE ALL ON FUNCTION public.admin_dashboard_summary(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_summary(integer) TO service_role;
