from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status

from app.schemas.cart import CartItemAdd, CartItemResponse, CartItemUpdate, CartResponse


def _effective_unit_price(product) -> Decimal:
    raw = product.discount_price if product.discount_price is not None else product.price
    return Decimal(str(raw)).quantize(Decimal("0.01"))


class CartService:
    def __init__(self, cart_repo, product_repo, db=None) -> None:
        self.cart_repo = cart_repo
        self.product_repo = product_repo
        self.db = db

    def _build_response(self, cart) -> CartResponse:
        items: list[CartItemResponse] = []
        subtotal = Decimal("0.00")
        item_count = 0

        for ci in cart.items:
            variant = ci.variant
            product = variant.product
            unit_price = _effective_unit_price(product)
            line_total = (unit_price * ci.quantity).quantize(Decimal("0.01"))
            subtotal += line_total
            item_count += ci.quantity
            images = product.images or []
            items.append(
                CartItemResponse(
                    id=ci.id,
                    variant_id=variant.id,
                    product_id=product.id,
                    product_name=product.name,
                    product_slug=product.slug,
                    image=images[0] if images else None,
                    color=variant.color,
                    size=variant.size,
                    unit_price=unit_price,
                    quantity=ci.quantity,
                    available_stock=int(variant.stock or 0),
                    line_total=line_total,
                )
            )

        return CartResponse(
            id=cart.id,
            items=items,
            item_count=item_count,
            subtotal=subtotal.quantize(Decimal("0.01")),
        )

    async def get_cart(self, user_id: UUID) -> CartResponse:
        cart = await self.cart_repo.get_or_create(user_id)
        if self.db is not None:
            await self.db.commit()
        return self._build_response(cart)

    async def add_item(self, user_id: UUID, payload: CartItemAdd) -> CartResponse:
        variant = await self.product_repo.get_variant_by_id(payload.variant_id)
        if variant is None or variant.product is None or not variant.product.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product variant not found or unavailable",
            )

        cart = await self.cart_repo.get_or_create(user_id)
        existing = await self.cart_repo.get_item_by_cart_and_variant(
            cart.id, payload.variant_id
        )
        new_qty = payload.quantity + (existing.quantity if existing else 0)
        available = int(variant.stock or 0)
        if new_qty > available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock. Only {available} unit(s) available.",
            )

        if existing is not None:
            await self.cart_repo.update_item_quantity(existing, new_qty)
        else:
            await self.cart_repo.add_item(cart.id, payload.variant_id, payload.quantity)

        if self.db is not None:
            await self.db.commit()
        refreshed = await self.cart_repo.get_by_user_id(user_id)
        return self._build_response(refreshed or cart)

    async def update_item(
        self, user_id: UUID, item_id: int, payload: CartItemUpdate
    ) -> CartResponse:
        item = await self.cart_repo.get_item_by_id(item_id)
        if item is None or item.cart.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found",
            )

        variant = item.variant
        if variant is None or variant.product is None or not variant.product.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This product is no longer available",
            )

        available = int(variant.stock or 0)
        if payload.quantity > available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock. Only {available} unit(s) available.",
            )

        await self.cart_repo.update_item_quantity(item, payload.quantity)
        if self.db is not None:
            await self.db.commit()
        refreshed = await self.cart_repo.get_by_user_id(user_id)
        return self._build_response(refreshed)

    async def remove_item(self, user_id: UUID, item_id: int) -> CartResponse:
        item = await self.cart_repo.get_item_by_id(item_id)
        if item is None or item.cart.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found",
            )
        await self.cart_repo.remove_item(item)
        if self.db is not None:
            await self.db.commit()
        refreshed = await self.cart_repo.get_or_create(user_id)
        return self._build_response(refreshed)

    async def clear_cart(self, user_id: UUID) -> CartResponse:
        cart = await self.cart_repo.get_or_create(user_id)
        await self.cart_repo.clear_cart(cart.id)
        if self.db is not None:
            await self.db.commit()
        refreshed = await self.cart_repo.get_by_user_id(user_id)
        return self._build_response(refreshed or cart)
