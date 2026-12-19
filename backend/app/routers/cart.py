from fastapi import APIRouter, Depends, status

from app.dependencies.auth import get_current_user
from app.dependencies.services import get_cart_service
from app.schemas.auth import AuthenticatedUser
from app.schemas.cart import CartItemAdd, CartItemUpdate, CartResponse
from app.services.cart_service import CartService

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("", response_model=CartResponse, summary="Get authenticated user's cart")
async def get_cart(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: CartService = Depends(get_cart_service),
) -> CartResponse:
    return await service.get_cart(current_user.id)


@router.post(
    "/items",
    response_model=CartResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a product variant to cart",
)
async def add_cart_item(
    payload: CartItemAdd,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: CartService = Depends(get_cart_service),
) -> CartResponse:
    return await service.add_item(current_user.id, payload)


@router.patch(
    "/items/{item_id}",
    response_model=CartResponse,
    summary="Update quantity of a cart item",
)
async def update_cart_item(
    item_id: int,
    payload: CartItemUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: CartService = Depends(get_cart_service),
) -> CartResponse:
    return await service.update_item(current_user.id, item_id, payload)


@router.delete(
    "/items/{item_id}",
    response_model=CartResponse,
    summary="Remove an item from cart",
)
async def remove_cart_item(
    item_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: CartService = Depends(get_cart_service),
) -> CartResponse:
    return await service.remove_item(current_user.id, item_id)


@router.delete("", response_model=CartResponse, summary="Clear all items from cart")
async def clear_cart(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: CartService = Depends(get_cart_service),
) -> CartResponse:
    return await service.clear_cart(current_user.id)
