from decimal import Decimal
from typing import Any
from uuid import UUID

from supabase import AsyncClient

from app.database.records import OrderRecord


class OrderRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    _ORDER_SELECT = "*, order_items(*)"

    async def create_from_cart_rpc(
        self, user_id: UUID, shipping_address: dict[str, Any]
    ) -> OrderRecord:
        """Execute atomic PostgreSQL checkout RPC (`create_order_from_cart`)."""
        resp = await self.client.rpc(
            "create_order_from_cart",
            {
                "p_user_id": str(user_id),
                "p_shipping_address": shipping_address,
            },
        ).execute()
        return OrderRecord.from_row(resp.data)

    async def cancel_and_restore_stock_rpc(
        self, order_id: int, actor_user_id: UUID, *, is_admin: bool = False
    ) -> OrderRecord:
        """Execute atomic PostgreSQL cancellation & stock restore RPC."""
        resp = await self.client.rpc(
            "cancel_order_and_restore_stock",
            {
                "p_order_id": order_id,
                "p_actor_user_id": str(actor_user_id),
                "p_is_admin": is_admin,
            },
        ).execute()
        return OrderRecord.from_row(resp.data)

    async def admin_dashboard_summary_rpc(
        self, low_stock_threshold: int = 5
    ) -> dict[str, Any]:
        """Single-round-trip admin dashboard summary RPC."""
        resp = await self.client.rpc(
            "admin_dashboard_summary",
            {"p_low_stock_threshold": low_stock_threshold},
        ).execute()
        return dict(resp.data or {})

    async def get_by_id(self, order_id: int) -> OrderRecord | None:
        resp = (
            await self.client.table("orders")
            .select(self._ORDER_SELECT)
            .eq("id", order_id)
            .limit(1)
            .execute()
        )
        return OrderRecord.from_row(resp.data[0]) if resp.data else None

    async def list_by_user(
        self, user_id: UUID, page: int = 1, page_size: int = 20
    ) -> tuple[list[OrderRecord], int]:
        start = (page - 1) * page_size
        end = start + page_size - 1
        resp = (
            await self.client.table("orders")
            .select(self._ORDER_SELECT, count="exact")
            .eq("user_id", str(user_id))
            .order("created_at", desc=True)
            .order("id", desc=True)
            .range(start, end)
            .execute()
        )
        items = [OrderRecord.from_row(r) for r in (resp.data or [])]
        return items, int(resp.count if resp.count is not None else len(items))

    async def list_all(
        self,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[OrderRecord], int]:
        start = (page - 1) * page_size
        end = start + page_size - 1
        query = self.client.table("orders").select(self._ORDER_SELECT, count="exact")
        if status:
            query = query.eq("status", status)
        resp = (
            await query.order("created_at", desc=True)
            .order("id", desc=True)
            .range(start, end)
            .execute()
        )
        items = [OrderRecord.from_row(r) for r in (resp.data or [])]
        return items, int(resp.count if resp.count is not None else len(items))

    async def update_status(
        self,
        order: OrderRecord,
        status: str | None = None,
        payment_status: str | None = None,
    ) -> OrderRecord:
        payload: dict[str, Any] = {}
        if status is not None:
            payload["status"] = status
        if payment_status is not None:
            payload["payment_status"] = payment_status
        if payload:
            await self.client.table("orders").update(payload).eq("id", order.id).execute()
        loaded = await self.get_by_id(order.id)
        return loaded or order

    async def summary_stats(self) -> dict[str, Any]:
        rpc_data = await self.admin_dashboard_summary_rpc()
        return {
            "total_orders": int(rpc_data.get("total_orders", 0)),
            "pending_orders": int(rpc_data.get("pending_orders", 0)),
            "total_revenue": Decimal(str(rpc_data.get("total_revenue", "0.00"))).quantize(
                Decimal("0.01")
            ),
        }
