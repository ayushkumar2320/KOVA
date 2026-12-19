from datetime import datetime, timezone
from typing import Any, Literal

ProductCategory = Literal["Tees", "Hoodies"]
ProductSize = Literal["XS", "S", "M", "L", "XL", "XXL"]
FitType = Literal[
    "Boxy Oversized",
    "Relaxed Oversized",
    "Boxy Cropped Oversized",
    "Tailored Regular",
    "Relaxed Regular",
]


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def build_product_document(data: dict[str, Any]) -> dict[str, Any]:
    """Build a normalized MongoDB document for the `products` collection.

    Stock is stored per color+size combination inside `variants` so inventory
    updates can target exact SKUs atomically.
    """
    now = utc_now()
    variants: list[dict[str, Any]] = data.get("variants", [])
    total_stock = sum(int(v.get("stock", 0)) for v in variants)

    return {
        "name": data["name"],
        "slug": data["slug"],
        "description": data["description"],
        "category": data["category"],  # "Tees" | "Hoodies"
        "subcategory": data.get("subcategory"),
        "price": float(data["price"]),
        "discount": float(data.get("discount", 0.0)),  # percentage 0-100
        "images": list(data.get("images", [])),
        "available_colors": list(data.get("available_colors", [])),
        "available_sizes": list(data.get("available_sizes", [])),
        "variants": variants,  # [{"color": "Obsidian", "size": "L", "stock": 12, "sku": "..."}]
        "total_stock": total_stock,
        "fabric": data["fabric"],
        "gsm": data.get("gsm"),
        "fit_type": data["fit_type"],
        "is_active": bool(data.get("is_active", True)),
        "created_at": now,
        "updated_at": now,
    }
