from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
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


def get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(ProfileRepository(db), db=db)


def get_product_service(db: AsyncSession = Depends(get_db)) -> ProductService:
    return ProductService(ProductRepository(db), CategoryRepository(db), db=db)


def get_cart_service(db: AsyncSession = Depends(get_db)) -> CartService:
    return CartService(CartRepository(db), ProductRepository(db), db=db)


def get_wishlist_service(db: AsyncSession = Depends(get_db)) -> WishlistService:
    return WishlistService(WishlistRepository(db), ProductRepository(db), db=db)


def get_order_service(db: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(
        OrderRepository(db),
        CartRepository(db),
        ProductRepository(db),
        db=db,
    )


def get_admin_service(db: AsyncSession = Depends(get_db)) -> AdminService:
    return AdminService(
        ProductRepository(db),
        OrderRepository(db),
        ProfileRepository(db),
        db=db,
    )
