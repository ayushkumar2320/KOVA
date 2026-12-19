from fastapi import APIRouter, Depends, Query, status

from app.dependencies.auth import get_current_user
from app.dependencies.services import get_order_service
from app.schemas.auth import AuthenticatedUser
from app.schemas.common import PaginatedResponse
from app.schemas.order import OrderCreate, OrderResponse
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post(
    "",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Place order from authenticated user's persisted cart",
)
async def checkout_order(
    payload: OrderCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return await service.checkout_from_cart(current_user.id, payload)


@router.get(
    "",
    response_model=PaginatedResponse[OrderResponse],
    summary="List authenticated user's orders",
)
async def list_my_orders(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> PaginatedResponse[OrderResponse]:
    return await service.list_my_orders(current_user.id, page, page_size)


@router.get(
    "/{order_id}",
    response_model=OrderResponse,
    summary="Get a single order belonging to the authenticated user",
)
async def get_my_order(
    order_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return await service.get_my_order(current_user.id, order_id)


@router.post(
    "/{order_id}/cancel",
    response_model=OrderResponse,
    summary="Cancel an order and restore variant stock",
)
async def cancel_my_order(
    order_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return await service.cancel_my_order(current_user.id, order_id)
