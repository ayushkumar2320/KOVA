from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.wishlist import Wishlist


class WishlistRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_by_user(self, user_id: UUID) -> list[Wishlist]:
        result = await self.db.execute(
            select(Wishlist)
            .options(selectinload(Wishlist.product))
            .where(Wishlist.user_id == user_id)
            .order_by(Wishlist.created_at.desc(), Wishlist.id.desc())
        )
        return list(result.scalars().all())

    async def get_entry(self, user_id: UUID, product_id: int) -> Wishlist | None:
        result = await self.db.execute(
            select(Wishlist)
            .options(selectinload(Wishlist.product))
            .where(Wishlist.user_id == user_id, Wishlist.product_id == product_id)
        )
        return result.scalar_one_or_none()

    async def add(self, user_id: UUID, product_id: int) -> Wishlist:
        entry = Wishlist(user_id=user_id, product_id=product_id)
        self.db.add(entry)
        await self.db.flush()
        loaded = await self.get_entry(user_id, product_id)
        return loaded or entry

    async def remove(self, entry: Wishlist) -> None:
        await self.db.delete(entry)
        await self.db.flush()
