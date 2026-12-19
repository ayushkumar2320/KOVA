from fastapi import APIRouter, Depends

from app.dependencies.services import get_product_service
from app.schemas.product import CategoryResponse
from app.services.product_service import ProductService

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryResponse], summary="List all categories")
async def list_categories(
    service: ProductService = Depends(get_product_service),
) -> list[CategoryResponse]:
    return await service.list_categories()


@router.get("/{slug}", response_model=CategoryResponse, summary="Get category by slug")
async def get_category(
    slug: str,
    service: ProductService = Depends(get_product_service),
) -> CategoryResponse:
    return await service.get_category_by_slug(slug)
