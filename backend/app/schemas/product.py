from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, computed_field

ProductSize = Literal["XS", "S", "M", "L", "XL", "XXL"]


class ProductVariantBase(BaseModel):
    """Stock entry for a specific color and size combination."""

    color: str = Field(..., min_length=1, max_length=50, examples=["Obsidian"])
    size: str = Field(..., min_length=1, max_length=10, examples=["L"])
    stock: int = Field(default=0, ge=0, examples=[12])


class ProductVariantCreate(ProductVariantBase):
    pass


class ProductVariantResponse(ProductVariantBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    created_at: Optional[datetime] = None


class ProductBase(BaseModel):
    """Core clothing-specific product attributes aligned with `public.products`."""

    name: str = Field(..., min_length=2, max_length=200, examples=["Core 280 Oversized Tee"])
    slug: str = Field(
        ...,
        min_length=2,
        max_length=200,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        examples=["core-280-oversized-tee-obsidian"],
    )
    category_id: Optional[int] = Field(default=None)
    description: Optional[str] = Field(default=None, max_length=4000)
    price: Decimal = Field(..., ge=0, decimal_places=2, examples=["58.00"])
    discount_price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    fabric: Optional[str] = Field(default=None, max_length=100, examples=["100% Organic Cotton"])
    fit: Optional[str] = Field(default=None, max_length=100, examples=["Boxy Oversized"])
    images: List[str] = Field(default_factory=list)
    is_active: bool = Field(default=True)


class ProductCreate(ProductBase):
    variants: List[ProductVariantCreate] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category_id: Optional[int] = None
    description: Optional[str] = Field(default=None, max_length=4000)
    price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    discount_price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    fabric: Optional[str] = Field(default=None, max_length=100)
    fit: Optional[str] = Field(default=None, max_length=100)
    images: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[datetime] = None
    variants: List[ProductVariantResponse] = Field(default_factory=list)

    @computed_field
    @property
    def total_stock(self) -> int:
        return sum(v.stock for v in self.variants)
