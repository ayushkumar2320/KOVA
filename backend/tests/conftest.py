from decimal import Decimal
from uuid import uuid4

import pytest
import pytest_asyncio

from app.schemas.auth import AuthenticatedUser
from app.services import (
    AdminService,
    AuthService,
    CartService,
    OrderService,
    ProductService,
    WishlistService,
)
from tests.mocks.in_memory_repos import (
    FakeProfile,
    FakeSession,
    FakeStore,
    MockCartRepository,
    MockCategoryRepository,
    MockOrderRepository,
    MockProductRepository,
    MockProfileRepository,
    MockWishlistRepository,
)


@pytest.fixture
def store() -> FakeStore:
    return FakeStore()


@pytest.fixture
def session(store: FakeStore) -> FakeSession:
    return FakeSession(store)


@pytest.fixture
def users(store: FakeStore) -> dict[str, AuthenticatedUser]:
    customer_id = uuid4()
    other_id = uuid4()
    admin_id = uuid4()
    store.profiles[customer_id] = FakeProfile(id=customer_id, full_name="Aarav Mehta", role="customer")
    store.profiles[other_id] = FakeProfile(id=other_id, full_name="Riya Kapoor", role="customer")
    store.profiles[admin_id] = FakeProfile(id=admin_id, full_name="KOVA Admin", role="admin")
    return {
        "customer": AuthenticatedUser(id=customer_id, email="aarav@example.com", full_name="Aarav Mehta", role="customer"),
        "other": AuthenticatedUser(id=other_id, email="riya@example.com", full_name="Riya Kapoor", role="customer"),
        "admin": AuthenticatedUser(id=admin_id, email="admin@kova.studio", full_name="KOVA Admin", role="admin"),
    }


@pytest.fixture
def repos(store: FakeStore):
    return {
        "category": MockCategoryRepository(store),
        "product": MockProductRepository(store),
        "cart": MockCartRepository(store),
        "wishlist": MockWishlistRepository(store),
        "order": MockOrderRepository(store),
        "profile": MockProfileRepository(store),
    }


@pytest.fixture
def services(repos, session: FakeSession):
    return {
        "auth": AuthService(repos["profile"], db=session),
        "product": ProductService(repos["product"], repos["category"], db=session),
        "cart": CartService(repos["cart"], repos["product"], db=session),
        "wishlist": WishlistService(repos["wishlist"], repos["product"], db=session),
        "order": OrderService(repos["order"], repos["cart"], repos["product"], db=session),
        "admin": AdminService(repos["product"], repos["order"], repos["profile"], db=session),
    }


@pytest_asyncio.fixture
async def seeded_catalog(repos):
    tees = await repos["category"].create("Tees", "tees")
    hoodies = await repos["category"].create("Hoodies", "hoodies")

    tee = await repos["product"].create(
        {
            "name": "Core 280 Oversized Tee",
            "slug": "core-280-oversized-tee",
            "category_id": tees.id,
            "description": "Heavyweight boxy tee",
            "price": Decimal("58.00"),
            "discount_price": Decimal("49.00"),
            "fabric": "100% Organic Cotton",
            "fit": "Boxy Oversized",
            "images": ["/images/tee-oversized-black.jpg"],
            "is_active": True,
        },
        [
            {"color": "Obsidian", "size": "M", "stock": 5},
            {"color": "Obsidian", "size": "L", "stock": 2},
        ],
    )
    hoodie = await repos["product"].create(
        {
            "name": "Heavy 480 Oversized Hoodie",
            "slug": "heavy-480-oversized-hoodie",
            "category_id": hoodies.id,
            "description": "Sculpted fleece hoodie",
            "price": Decimal("128.00"),
            "discount_price": None,
            "fabric": "480 GSM Fleece",
            "fit": "Boxy Cropped Oversized",
            "images": ["/images/hoodie-oversized-black.jpg"],
            "is_active": True,
        },
        [
            {"color": "Obsidian", "size": "L", "stock": 1},
            {"color": "Graphite", "size": "XL", "stock": 0},
        ],
    )
    return {"tees": tees, "hoodies": hoodies, "tee": tee, "hoodie": hoodie}
