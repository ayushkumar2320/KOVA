"""Lightweight record dataclasses hydrated from Supabase PostgREST JSON rows.

Preserves clean compatibility with existing Pydantic v2 schemas (`from_attributes=True`)
and service business logic without coupling runtime code to SQLAlchemy ORM sessions.
"""

from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID


def _parse_dt(value: Any) -> datetime | None:
    if value is None or isinstance(value, datetime):
        return value
    if isinstance(value, str):
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    return None


def _parse_decimal(value: Any, default: str = "0.00") -> Decimal:
    if value is None:
        return Decimal(default)
    return Decimal(str(value)).quantize(Decimal("0.01"))


@dataclass
class CategoryRecord:
    id: int
    name: str
    slug: str
    created_at: datetime | None = None

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "CategoryRecord":
        return cls(
            id=int(row["id"]),
            name=row["name"],
            slug=row["slug"],
            created_at=_parse_dt(row.get("created_at")),
        )


@dataclass
class ProfileRecord:
    id: UUID
    full_name: str | None = None
    phone: str | None = None
    role: str = "customer"
    created_at: datetime | None = None

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "ProfileRecord":
        raw_role = row.get("role") or "customer"
        return cls(
            id=UUID(str(row["id"])),
            full_name=row.get("full_name"),
            phone=row.get("phone"),
            role=raw_role if raw_role in ("customer", "admin") else "customer",
            created_at=_parse_dt(row.get("created_at")),
        )


@dataclass
class ProductVariantRecord:
    id: int
    product_id: int
    color: str
    size: str
    stock: int = 0
    product: "ProductRecord | None" = None

    @classmethod
    def from_row(cls, row: dict[str, Any], product: "ProductRecord | None" = None) -> "ProductVariantRecord":
        embedded_product = row.get("products")
        resolved_product = product
        if resolved_product is None and isinstance(embedded_product, dict):
            resolved_product = ProductRecord.from_row(embedded_product)
        return cls(
            id=int(row["id"]),
            product_id=int(row["product_id"]),
            color=row["color"],
            size=row["size"],
            stock=int(row["stock"] or 0),
            product=resolved_product,
        )


@dataclass
class ProductRecord:
    id: int
    name: str
    slug: str
    price: Decimal
    category_id: int | None = None
    description: str | None = None
    discount_price: Decimal | None = None
    fabric: str | None = None
    fit: str | None = None
    images: list[str] = field(default_factory=list)
    is_active: bool = True
    created_at: datetime | None = None
    category: CategoryRecord | None = None
    variants: list[ProductVariantRecord] = field(default_factory=list)

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "ProductRecord":
        cat_raw = row.get("categories")
        cat = CategoryRecord.from_row(cat_raw) if isinstance(cat_raw, dict) else None
        product = cls(
            id=int(row["id"]),
            name=row["name"],
            slug=row["slug"],
            category_id=int(row["category_id"]) if row.get("category_id") is not None else None,
            description=row.get("description"),
            price=_parse_decimal(row["price"]),
            discount_price=(
                _parse_decimal(row["discount_price"])
                if row.get("discount_price") is not None
                else None
            ),
            fabric=row.get("fabric"),
            fit=row.get("fit"),
            images=list(row.get("images") or []),
            is_active=bool(row.get("is_active", True)),
            created_at=_parse_dt(row.get("created_at")),
            category=cat,
        )
        variants_raw = row.get("product_variants") or []
        product.variants = [
            ProductVariantRecord.from_row(v, product=product)
            for v in variants_raw
            if isinstance(v, dict)
        ]
        return product


@dataclass
class CartItemRecord:
    id: int
    cart_id: int
    variant_id: int
    quantity: int
    cart: "CartRecord | None" = None
    variant: ProductVariantRecord | None = None

    @classmethod
    def from_row(cls, row: dict[str, Any], cart: "CartRecord | None" = None) -> "CartItemRecord":
        cart_raw = row.get("carts")
        resolved_cart = cart
        if resolved_cart is None and isinstance(cart_raw, dict):
            resolved_cart = CartRecord(
                id=int(cart_raw["id"]),
                user_id=UUID(str(cart_raw["user_id"])),
                created_at=_parse_dt(cart_raw.get("created_at")),
            )
        var_raw = row.get("product_variants")
        variant = ProductVariantRecord.from_row(var_raw) if isinstance(var_raw, dict) else None
        return cls(
            id=int(row["id"]),
            cart_id=int(row["cart_id"]),
            variant_id=int(row["variant_id"]),
            quantity=int(row["quantity"]),
            cart=resolved_cart,
            variant=variant,
        )


@dataclass
class CartRecord:
    id: int
    user_id: UUID
    created_at: datetime | None = None
    items: list[CartItemRecord] = field(default_factory=list)

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "CartRecord":
        cart = cls(
            id=int(row["id"]),
            user_id=UUID(str(row["user_id"])),
            created_at=_parse_dt(row.get("created_at")),
        )
        items_raw = row.get("cart_items") or []
        cart.items = [
            CartItemRecord.from_row(ci, cart=cart)
            for ci in items_raw
            if isinstance(ci, dict)
        ]
        return cart


@dataclass
class WishlistRecord:
    id: int
    user_id: UUID
    product_id: int
    created_at: datetime | None = None
    product: ProductRecord | None = None

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "WishlistRecord":
        prod_raw = row.get("products")
        product = ProductRecord.from_row(prod_raw) if isinstance(prod_raw, dict) else None
        return cls(
            id=int(row["id"]),
            user_id=UUID(str(row["user_id"])),
            product_id=int(row["product_id"]),
            created_at=_parse_dt(row.get("created_at")),
            product=product,
        )


@dataclass
class OrderItemRecord:
    id: int
    order_id: int
    product_id: int
    variant_id: int | None
    quantity: int
    price: Decimal

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "OrderItemRecord":
        return cls(
            id=int(row["id"]),
            order_id=int(row["order_id"]),
            product_id=int(row["product_id"]),
            variant_id=int(row["variant_id"]) if row.get("variant_id") is not None else None,
            quantity=int(row["quantity"]),
            price=_parse_decimal(row["price"]),
        )


@dataclass
class OrderRecord:
    id: int
    user_id: UUID
    total_amount: Decimal
    shipping_address: dict[str, Any]
    status: str = "pending"
    payment_status: str = "pending"
    created_at: datetime | None = None
    items: list[OrderItemRecord] = field(default_factory=list)

    @classmethod
    def from_row(cls, row: dict[str, Any]) -> "OrderRecord":
        items_raw = row.get("order_items") or row.get("items") or []
        return cls(
            id=int(row["id"]),
            user_id=UUID(str(row["user_id"])),
            total_amount=_parse_decimal(row["total_amount"]),
            shipping_address=dict(row.get("shipping_address") or {}),
            status=row.get("status") or "pending",
            payment_status=row.get("payment_status") or "pending",
            created_at=_parse_dt(row.get("created_at")),
            items=[OrderItemRecord.from_row(i) for i in items_raw if isinstance(i, dict)],
        )
