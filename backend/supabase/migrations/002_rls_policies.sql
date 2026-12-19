-- KOVA® Streetwear — Hardened Least-Privilege RLS Policies & GRANTs (v2)
-- Run once in Supabase Dashboard -> SQL Editor AFTER 001_rpc_transactions.sql.
--
-- Security model (defense-in-depth):
--   - Enables RLS on all 10 public tables (deny-by-default).
--   - `anon`: READ-ONLY on active public catalog (`categories`, `products`,
--     `product_variants`) and public `reviews`. Zero access to private tables or RPCs.
--   - `authenticated`:
--       * Catalog (`categories`, `products`, `product_variants`): READ-ONLY via PostgREST.
--         All admin mutations go exclusively through FastAPI (`service_role` + `require_admin`).
--       * `profiles`: SELECT own (or admin all); column-level UPDATE (full_name, phone) ONLY.
--         Hardened trigger blocks role changes even if UPDATE is somehow attempted.
--       * `carts`, `cart_items`, `wishlists`: owner-only CRUD via `auth.uid()`.
--       * `orders`, `order_items`: SELECT own (or admin all). Zero direct client writes;
--         order creation & cancellation execute exclusively via secured FastAPI RPCs.
--       * `reviews`: public SELECT; owner INSERT (active products only) / UPDATE / DELETE.
--   - `service_role`: retains full privileges granted in 001_rpc_transactions.sql
--     (REVOKE statements below target ONLY `anon` and `authenticated`).
--   - `anon` policies never invoke `public.is_admin()`, avoiding 42501 errors on inactive rows.

-- 1. Safe admin check helper (no RLS recursion, fixed search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- 2. Hardened role-escalation trigger (handles NULL claim safely + blocks self-role changes)
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role
       AND COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       AND NOT (public.is_admin() AND NEW.id <> auth.uid())
    THEN
        RAISE EXCEPTION 'ROLE_CHANGE_FORBIDDEN: users cannot modify their own role'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_role_self_escalation();

-- 3. Enable RLS on all 10 tables
ALTER TABLE public.categories       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews          ENABLE ROW LEVEL SECURITY;

-- 4. Least-privilege GRANTs (`service_role` and `postgres` are untouched)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Anonymous: read-only on public catalog & reviews
GRANT SELECT ON TABLE
    public.categories,
    public.products,
    public.product_variants,
    public.reviews
TO anon;

-- Authenticated: read-only on catalog, orders & order_items
GRANT SELECT ON TABLE
    public.categories,
    public.products,
    public.product_variants,
    public.orders,
    public.order_items
TO authenticated;

-- Authenticated profiles: column-level UPDATE on permitted self-service fields only
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, phone) ON TABLE public.profiles TO authenticated;

-- Authenticated user-owned resources (strictly scoped by RLS below)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.carts,
    public.cart_items,
    public.wishlists,
    public.reviews
TO authenticated;

-- Dynamically grant USAGE, SELECT on the exact ID sequences for user-writable tables
-- (works safely for both SERIAL and GENERATED AS IDENTITY columns)
DO $$
DECLARE
    tbl text;
    seq_name text;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['carts', 'cart_items', 'wishlists', 'reviews']
    LOOP
        seq_name := pg_get_serial_sequence('public.' || tbl, 'id');
        IF seq_name IS NOT NULL THEN
            EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO authenticated', seq_name);
        END IF;
    END LOOP;
END;
$$;

-- 5. Clean up any earlier/overlapping policies before recreating
DROP POLICY IF EXISTS categories_public_read ON public.categories;
DROP POLICY IF EXISTS categories_admin_all ON public.categories;
DROP POLICY IF EXISTS products_public_read_active ON public.products;
DROP POLICY IF EXISTS products_anon_read_active ON public.products;
DROP POLICY IF EXISTS products_auth_read ON public.products;
DROP POLICY IF EXISTS products_admin_all ON public.products;
DROP POLICY IF EXISTS variants_public_read_active ON public.product_variants;
DROP POLICY IF EXISTS variants_anon_read_active ON public.product_variants;
DROP POLICY IF EXISTS variants_auth_read ON public.product_variants;
DROP POLICY IF EXISTS variants_admin_all ON public.product_variants;
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS carts_owner_all ON public.carts;
DROP POLICY IF EXISTS cart_items_owner_all ON public.cart_items;
DROP POLICY IF EXISTS wishlists_owner_all ON public.wishlists;
DROP POLICY IF EXISTS orders_select_own_or_admin ON public.orders;
DROP POLICY IF EXISTS orders_admin_update ON public.orders;
DROP POLICY IF EXISTS order_items_select_own_or_admin ON public.order_items;
DROP POLICY IF EXISTS reviews_public_read ON public.reviews;
DROP POLICY IF EXISTS reviews_owner_insert ON public.reviews;
DROP POLICY IF EXISTS reviews_owner_update ON public.reviews;
DROP POLICY IF EXISTS reviews_owner_delete ON public.reviews;

-- 6. Recreate non-overlapping least-privilege RLS policies

-- categories: public read (all admin writes go through FastAPI service_role)
CREATE POLICY categories_public_read ON public.categories
    FOR SELECT TO anon, authenticated
    USING (true);

-- products: split anon vs authenticated so `anon` never evaluates `is_admin()`
CREATE POLICY products_anon_read_active ON public.products
    FOR SELECT TO anon
    USING (is_active IS TRUE);

CREATE POLICY products_auth_read ON public.products
    FOR SELECT TO authenticated
    USING (is_active IS TRUE OR public.is_admin());

-- product_variants: split anon vs authenticated so `anon` never evaluates `is_admin()`
CREATE POLICY variants_anon_read_active ON public.product_variants
    FOR SELECT TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_variants.product_id AND p.is_active IS TRUE
        )
    );

CREATE POLICY variants_auth_read ON public.product_variants
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_variants.product_id
              AND (p.is_active IS TRUE OR public.is_admin())
        )
    );

-- profiles: owner read/update own permitted fields; admin read all
CREATE POLICY profiles_select_own_or_admin ON public.profiles
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_update_own ON public.profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- carts: strictly owner
CREATE POLICY carts_owner_all ON public.carts
    FOR ALL TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- cart_items: strictly via owning cart
CREATE POLICY cart_items_owner_all ON public.cart_items
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.carts c
            WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.carts c
            WHERE c.id = cart_items.cart_id AND c.user_id = auth.uid()
        )
    );

-- wishlists: strictly owner
CREATE POLICY wishlists_owner_all ON public.wishlists
    FOR ALL TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- orders: owner read (or admin read). All mutations go through FastAPI service_role RPCs.
CREATE POLICY orders_select_own_or_admin ON public.orders
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

-- order_items: owner read via order (or admin read). Zero direct client writes.
CREATE POLICY order_items_select_own_or_admin ON public.order_items
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = order_items.order_id
              AND (o.user_id = auth.uid() OR public.is_admin())
        )
    );

-- reviews: public read; owner insert (active products only) / update / delete (admin can delete)
CREATE POLICY reviews_public_read ON public.reviews
    FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY reviews_owner_insert ON public.reviews
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = reviews.product_id AND p.is_active IS TRUE
        )
    );

CREATE POLICY reviews_owner_update ON public.reviews
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY reviews_owner_delete ON public.reviews
    FOR DELETE TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());
