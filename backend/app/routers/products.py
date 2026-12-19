from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.dependencies.services import get_product_service
from app.schemas.common import PaginatedResponse
from app.schemas.product import (
    ProductFilterParams,
    ProductResponse,
    ProductSort,
    ProductVariantResponse,
)
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["Products"])


@router.get(
    "",
    response_model=PaginatedResponse[ProductResponse],
    summary="List, filter, search, sort, and paginate active products",
)
async def list_products(
    category: Optional[str] = Query(default=None, description="Category slug"),
    category_id: Optional[int] = Query(default=None, gt=0),
    search: Optional[str] = Query(default=None, max_length=120),
    color: Optional[str] = Query(default=None, max_length=50),
    size: Optional[str] = Query(default=None, max_length=10),
    min_price: Optional[Decimal] = Query(default=None, ge=0),
    max_price: Optional[Decimal] = Query(default=None, ge=0),
    in_stock: Optional[bool] = Query(default=None),
    sort: ProductSort = Query(default="newest"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    service: ProductService = Depends(get_product_service),
) -> PaginatedResponse[ProductResponse]:
    filters = ProductFilterParams(
        category=category,
        category_id=category_id,
        search=search,
        color=color,
        size=size,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        is_active=True,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return await service.list_products(filters, include_inactive=False)


@router.get(
    "/id/{product_id}",
    response_model=ProductResponse,
    summary="Get active product by numeric ID",
)
async def get_product_by_id(
    product_id: int,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return await service.get_product_by_id(product_id, include_inactive=False)


@router.get(
    "/{product_id}/variants",
    response_model=list[ProductVariantResponse],
    summary="List color/size variants and stock for an active product",
)
async def list_product_variants(
    product_id: int,
    service: ProductService = Depends(get_product_service),
) -> list[ProductVariantResponse]:
    return await service.list_variants(product_id, include_inactive=False)


@router.get(
    "/{slug}",
    response_model=ProductResponse,
    summary="Get active product by slug",
)
async def get_product_by_slug(
    slug: str,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return await service.get_product_by_slug(slug, include_inactive=False)
