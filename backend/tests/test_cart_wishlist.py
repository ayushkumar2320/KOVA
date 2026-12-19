from decimal import Decimal

from fastapi import HTTPException
import pytest

from app.schemas.cart import CartItemAdd, CartItemUpdate


@pytest.mark.asyncio
async def test_cart_operations_stock_limit_and_ownership(services, users, seeded_catalog):
    cs = services["cart"]
    alice = users["customer"]
    bob = users["other"]
    tee_m = next(v for v in seeded_catalog["tee"].variants if v.size == "M")  # stock=5

    # Add 2 -> effective_price is discount_price 49.00 -> subtotal 98.00
    cart = await cs.add_item(alice.id, CartItemAdd(variant_id=tee_m.id, quantity=2))
    assert cart.item_count == 2
    assert cart.subtotal == Decimal("98.00")

    # Adding 4 more exceeds stock 5 -> 409
    with pytest.raises(HTTPException) as exc:
        await cs.add_item(alice.id, CartItemAdd(variant_id=tee_m.id, quantity=4))
    assert exc.value.status_code == 409

    # Ownership check: Bob cannot modify or delete Alice's cart item -> 404
    item_id = cart.items[0].id
    with pytest.raises(HTTPException) as exc_own:
        await cs.update_item(bob.id, item_id, CartItemUpdate(quantity=1))
    assert exc_own.value.status_code == 404

    # Alice updates quantity to 3 -> 147.00
    updated = await cs.update_item(alice.id, item_id, CartItemUpdate(quantity=3))
    assert updated.subtotal == Decimal("147.00")

    # Remove & verify empty
    cleared = await cs.remove_item(alice.id, item_id)
    assert cleared.item_count == 0
    assert cleared.subtotal == Decimal("0.00")


@pytest.mark.asyncio
async def test_wishlist_idempotent_add_list_remove(services, users, seeded_catalog):
    ws = services["wishlist"]
    user = users["customer"]
    tee_id = seeded_catalog["tee"].id

    first = await ws.add_item(user.id, tee_id)
    second = await ws.add_item(user.id, tee_id)
    assert first.in_wishlist is True and second.in_wishlist is True
    assert first.item.effective_price == Decimal("49.00")

    items = await ws.list_items(user.id)
    assert len(items) == 1

    removed = await ws.remove_item(user.id, tee_id)
    assert removed.in_wishlist is False
    assert await ws.list_items(user.id) == []
