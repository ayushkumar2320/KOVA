from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.dependencies.auth import require_admin
from app.dependencies.services import (
    get_admin_service,
    get_order_service,
    get_product_service,
)
from app.schemas.admin import DashboardSummary, ProfileRoleUpdate
from app.schemas.auth import AuthenticatedUser, ProfileResponse
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.order import OrderResponse, OrderStatus, OrderStatusUpdate
from app.schemas.product import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
    ProductCreate,
    ProductFilterParams,
    ProductResponse,
    ProductUpdate,
    ProductVariantCreate,
    ProductVariantResponse,
    ProductVariantUpdate,
    StockUpdateRequest,
)
from app.services.admin_service import AdminService
from app.services.order_service import OrderService
from app.services.product_service import ProductService

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


@router.get("/summary", response_model=DashboardSummary, summary="Admin dashboard summary metrics")
async def get_summary(
    service: AdminService = Depends(get_admin_service),
) -> DashboardSummary:
    return await service.get_dashboard_summary()


# --- Categories CRUD ---

@router.post(
    "/categories",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a category",
)
async def create_category(
    payload: CategoryCreate,
    service: ProductService = Depends(get_product_service),
) -> CategoryResponse:
    return await service.create_category(payload)


@router.patch(
    "/categories/{category_id}",
    response_model=CategoryResponse,
    summary="Update a category",
)
async def update_category(
    category_id: int,
    payload: CategoryUpdate,
    service: ProductService = Depends(get_product_service),
) -> CategoryResponse:
    return await service.update_category(category_id, payload)


@router.delete(
    "/categories/{category_id}",
    response_model=MessageResponse,
    summary="Delete a category",
)
async def delete_category(
    category_id: int,
    service: ProductService = Depends(get_product_service),
) -> MessageResponse:
    await service.delete_category(category_id)
    return MessageResponse(message="Category deleted")


# --- Products CRUD ---

@router.get(
    "/products",
    response_model=PaginatedResponse[ProductResponse],
    summary="List all products including inactive items",
)
async def admin_list_products(
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None, gt=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: ProductService = Depends(get_product_service),
) -> PaginatedResponse[ProductResponse]:
    filters = ProductFilterParams(
        is_active=is_active,
        search=search,
        category_id=category_id,
        page=page,
        page_size=page_size,
    )
    return await service.list_products(filters, include_inactive=True)


@router.post(
    "/products",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a product with optional variants",
)
async def create_product(
    payload: ProductCreate,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return await service.create_product(payload)


@router.patch(
    "/products/{product_id}",
    response_model=ProductResponse,
    summary="Update product details",
)
async def update_product(
    product_id: int,
    payload: ProductUpdate,
    service: ProductService = Depends(get_product_service),
) -> ProductResponse:
    return await service.update_product(product_id, payload)


@router.delete(
    "/products/{product_id}",
    response_model=MessageResponse,
    summary="Soft-delete (deactivate) or hard-delete a product",
)
async def delete_product(
    product_id: int,
    hard: bool = Query(default=False, description="Set true to permanently delete"),
    service: ProductService = Depends(get_product_service),
) -> MessageResponse:
    await service.delete_product(product_id, hard_delete=hard)
    return MessageResponse(message="Product deleted" if hard else "Product deactivated")


# --- Variants & Inventory ---

@router.post(
    "/products/{product_id}/variants",
    response_model=ProductVariantResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a color/size variant to a product",
)
async def add_variant(
    product_id: int,
    payload: ProductVariantCreate,
    service: ProductService = Depends(get_product_service),
) -> ProductVariantResponse:
    return await service.add_variant(product_id, payload)


@router.patch(
    "/products/{product_id}/variants/{variant_id}",
    response_model=ProductVariantResponse,
    summary="Update a product variant",
)
async def update_variant(
    product_id: int,
    variant_id: int,
    payload: ProductVariantUpdate,
    service: ProductService = Depends(get_product_service),
) -> ProductVariantResponse:
    return await service.update_variant(product_id, variant_id, payload)


@router.delete(
    "/products/{product_id}/variants/{variant_id}",
    response_model=MessageResponse,
    summary="Delete a product variant",
)
async def delete_variant(
    product_id: int,
    variant_id: int,
    service: ProductService = Depends(get_product_service),
) -> MessageResponse:
    await service.delete_variant(product_id, variant_id)
    return MessageResponse(message="Variant deleted")


@router.patch(
    "/variants/{variant_id}/stock",
    response_model=ProductVariantResponse,
    summary="Set exact inventory stock for a variant",
)
async def update_variant_stock(
    variant_id: int,
    payload: StockUpdateRequest,
    service: ProductService = Depends(get_product_service),
) -> ProductVariantResponse:
    return await service.update_variant_stock(variant_id, payload.stock)


# --- Orders Management ---

@router.get(
    "/orders",
    response_model=PaginatedResponse[OrderResponse],
    summary="List all orders (admin)",
)
async def list_all_orders(
    status_filter: Optional[OrderStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: OrderService = Depends(get_order_service),
) -> PaginatedResponse[OrderResponse]:
    return await service.list_all_orders(status_filter, page, page_size)


@router.patch(
    "/orders/{order_id}",
    response_model=OrderResponse,
    summary="Update order or payment status (admin)",
)
async def update_order(
    order_id: int,
    payload: OrderStatusUpdate,
    current_admin: AuthenticatedUser = Depends(require_admin),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return await service.admin_update_order(order_id, payload, acting_admin_id=current_admin.id)


# --- Users Management ---

@router.get(
    "/users",
    response_model=PaginatedResponse[ProfileResponse],
    summary="List user profiles (admin)",
)
async def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: AdminService = Depends(get_admin_service),
) -> PaginatedResponse[ProfileResponse]:
    return await service.list_users(page, page_size)


@router.patch(
    "/users/{user_id}/role",
    response_model=ProfileResponse,
    summary="Update another user's role (self-modification forbidden)",
)
async def update_user_role(
    user_id: UUID,
    payload: ProfileRoleUpdate,
    current_admin: AuthenticatedUser = Depends(require_admin),
    service: AdminService = Depends(get_admin_service),
) -> ProfileResponse:
    return await service.update_user_role(current_admin.id, user_id, payload)
