from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field


class CartItemAdd(BaseModel):
    variant_id: int = Field(..., gt=0)
    quantity: int = Field(default=1, ge=1, le=50)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1, le=50)


class CartItemResponse(BaseModel):
    id: int
    variant_id: int
    product_id: int
    product_name: str
    product_slug: str
    image: Optional[str] = None
    color: str
    size: str
    unit_price: Decimal
    quantity: int
    available_stock: int
    line_total: Decimal


class CartResponse(BaseModel):
    id: int
    items: List[CartItemResponse] = Field(default_factory=list)
    item_count: int = 0
    subtotal: Decimal = Decimal("0.00")
