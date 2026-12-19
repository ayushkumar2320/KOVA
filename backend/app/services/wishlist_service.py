from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status

from app.schemas.wishlist import WishlistItemResponse, WishlistStatusResponse


def _to_item_response(entry) -> WishlistItemResponse:
    product = entry.product
    eff = product.discount_price if product.discount_price is not None else product.price
    return WishlistItemResponse(
        id=entry.id,
        product_id=product.id,
        name=product.name,
        slug=product.slug,
        price=Decimal(str(product.price)).quantize(Decimal("0.01")),
        discount_price=(
            Decimal(str(product.discount_price)).quantize(Decimal("0.01"))
            if product.discount_price is not None
            else None
        ),
        effective_price=Decimal(str(eff)).quantize(Decimal("0.01")),
        images=list(product.images or []),
        is_active=bool(product.is_active),
        created_at=entry.created_at,
    )


class WishlistService:
    def __init__(self, wishlist_repo, product_repo, db=None) -> None:
        self.wishlist_repo = wishlist_repo
        self.product_repo = product_repo
        self.db = db

    async def list_items(self, user_id: UUID) -> list[WishlistItemResponse]:
        entries = await self.wishlist_repo.list_by_user(user_id)
        return [_to_item_response(e) for e in entries if e.product is not None]

    async def add_item(self, user_id: UUID, product_id: int) -> WishlistStatusResponse:
        product = await self.product_repo.get_by_id(product_id)
        if product is None or not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        existing = await self.wishlist_repo.get_entry(user_id, product_id)
        if existing is not None:
            return WishlistStatusResponse(
                product_id=product_id,
                in_wishlist=True,
                item=_to_item_response(existing),
            )
        entry = await self.wishlist_repo.add(user_id, product_id)
        if self.db is not None:
            await self.db.commit()
        return WishlistStatusResponse(
            product_id=product_id,
            in_wishlist=True,
            item=_to_item_response(entry),
        )

    async def remove_item(self, user_id: UUID, product_id: int) -> WishlistStatusResponse:
        existing = await self.wishlist_repo.get_entry(user_id, product_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product is not in your wishlist",
            )
        await self.wishlist_repo.remove(existing)
        if self.db is not None:
            await self.db.commit()
        return WishlistStatusResponse(product_id=product_id, in_wishlist=False, item=None)
