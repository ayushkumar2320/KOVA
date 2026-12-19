from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, computed_field, model_validator

ProductSize = Literal["XS", "S", "M", "L", "XL", "XXL"]
ProductSort = Literal["newest", "price_asc", "price_desc", "name_asc"]


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, examples=["Oversized Tees"])
    slug: str = Field(
        ...,
        min_length=2,
        max_length=100,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        examples=["oversized-tees"],
    )


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    slug: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
    )


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[datetime] = None


class ProductVariantBase(BaseModel):
    """Stock entry for a specific color and size combination."""

    color: str = Field(..., min_length=1, max_length=50, examples=["Obsidian"])
    size: str = Field(..., min_length=1, max_length=10, examples=["L"])
    stock: int = Field(default=0, ge=0, examples=[12])


class ProductVariantCreate(ProductVariantBase):
    pass


class ProductVariantUpdate(BaseModel):
    color: Optional[str] = Field(default=None, min_length=1, max_length=50)
    size: Optional[str] = Field(default=None, min_length=1, max_length=10)
    stock: Optional[int] = Field(default=None, ge=0)


class StockUpdateRequest(BaseModel):
    stock: int = Field(..., ge=0, description="New authoritative stock quantity")


class ProductVariantResponse(ProductVariantBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    stock: int = 0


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

    @model_validator(mode="after")
    def validate_discount_price(self) -> "ProductBase":
        if self.discount_price is not None and self.discount_price > self.price:
            raise ValueError("discount_price cannot exceed price")
        return self


class ProductCreate(ProductBase):
    variants: List[ProductVariantCreate] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_unique_variants(self) -> "ProductCreate":
        seen: set[tuple[str, str]] = set()
        for variant in self.variants:
            key = (variant.color.strip().lower(), variant.size.strip().upper())
            if key in seen:
                raise ValueError(
                    f"Duplicate variant for color '{variant.color}' and size '{variant.size}'"
                )
            seen.add(key)
        return self


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    slug: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=200,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
    )
    category_id: Optional[int] = None
    description: Optional[str] = Field(default=None, max_length=4000)
    price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    discount_price: Optional[Decimal] = Field(default=None, ge=0, decimal_places=2)
    fabric: Optional[str] = Field(default=None, max_length=100)
    fit: Optional[str] = Field(default=None, max_length=100)
    images: Optional[List[str]] = None
    is_active: Optional[bool] = None

    @model_validator(mode="after")
    def validate_discount_pair(self) -> "ProductUpdate":
        if (
            self.price is not None
            and self.discount_price is not None
            and self.discount_price > self.price
        ):
            raise ValueError("discount_price cannot exceed price")
        return self


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: Optional[datetime] = None
    category: Optional[CategoryResponse] = None
    variants: List[ProductVariantResponse] = Field(default_factory=list)

    @computed_field
    @property
    def effective_price(self) -> Decimal:
        return self.discount_price if self.discount_price is not None else self.price

    @computed_field
    @property
    def total_stock(self) -> int:
        return sum(int(v.stock or 0) for v in self.variants)


class ProductFilterParams(BaseModel):
    """Query filter options for product listing."""

    category: Optional[str] = None
    category_id: Optional[int] = None
    search: Optional[str] = None
    color: Optional[str] = None
    size: Optional[str] = None
    min_price: Optional[Decimal] = Field(default=None, ge=0)
    max_price: Optional[Decimal] = Field(default=None, ge=0)
    in_stock: Optional[bool] = None
    is_active: Optional[bool] = True
    sort: ProductSort = "newest"
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=12, ge=1, le=100)

    @model_validator(mode="after")
    def validate_price_bounds(self) -> "ProductFilterParams":
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price cannot exceed max_price")
        return self
