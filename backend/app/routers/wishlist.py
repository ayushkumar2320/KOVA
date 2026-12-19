from fastapi import APIRouter, Depends, status

from app.dependencies.auth import get_current_user
from app.dependencies.services import get_wishlist_service
from app.schemas.auth import AuthenticatedUser
from app.schemas.wishlist import WishlistItemResponse, WishlistStatusResponse
from app.services.wishlist_service import WishlistService

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


@router.get(
    "",
    response_model=list[WishlistItemResponse],
    summary="List authenticated user's wishlist",
)
async def list_wishlist(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WishlistService = Depends(get_wishlist_service),
) -> list[WishlistItemResponse]:
    return await service.list_items(current_user.id)


@router.post(
    "/{product_id}",
    response_model=WishlistStatusResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add product to wishlist",
)
async def add_to_wishlist(
    product_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WishlistService = Depends(get_wishlist_service),
) -> WishlistStatusResponse:
    return await service.add_item(current_user.id, product_id)


@router.delete(
    "/{product_id}",
    response_model=WishlistStatusResponse,
    summary="Remove product from wishlist",
)
async def remove_from_wishlist(
    product_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: WishlistService = Depends(get_wishlist_service),
) -> WishlistStatusResponse:
    return await service.remove_item(current_user.id, product_id)
