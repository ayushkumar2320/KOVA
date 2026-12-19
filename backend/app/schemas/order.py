from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

OrderStatus = Literal["pending", "confirmed", "shipped", "delivered", "cancelled"]
PaymentStatus = Literal["pending", "paid", "failed", "refunded"]


class ShippingAddress(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: str = Field(..., min_length=5, max_length=20)
    address_line1: str = Field(..., min_length=4, max_length=250)
    address_line2: Optional[str] = Field(default=None, max_length=250)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=3, max_length=20)
    country: str = Field(default="India", min_length=2, max_length=100)


class OrderCreate(BaseModel):
    """Checkout request — strictly excludes client-submitted prices, totals, or items."""

    shipping_address: ShippingAddress
    delivery_instructions: Optional[str] = Field(default=None, max_length=500)


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    variant_id: Optional[int] = None
    quantity: int
    price: Decimal


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: UUID
    total_amount: Decimal
    status: str
    payment_status: str
    shipping_address: dict
    created_at: Optional[datetime] = None
    items: List[OrderItemResponse] = Field(default_factory=list)


class OrderStatusUpdate(BaseModel):
    status: Optional[OrderStatus] = None
    payment_status: Optional[PaymentStatus] = None
