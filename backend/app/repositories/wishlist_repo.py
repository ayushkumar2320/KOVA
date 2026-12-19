from uuid import UUID

from supabase import AsyncClient

from app.database.records import WishlistRecord


class WishlistRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    async def list_by_user(self, user_id: UUID) -> list[WishlistRecord]:
        resp = (
            await self.client.table("wishlists")
            .select("*, products(*)")
            .eq("user_id", str(user_id))
            .order("created_at", desc=True)
            .order("id", desc=True)
            .execute()
        )
        return [WishlistRecord.from_row(r) for r in (resp.data or [])]

    async def get_entry(self, user_id: UUID, product_id: int) -> WishlistRecord | None:
        resp = (
            await self.client.table("wishlists")
            .select("*, products(*)")
            .eq("user_id", str(user_id))
            .eq("product_id", product_id)
            .limit(1)
            .execute()
        )
        return WishlistRecord.from_row(resp.data[0]) if resp.data else None

    async def add(self, user_id: UUID, product_id: int) -> WishlistRecord:
        await (
            self.client.table("wishlists")
            .insert({"user_id": str(user_id), "product_id": product_id})
            .execute()
        )
        loaded = await self.get_entry(user_id, product_id)
        if loaded is None:
            raise RuntimeError("Inserted wishlist item could not be loaded")
        return loaded

    async def remove(self, entry: WishlistRecord) -> None:
        await self.client.table("wishlists").delete().eq("id", entry.id).execute()
