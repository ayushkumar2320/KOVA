from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field


class WishlistItemResponse(BaseModel):
    id: int
    product_id: int
    name: str
    slug: str
    price: Decimal
    discount_price: Optional[Decimal] = None
    effective_price: Decimal
    images: List[str] = Field(default_factory=list)
    is_active: bool = True
    created_at: Optional[datetime] = None


class WishlistStatusResponse(BaseModel):
    product_id: int
    in_wishlist: bool
    item: Optional[WishlistItemResponse] = None
