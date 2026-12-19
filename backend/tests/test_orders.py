from decimal import Decimal

from fastapi import HTTPException
import pytest

from app.schemas.cart import CartItemAdd
from app.schemas.order import OrderCreate, OrderStatusUpdate, ShippingAddress


def _address() -> ShippingAddress:
    return ShippingAddress(
        full_name="Aarav Mehta",
        phone="9876543210",
        address_line1="14 Mercer Street",
        city="Mumbai",
        state="MH",
        postal_code="400001",
    )


@pytest.mark.asyncio
async def test_checkout_server_side_pricing_stock_deduction_and_cancel_restore(
    services, users, repos, seeded_catalog
):
    alice = users["customer"]
    bob = users["other"]
    tee_l = next(v for v in seeded_catalog["tee"].variants if v.size == "L")  # stock=2, eff price=49
    hoodie_l = next(v for v in seeded_catalog["hoodie"].variants if v.size == "L")  # stock=1, price=128

    await services["cart"].add_item(alice.id, CartItemAdd(variant_id=tee_l.id, quantity=2))
    await services["cart"].add_item(alice.id, CartItemAdd(variant_id=hoodie_l.id, quantity=1))

    order = await services["order"].checkout_from_cart(
        alice.id,
        OrderCreate(shipping_address=_address(), delivery_instructions="Leave at desk"),
    )

    # 2 * 49.00 + 1 * 128.00 = 226.00 (authoritative DB pricing)
    assert order.total_amount == Decimal("226.00")
    assert len(order.items) == 2
    assert (await repos["product"].get_variant_by_id(tee_l.id)).stock == 0
    assert (await repos["product"].get_variant_by_id(hoodie_l.id)).stock == 0
    assert (await services["cart"].get_cart(alice.id)).item_count == 0

    # Bob cannot read or cancel Alice's order
    with pytest.raises(HTTPException) as exc_bob:
        await services["order"].get_my_order(bob.id, order.id)
    assert exc_bob.value.status_code == 404

    # Invalid transition: pending -> delivered
    with pytest.raises(HTTPException) as exc_tr:
        await services["order"].admin_update_order(order.id, OrderStatusUpdate(status="delivered"))
    assert exc_tr.value.status_code == 409

    # Cancel restores stock
    cancelled = await services["order"].cancel_my_order(alice.id, order.id)
    assert cancelled.status == "cancelled"
    assert (await repos["product"].get_variant_by_id(tee_l.id)).stock == 2
    assert (await repos["product"].get_variant_by_id(hoodie_l.id)).stock == 1


@pytest.mark.asyncio
async def test_checkout_rolls_back_on_partial_stock_failure(
    services, users, repos, session, seeded_catalog
):
    alice = users["customer"]
    tee_m = next(v for v in seeded_catalog["tee"].variants if v.size == "M")  # stock=5
    hoodie_l = next(v for v in seeded_catalog["hoodie"].variants if v.size == "L")  # stock=1

    await services["cart"].add_item(alice.id, CartItemAdd(variant_id=tee_m.id, quantity=2))
    await services["cart"].add_item(alice.id, CartItemAdd(variant_id=hoodie_l.id, quantity=1))

    # Simulate another buyer depleting hoodie stock right before checkout
    hoodie_l.stock = 0
    rollbacks_before = session.rollbacks

    with pytest.raises(HTTPException) as exc:
        await services["order"].checkout_from_cart(
            alice.id, OrderCreate(shipping_address=_address())
        )
    assert exc.value.status_code == 409
    assert session.rollbacks == rollbacks_before + 1
    # Tee stock MUST be restored by rollback
    assert (await repos["product"].get_variant_by_id(tee_m.id)).stock == 5


@pytest.mark.asyncio
async def test_checkout_rejects_empty_cart(services, users):
    with pytest.raises(HTTPException) as exc:
        await services["order"].checkout_from_cart(
            users["customer"].id, OrderCreate(shipping_address=_address())
        )
    assert exc.value.status_code == 400
