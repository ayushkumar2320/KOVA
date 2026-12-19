from uuid import UUID

from supabase import AsyncClient

from app.database.records import ProfileRecord


class ProfileRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    async def get_by_id(self, user_id: UUID) -> ProfileRecord | None:
        resp = (
            await self.client.table("profiles")
            .select("*")
            .eq("id", str(user_id))
            .limit(1)
            .execute()
        )
        return ProfileRecord.from_row(resp.data[0]) if resp.data else None

    async def list_all(
        self, page: int = 1, page_size: int = 20
    ) -> tuple[list[ProfileRecord], int]:
        start = (page - 1) * page_size
        end = start + page_size - 1
        resp = (
            await self.client.table("profiles")
            .select("*", count="exact")
            .order("created_at", desc=True)
            .range(start, end)
            .execute()
        )
        items = [ProfileRecord.from_row(r) for r in (resp.data or [])]
        return items, int(resp.count if resp.count is not None else len(items))

    async def update_fields(self, profile: ProfileRecord, data: dict) -> ProfileRecord:
        resp = (
            await self.client.table("profiles")
            .update(data)
            .eq("id", str(profile.id))
            .execute()
        )
        return ProfileRecord.from_row(resp.data[0])

    async def count_all(self) -> int:
        resp = (
            await self.client.table("profiles")
            .select("id", count="exact")
            .limit(1)
            .execute()
        )
        return int(resp.count or 0)
