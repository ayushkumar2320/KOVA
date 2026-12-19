from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.cart import Cart, CartItem
from app.models.product import ProductVariant


class CartRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def _cart_options(self):
        return (
            selectinload(Cart.items)
            .selectinload(CartItem.variant)
            .selectinload(ProductVariant.product),
        )

    async def get_by_user_id(self, user_id: UUID) -> Cart | None:
        result = await self.db.execute(
            select(Cart).options(*self._cart_options()).where(Cart.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_or_create(self, user_id: UUID) -> Cart:
        cart = await self.get_by_user_id(user_id)
        if cart is not None:
            return cart
        cart = Cart(user_id=user_id)
        self.db.add(cart)
        await self.db.flush()
        loaded = await self.get_by_user_id(user_id)
        return loaded or cart

    async def get_item_by_id(self, item_id: int) -> CartItem | None:
        result = await self.db.execute(
            select(CartItem)
            .options(
                selectinload(CartItem.cart),
                selectinload(CartItem.variant).selectinload(ProductVariant.product),
            )
            .where(CartItem.id == item_id)
        )
        return result.scalar_one_or_none()

    async def get_item_by_cart_and_variant(
        self, cart_id: int, variant_id: int
    ) -> CartItem | None:
        result = await self.db.execute(
            select(CartItem).where(
                CartItem.cart_id == cart_id,
                CartItem.variant_id == variant_id,
            )
        )
        return result.scalar_one_or_none()

    async def add_item(self, cart_id: int, variant_id: int, quantity: int) -> CartItem:
        item = CartItem(cart_id=cart_id, variant_id=variant_id, quantity=quantity)
        self.db.add(item)
        await self.db.flush()
        await self.db.refresh(item)
        return item

    async def update_item_quantity(self, item: CartItem, quantity: int) -> CartItem:
        item.quantity = quantity
        await self.db.flush()
        await self.db.refresh(item)
        return item

    async def remove_item(self, item: CartItem) -> None:
        await self.db.delete(item)
        await self.db.flush()

    async def clear_cart(self, cart_id: int) -> None:
        await self.db.execute(delete(CartItem).where(CartItem.cart_id == cart_id))
        await self.db.flush()
