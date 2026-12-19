from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status

from app.schemas.admin import DashboardSummary, ProfileRoleUpdate
from app.schemas.auth import ProfileResponse
from app.schemas.common import PaginatedResponse


class AdminService:
    def __init__(self, product_repo, order_repo, profile_repo, db=None) -> None:
        self.product_repo = product_repo
        self.order_repo = order_repo
        self.profile_repo = profile_repo
        self.db = db

    async def get_dashboard_summary(self) -> DashboardSummary:
        if hasattr(self.order_repo, "admin_dashboard_summary_rpc"):
            rpc_data = await self.order_repo.admin_dashboard_summary_rpc()
            if rpc_data:
                return DashboardSummary(
                    total_products=int(rpc_data.get("total_products", 0)),
                    active_products=int(rpc_data.get("active_products", 0)),
                    low_stock_variants=int(rpc_data.get("low_stock_variants", 0)),
                    total_orders=int(rpc_data.get("total_orders", 0)),
                    pending_orders=int(rpc_data.get("pending_orders", 0)),
                    total_revenue=Decimal(
                        str(rpc_data.get("total_revenue", "0.00"))
                    ).quantize(Decimal("0.01")),
                    total_users=int(rpc_data.get("total_users", 0)),
                )

        prod_stats = await self.product_repo.count_summary()
        order_stats = await self.order_repo.summary_stats()
        total_users = await self.profile_repo.count_all()
        return DashboardSummary(
            total_products=prod_stats["total_products"],
            active_products=prod_stats["active_products"],
            low_stock_variants=prod_stats["low_stock_variants"],
            total_orders=order_stats["total_orders"],
            pending_orders=order_stats["pending_orders"],
            total_revenue=order_stats["total_revenue"],
            total_users=total_users,
        )

    async def list_users(
        self, page: int = 1, page_size: int = 20
    ) -> PaginatedResponse[ProfileResponse]:
        profiles, total = await self.profile_repo.list_all(page, page_size)
        return PaginatedResponse.build(
            items=[ProfileResponse.model_validate(p) for p in profiles],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def update_user_role(
        self,
        acting_admin_id: UUID,
        target_user_id: UUID,
        payload: ProfileRoleUpdate,
    ) -> ProfileResponse:
        if acting_admin_id == target_user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrators cannot modify their own role",
            )
        profile = await self.profile_repo.get_by_id(target_user_id)
        if profile is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User profile not found",
            )
        updated = await self.profile_repo.update_fields(profile, {"role": payload.role})
        if self.db is not None:
            await self.db.commit()
        return ProfileResponse.model_validate(updated)
