from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field, computed_field, model_validator

from app.models.product import FitType, ProductCategory, ProductSize


class ProductColor(BaseModel):
    """Represents a colorway offered for a clothing product."""

    name: str = Field(..., min_length=1, max_length=50, examples=["Obsidian"])
    hex: str = Field(
        ...,
        pattern=r"^#[0-9A-Fa-f]{6}$",
        examples=["#141414"],
        description="Hex color code (e.g., #141414)",
    )
    images: List[str] = Field(
        default_factory=list,
        description="Optional color-specific image URLs or asset paths",
    )


class ProductVariantStock(BaseModel):
    """Inventory stock entry for a specific color and size combination."""

    color: str = Field(..., min_length=1, max_length=50, examples=["Obsidian"])
    size: ProductSize = Field(..., examples=["L"])
    stock: int = Field(..., ge=0, examples=[12])
    sku: Optional[str] = Field(
        default=None,
        max_length=80,
        examples=["KOVA-TEE-01-OBS-L"],
    )


class ProductBase(BaseModel):
    """Core clothing-specific product attributes."""

    name: str = Field(..., min_length=2, max_length=120, examples=["Core 280 Oversized Tee"])
    slug: str = Field(
        ...,
        min_length=2,
        max_length=140,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        examples=["core-280-oversized-tee-obsidian"],
    )
    description: str = Field(
        ...,
        min_length=10,
        max_length=2000,
        examples=["Heavyweight boxy tee cut with drop shoulders and thick ribbed collar."],
    )
    category: ProductCategory = Field(..., examples=["Tees"])
    subcategory: Optional[str] = Field(
        default=None,
        max_length=60,
        examples=["Oversized Tees"],
    )
    price: float = Field(..., gt=0, examples=[58.0])
    discount: float = Field(
        default=0.0,
        ge=0,
        le=95,
        description="Discount percentage (0 to 95)",
        examples=[10.0],
    )
    images: List[str] = Field(..., min_length=1, examples=[["/images/tee-oversized-black.jpg"]])
    available_colors: List[ProductColor] = Field(..., min_length=1)
    available_sizes: List[ProductSize] = Field(
        ...,
        min_length=1,
        examples=[["XS", "S", "M", "L", "XL", "XXL"]],
    )
    variants: List[ProductVariantStock] = Field(
        ...,
        min_length=1,
        description="Stock count for each (color, size) combination",
    )
    fabric: str = Field(
        ...,
        min_length=2,
        max_length=120,
        examples=["100% Organic Combed Cotton"],
    )
    gsm: Optional[str] = Field(
        default=None,
        max_length=60,
        examples=["280 GSM Heavyweight Jersey"],
    )
    fit_type: FitType = Field(..., examples=["Boxy Oversized"])
    is_active: bool = Field(default=True)

    @model_validator(mode="after")
    def validate_variant_combinations(self) -> "ProductBase":
        valid_colors = {c.name for c in self.available_colors}
        valid_sizes = set(self.available_sizes)
        seen_pairs: set[tuple[str, str]] = set()

        for variant in self.variants:
            if variant.color not in valid_colors:
                raise ValueError(
                    f"Variant color '{variant.color}' is not in available_colors"
                )
            if variant.size not in valid_sizes:
                raise ValueError(
                    f"Variant size '{variant.size}' is not in available_sizes"
                )
            pair = (variant.color, variant.size)
            if pair in seen_pairs:
                raise ValueError(
                    f"Duplicate stock entry for color '{variant.color}' and size '{variant.size}'"
                )
            seen_pairs.add(pair)

        return self


class ProductCreate(ProductBase):
    """Schema for creating a new product document."""


class ProductUpdate(BaseModel):
    """Schema for partial product updates."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, min_length=10, max_length=2000)
    category: Optional[ProductCategory] = None
    subcategory: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    discount: Optional[float] = Field(default=None, ge=0, le=95)
    images: Optional[List[str]] = Field(default=None, min_length=1)
    available_colors: Optional[List[ProductColor]] = Field(default=None, min_length=1)
    available_sizes: Optional[List[ProductSize]] = Field(default=None, min_length=1)
    variants: Optional[List[ProductVariantStock]] = None
    fabric: Optional[str] = None
    gsm: Optional[str] = None
    fit_type: Optional[FitType] = None
    is_active: Optional[bool] = None


class ProductResponse(ProductBase):
    """Public product schema returned by API endpoints."""

    id: str = Field(..., examples=["6763f8b2a9d4c123456789ab"])
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def discounted_price(self) -> float:
        return round(self.price * (1 - self.discount / 100), 2)

    @computed_field
    @property
    def total_stock(self) -> int:
        return sum(v.stock for v in self.variants)
