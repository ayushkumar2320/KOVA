from decimal import Decimal

from fastapi import HTTPException
from pydantic import ValidationError
import pytest

from app.schemas.product import (
    ProductCreate,
    ProductFilterParams,
    ProductUpdate,
    ProductVariantCreate,
)


def test_product_schema_rejects_discount_above_price():
    with pytest.raises(ValidationError):
        ProductCreate(
            name="Bad Tee",
            slug="bad-tee",
            price=Decimal("50.00"),
            discount_price=Decimal("60.00"),
        )


def test_product_schema_rejects_duplicate_variants():
    with pytest.raises(ValidationError):
        ProductCreate(
            name="Dup Tee",
            slug="dup-tee",
            price=Decimal("50.00"),
            variants=[
                ProductVariantCreate(color="Obsidian", size="L", stock=3),
                ProductVariantCreate(color="obsidian", size="l", stock=5),
            ],
        )


@pytest.mark.asyncio
async def test_product_crud_filtering_sorting_and_pagination(services, seeded_catalog):
    ps = services["product"]

    # Public list with pagination
    page1 = await ps.list_products(ProductFilterParams(page=1, page_size=1, sort="price_asc"))
    assert page1.total == 2
    assert page1.total_pages == 2
    assert page1.items[0].slug == "core-280-oversized-tee"
    assert page1.items[0].effective_price == Decimal("49.00")
    assert page1.items[0].total_stock == 7

    # Filter by category + color + in_stock
    res = await ps.list_products(
        ProductFilterParams(category="hoodies", color="Graphite", in_stock=True)
    )
    assert res.total == 0

    # Filter by search
    search_res = await ps.list_products(ProductFilterParams(search="fleece"))
    assert search_res.total == 1
    assert search_res.items[0].slug == "heavy-480-oversized-hoodie"

    # Duplicate slug rejected (409)
    with pytest.raises(HTTPException) as exc:
        await ps.create_product(
            ProductCreate(
                name="Duplicate",
                slug="core-280-oversized-tee",
                price=Decimal("40.00"),
            )
        )
    assert exc.value.status_code == 409

    # Update invalid discount relative to existing price rejected (422)
    with pytest.raises(HTTPException) as exc_d:
        await ps.update_product(
            seeded_catalog["tee"].id,
            ProductUpdate(discount_price=Decimal("99.00")),
        )
    assert exc_d.value.status_code == 422

    # Soft delete hides product from public endpoints
    await ps.delete_product(seeded_catalog["tee"].id, hard_delete=False)
    with pytest.raises(HTTPException) as exc_404:
        await ps.get_product_by_id(seeded_catalog["tee"].id, include_inactive=False)
    assert exc_404.value.status_code == 404

    admin_view = await ps.get_product_by_id(seeded_catalog["tee"].id, include_inactive=True)
    assert admin_view.is_active is False


@pytest.mark.asyncio
async def test_variant_uniqueness_and_stock_update(services, seeded_catalog):
    ps = services["product"]
    tee_id = seeded_catalog["tee"].id

    with pytest.raises(HTTPException) as exc:
        await ps.add_variant(tee_id, ProductVariantCreate(color="Obsidian", size="L", stock=10))
    assert exc.value.status_code == 409

    created = await ps.add_variant(tee_id, ProductVariantCreate(color="Bone", size="S", stock=4))
    updated = await ps.update_variant_stock(created.id, 15)
    assert updated.stock == 15
