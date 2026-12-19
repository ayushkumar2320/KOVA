from decimal import Decimal
from typing import Literal

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_products: int
    active_products: int
    low_stock_variants: int
    total_orders: int
    pending_orders: int
    total_revenue: Decimal
    total_users: int


class ProfileRoleUpdate(BaseModel):
    role: Literal["customer", "admin"]
