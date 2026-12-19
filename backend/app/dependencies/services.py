from fastapi import Depends
from supabase import AsyncClient

from app.database.supabase_client import get_supabase_client
from app.repositories import (
    CartRepository,
    CategoryRepository,
    OrderRepository,
    ProductRepository,
    ProfileRepository,
    WishlistRepository,
)
from app.services import (
    AdminService,
    AuthService,
    CartService,
    OrderService,
    ProductService,
    WishlistService,
)


def get_auth_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> AuthService:
    return AuthService(ProfileRepository(client))


def get_product_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> ProductService:
    return ProductService(ProductRepository(client), CategoryRepository(client))


def get_cart_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> CartService:
    return CartService(CartRepository(client), ProductRepository(client))


def get_wishlist_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> WishlistService:
    return WishlistService(WishlistRepository(client), ProductRepository(client))


def get_order_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> OrderService:
    return OrderService(
        OrderRepository(client),
        CartRepository(client),
        ProductRepository(client),
    )


def get_admin_service(
    client: AsyncClient = Depends(get_supabase_client),
) -> AdminService:
    return AdminService(
        ProductRepository(client),
        OrderRepository(client),
        ProfileRepository(client),
    )
