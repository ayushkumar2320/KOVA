from supabase import AsyncClient

from app.database.records import CategoryRecord


class CategoryRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    async def list_all(self) -> list[CategoryRecord]:
        resp = (
            await self.client.table("categories")
            .select("*")
            .order("name", desc=False)
            .execute()
        )
        return [CategoryRecord.from_row(row) for row in (resp.data or [])]

    async def get_by_id(self, category_id: int) -> CategoryRecord | None:
        resp = (
            await self.client.table("categories")
            .select("*")
            .eq("id", category_id)
            .limit(1)
            .execute()
        )
        return CategoryRecord.from_row(resp.data[0]) if resp.data else None

    async def get_by_slug(self, slug: str) -> CategoryRecord | None:
        resp = (
            await self.client.table("categories")
            .select("*")
            .eq("slug", slug)
            .limit(1)
            .execute()
        )
        return CategoryRecord.from_row(resp.data[0]) if resp.data else None

    async def get_by_name(self, name: str) -> CategoryRecord | None:
        resp = (
            await self.client.table("categories")
            .select("*")
            .eq("name", name)
            .limit(1)
            .execute()
        )
        return CategoryRecord.from_row(resp.data[0]) if resp.data else None

    async def create(self, name: str, slug: str) -> CategoryRecord:
        resp = (
            await self.client.table("categories")
            .insert({"name": name, "slug": slug})
            .execute()
        )
        return CategoryRecord.from_row(resp.data[0])

    async def update(self, category: CategoryRecord, data: dict) -> CategoryRecord:
        resp = (
            await self.client.table("categories")
            .update(data)
            .eq("id", category.id)
            .execute()
        )
        return CategoryRecord.from_row(resp.data[0])

    async def delete(self, category: CategoryRecord) -> None:
        await self.client.table("categories").delete().eq("id", category.id).execute()
