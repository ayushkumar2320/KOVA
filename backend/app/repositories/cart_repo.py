from uuid import UUID

from supabase import AsyncClient

from app.database.records import CartItemRecord, CartRecord


class CartRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    _CART_SELECT = "*, cart_items(*, product_variants(*, products(*)))"

    async def get_by_user_id(self, user_id: UUID) -> CartRecord | None:
        resp = (
            await self.client.table("carts")
            .select(self._CART_SELECT)
            .eq("user_id", str(user_id))
            .limit(1)
            .execute()
        )
        return CartRecord.from_row(resp.data[0]) if resp.data else None

    async def get_or_create(self, user_id: UUID) -> CartRecord:
        existing = await self.get_by_user_id(user_id)
        if existing is not None:
            return existing
        resp = (
            await self.client.table("carts")
            .insert({"user_id": str(user_id)})
            .execute()
        )
        loaded = await self.get_by_user_id(user_id)
        return loaded or CartRecord.from_row(resp.data[0])

    async def get_item_by_id(self, item_id: int) -> CartItemRecord | None:
        resp = (
            await self.client.table("cart_items")
            .select("*, carts(*), product_variants(*, products(*))")
            .eq("id", item_id)
            .limit(1)
            .execute()
        )
        return CartItemRecord.from_row(resp.data[0]) if resp.data else None

    async def get_item_by_cart_and_variant(
        self, cart_id: int, variant_id: int
    ) -> CartItemRecord | None:
        resp = (
            await self.client.table("cart_items")
            .select("*")
            .eq("cart_id", cart_id)
            .eq("variant_id", variant_id)
            .limit(1)
            .execute()
        )
        return CartItemRecord.from_row(resp.data[0]) if resp.data else None

    async def add_item(self, cart_id: int, variant_id: int, quantity: int) -> CartItemRecord:
        resp = (
            await self.client.table("cart_items")
            .insert({"cart_id": cart_id, "variant_id": variant_id, "quantity": quantity})
            .execute()
        )
        return CartItemRecord.from_row(resp.data[0])

    async def update_item_quantity(
        self, item: CartItemRecord, quantity: int
    ) -> CartItemRecord:
        resp = (
            await self.client.table("cart_items")
            .update({"quantity": quantity})
            .eq("id", item.id)
            .execute()
        )
        return CartItemRecord.from_row(resp.data[0])

    async def remove_item(self, item: CartItemRecord) -> None:
        await self.client.table("cart_items").delete().eq("id", item.id).execute()

    async def clear_cart(self, cart_id: int) -> None:
        await self.client.table("cart_items").delete().eq("cart_id", cart_id).execute()
