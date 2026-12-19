"""In-memory mock repositories used EXCLUSIVELY by isolated unit tests.

NEVER import this module from `app/`.
"""

from copy import deepcopy
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import UUID


def _now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class FakeCategory:
    id: int
    name: str
    slug: str
    created_at: datetime = field(default_factory=_now)


@dataclass
class FakeProfile:
    id: UUID
    full_name: str | None = None
    phone: str | None = None
    role: str = "customer"
    created_at: datetime = field(default_factory=_now)


@dataclass
class FakeVariant:
    id: int
    product_id: int
    color: str
    size: str
    stock: int = 0
    product: Any = None


@dataclass
class FakeProduct:
    id: int
    name: str
    slug: str
    price: Decimal
    category_id: int | None = None
    description: str | None = None
    discount_price: Decimal | None = None
    fabric: str | None = None
    fit: str | None = None
    images: list[str] = field(default_factory=list)
    is_active: bool = True
    created_at: datetime = field(default_factory=_now)
    category: FakeCategory | None = None
    variants: list[FakeVariant] = field(default_factory=list)


@dataclass
class FakeCartItem:
    id: int
    cart_id: int
    variant_id: int
    quantity: int
    cart: Any = None
    variant: FakeVariant | None = None


@dataclass
class FakeCart:
    id: int
    user_id: UUID
    created_at: datetime = field(default_factory=_now)
    items: list[FakeCartItem] = field(default_factory=list)


@dataclass
class FakeWishlist:
    id: int
    user_id: UUID
    product_id: int
    created_at: datetime = field(default_factory=_now)
    product: FakeProduct | None = None


@dataclass
class FakeOrderItem:
    id: int
    order_id: int
    product_id: int
    variant_id: int | None
    quantity: int
    price: Decimal


@dataclass
class FakeOrder:
    id: int
    user_id: UUID
    total_amount: Decimal
    shipping_address: dict
    status: str = "pending"
    payment_status: str = "pending"
    created_at: datetime = field(default_factory=_now)
    items: list[FakeOrderItem] = field(default_factory=list)


class FakeStore:
    """Centralized in-memory store supporting rollback snapshots for unit tests."""

    def __init__(self) -> None:
        self.categories: dict[int, FakeCategory] = {}
        self.profiles: dict[UUID, FakeProfile] = {}
        self.products: dict[int, FakeProduct] = {}
        self.variants: dict[int, FakeVariant] = {}
        self.carts: dict[int, FakeCart] = {}
        self.cart_items: dict[int, FakeCartItem] = {}
        self.wishlists: dict[int, FakeWishlist] = {}
        self.orders: dict[int, FakeOrder] = {}
        self._seq = 0
        self._snapshot: dict | None = None

    def next_id(self) -> int:
        self._seq += 1
        return self._seq

    def save_snapshot(self) -> None:
        self._snapshot = {
            "variants_stock": {vid: v.stock for vid, v in self.variants.items()},
            "orders": deepcopy(list(self.orders.keys())),
            "cart_items": deepcopy(list(self.cart_items.keys())),
        }

    def restore_snapshot(self) -> None:
        if self._snapshot is None:
            return
        for vid, stock in self._snapshot["variants_stock"].items():
            if vid in self.variants:
                self.variants[vid].stock = stock
        for oid in list(self.orders.keys()):
            if oid not in self._snapshot["orders"]:
                self.orders.pop(oid, None)


class FakeSession:
    def __init__(self, store: FakeStore) -> None:
        self.store = store
        self.commits = 0
        self.rollbacks = 0
        self.store.save_snapshot()

    async def commit(self) -> None:
        self.commits += 1
        self.store.save_snapshot()

    async def rollback(self) -> None:
        self.rollbacks += 1
        self.store.restore_snapshot()


class MockCategoryRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    async def list_all(self):
        return sorted(self.store.categories.values(), key=lambda c: c.name)

    async def get_by_id(self, category_id: int):
        return self.store.categories.get(category_id)

    async def get_by_slug(self, slug: str):
        return next((c for c in self.store.categories.values() if c.slug == slug), None)

    async def get_by_name(self, name: str):
        return next((c for c in self.store.categories.values() if c.name == name), None)

    async def create(self, name: str, slug: str):
        cat = FakeCategory(id=self.store.next_id(), name=name, slug=slug)
        self.store.categories[cat.id] = cat
        return cat

    async def update(self, category: FakeCategory, data: dict):
        for k, v in data.items():
            setattr(category, k, v)
        return category

    async def delete(self, category: FakeCategory):
        self.store.categories.pop(category.id, None)


class MockProductRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    def _hydrate(self, product: FakeProduct) -> FakeProduct:
        product.category = self.store.categories.get(product.category_id) if product.category_id else None
        product.variants = [v for v in self.store.variants.values() if v.product_id == product.id]
        for v in product.variants:
            v.product = product
        return product

    async def list_filtered(self, filters):
        items = [self._hydrate(p) for p in self.store.products.values()]
        if filters.is_active is not None:
            items = [p for p in items if p.is_active is filters.is_active]
        if filters.category_id is not None:
            items = [p for p in items if p.category_id == filters.category_id]
        if filters.category:
            slug = filters.category.strip().lower()
            items = [p for p in items if p.category and p.category.slug.lower() == slug]
        if filters.search:
            term = filters.search.strip().lower()
            items = [
                p for p in items
                if term in p.name.lower()
                or term in (p.description or "").lower()
                or term in (p.fabric or "").lower()
                or term in (p.fit or "").lower()
            ]
        def eff(p):
            return p.discount_price if p.discount_price is not None else p.price
        if filters.min_price is not None:
            items = [p for p in items if eff(p) >= filters.min_price]
        if filters.max_price is not None:
            items = [p for p in items if eff(p) <= filters.max_price]
        if filters.color or filters.size or filters.in_stock is True:
            filtered = []
            for p in items:
                for v in p.variants:
                    ok_c = not filters.color or v.color.lower() == filters.color.lower()
                    ok_s = not filters.size or v.size.upper() == filters.size.upper()
                    ok_st = filters.in_stock is not True or (v.stock or 0) > 0
                    if ok_c and ok_s and ok_st:
                        filtered.append(p)
                        break
            items = filtered
        elif filters.in_stock is False:
            items = [p for p in items if all((v.stock or 0) == 0 for v in p.variants)]

        if filters.sort == "price_asc":
            items.sort(key=lambda p: (eff(p), -p.id))
        elif filters.sort == "price_desc":
            items.sort(key=lambda p: (-eff(p), -p.id))
        elif filters.sort == "name_asc":
            items.sort(key=lambda p: p.name.lower())
        else:
            items.sort(key=lambda p: (p.created_at, p.id), reverse=True)

        total = len(items)
        start = (filters.page - 1) * filters.page_size
        return items[start : start + filters.page_size], total

    async def get_by_id(self, product_id: int):
        p = self.store.products.get(product_id)
        return self._hydrate(p) if p else None

    async def get_by_slug(self, slug: str):
        p = next((x for x in self.store.products.values() if x.slug == slug), None)
        return self._hydrate(p) if p else None

    async def create(self, data: dict, variants_data: list[dict]):
        p = FakeProduct(id=self.store.next_id(), **data)
        self.store.products[p.id] = p
        for vd in variants_data:
            v = FakeVariant(id=self.store.next_id(), product_id=p.id, product=p, **vd)
            self.store.variants[v.id] = v
        return self._hydrate(p)

    async def update(self, product: FakeProduct, data: dict):
        for k, v in data.items():
            setattr(product, k, v)
        return self._hydrate(product)

    async def delete(self, product: FakeProduct):
        for vid in [vid for vid, v in self.store.variants.items() if v.product_id == product.id]:
            self.store.variants.pop(vid, None)
        self.store.products.pop(product.id, None)

    async def list_variants(self, product_id: int):
        return [v for v in self.store.variants.values() if v.product_id == product_id]

    async def get_variant_by_id(self, variant_id: int):
        v = self.store.variants.get(variant_id)
        if v:
            v.product = self.store.products.get(v.product_id)
        return v

    async def get_variant_by_attrs(self, product_id: int, color: str, size: str):
        return next(
            (
                v for v in self.store.variants.values()
                if v.product_id == product_id
                and v.color.lower() == color.lower()
                and v.size.upper() == size.upper()
            ),
            None,
        )

    async def add_variant(self, product_id: int, data: dict):
        p = self.store.products.get(product_id)
        v = FakeVariant(id=self.store.next_id(), product_id=product_id, product=p, **data)
        self.store.variants[v.id] = v
        return v

    async def update_variant(self, variant: FakeVariant, data: dict):
        for k, v in data.items():
            setattr(variant, k, v)
        return variant

    async def delete_variant(self, variant: FakeVariant):
        self.store.variants.pop(variant.id, None)

    async def decrement_stock_atomic(self, variant_id: int, quantity: int) -> bool:
        v = self.store.variants.get(variant_id)
        if v is None or (v.stock or 0) < quantity:
            return False
        v.stock = (v.stock or 0) - quantity
        return True

    async def increment_stock_atomic(self, variant_id: int, quantity: int) -> None:
        v = self.store.variants.get(variant_id)
        if v is not None:
            v.stock = (v.stock or 0) + quantity

    async def count_summary(self, low_stock_threshold: int = 5):
        return {
            "total_products": len(self.store.products),
            "active_products": sum(1 for p in self.store.products.values() if p.is_active),
            "low_stock_variants": sum(
                1 for v in self.store.variants.values() if (v.stock or 0) <= low_stock_threshold
            ),
        }


class MockCartRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    def _hydrate(self, cart: FakeCart) -> FakeCart:
        cart.items = [ci for ci in self.store.cart_items.values() if ci.cart_id == cart.id]
        for ci in cart.items:
            ci.cart = cart
            v = self.store.variants.get(ci.variant_id)
            if v:
                v.product = self.store.products.get(v.product_id)
            ci.variant = v
        return cart

    async def get_by_user_id(self, user_id: UUID):
        cart = next((c for c in self.store.carts.values() if c.user_id == user_id), None)
        return self._hydrate(cart) if cart else None

    async def get_or_create(self, user_id: UUID):
        existing = await self.get_by_user_id(user_id)
        if existing:
            return existing
        cart = FakeCart(id=self.store.next_id(), user_id=user_id)
        self.store.carts[cart.id] = cart
        return self._hydrate(cart)

    async def get_item_by_id(self, item_id: int):
        ci = self.store.cart_items.get(item_id)
        if not ci:
            return None
        ci.cart = self.store.carts.get(ci.cart_id)
        v = self.store.variants.get(ci.variant_id)
        if v:
            v.product = self.store.products.get(v.product_id)
        ci.variant = v
        return ci

    async def get_item_by_cart_and_variant(self, cart_id: int, variant_id: int):
        return next(
            (ci for ci in self.store.cart_items.values() if ci.cart_id == cart_id and ci.variant_id == variant_id),
            None,
        )

    async def add_item(self, cart_id: int, variant_id: int, quantity: int):
        ci = FakeCartItem(
            id=self.store.next_id(),
            cart_id=cart_id,
            variant_id=variant_id,
            quantity=quantity,
        )
        self.store.cart_items[ci.id] = ci
        return ci

    async def update_item_quantity(self, item: FakeCartItem, quantity: int):
        item.quantity = quantity
        return item

    async def remove_item(self, item: FakeCartItem):
        self.store.cart_items.pop(item.id, None)

    async def clear_cart(self, cart_id: int):
        for iid in [k for k, v in self.store.cart_items.items() if v.cart_id == cart_id]:
            self.store.cart_items.pop(iid, None)


class MockWishlistRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    async def list_by_user(self, user_id: UUID):
        entries = [w for w in self.store.wishlists.values() if w.user_id == user_id]
        for w in entries:
            w.product = self.store.products.get(w.product_id)
        return entries

    async def get_entry(self, user_id: UUID, product_id: int):
        w = next(
            (x for x in self.store.wishlists.values() if x.user_id == user_id and x.product_id == product_id),
            None,
        )
        if w:
            w.product = self.store.products.get(w.product_id)
        return w

    async def add(self, user_id: UUID, product_id: int):
        w = FakeWishlist(
            id=self.store.next_id(),
            user_id=user_id,
            product_id=product_id,
            product=self.store.products.get(product_id),
        )
        self.store.wishlists[w.id] = w
        return w

    async def remove(self, entry: FakeWishlist):
        self.store.wishlists.pop(entry.id, None)


class MockOrderRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    async def create(
        self,
        user_id: UUID,
        total_amount: Decimal,
        shipping_address: dict,
        items_data: list[dict],
        status: str = "pending",
        payment_status: str = "pending",
    ):
        oid = self.store.next_id()
        order = FakeOrder(
            id=oid,
            user_id=user_id,
            total_amount=total_amount,
            shipping_address=shipping_address,
            status=status,
            payment_status=payment_status,
            items=[FakeOrderItem(id=self.store.next_id(), order_id=oid, **d) for d in items_data],
        )
        self.store.orders[oid] = order
        return order

    async def get_by_id(self, order_id: int):
        return self.store.orders.get(order_id)

    async def list_by_user(self, user_id: UUID, page: int = 1, page_size: int = 20):
        orders = [o for o in self.store.orders.values() if o.user_id == user_id]
        orders.sort(key=lambda o: o.id, reverse=True)
        start = (page - 1) * page_size
        return orders[start : start + page_size], len(orders)

    async def list_all(self, status: str | None = None, page: int = 1, page_size: int = 20):
        orders = list(self.store.orders.values())
        if status:
            orders = [o for o in orders if o.status == status]
        orders.sort(key=lambda o: o.id, reverse=True)
        start = (page - 1) * page_size
        return orders[start : start + page_size], len(orders)

    async def update_status(self, order: FakeOrder, status=None, payment_status=None):
        if status is not None:
            order.status = status
        if payment_status is not None:
            order.payment_status = payment_status
        return order

    async def summary_stats(self):
        orders = list(self.store.orders.values())
        revenue = sum((o.total_amount for o in orders if o.status != "cancelled"), Decimal("0.00"))
        return {
            "total_orders": len(orders),
            "pending_orders": sum(1 for o in orders if o.status == "pending"),
            "total_revenue": revenue.quantize(Decimal("0.01")),
        }

    async def create_from_cart_rpc(self, user_id: UUID, shipping_address: dict):
        """Atomic simulation of PostgreSQL RPC `create_order_from_cart`."""
        cart = next((c for c in self.store.carts.values() if c.user_id == user_id), None)
        cart_items = [ci for ci in self.store.cart_items.values() if cart and ci.cart_id == cart.id]
        if not cart or not cart_items:
            raise Exception("CART_EMPTY")

        # Validate all items & snapshot stock BEFORE mutating (atomic rollback semantics)
        resolved = []
        total = Decimal("0.00")
        for ci in cart_items:
            variant = self.store.variants.get(ci.variant_id)
            product = self.store.products.get(variant.product_id) if variant else None
            if not variant or not product or not product.is_active:
                raise Exception("PRODUCT_UNAVAILABLE")
            if (variant.stock or 0) < ci.quantity:
                raise Exception(f"INSUFFICIENT_STOCK: {product.name}")
            unit = product.discount_price if product.discount_price is not None else product.price
            total += unit * ci.quantity
            resolved.append((ci, variant, product, unit))

        # Apply deductions & create order atomically
        items_data = []
        for ci, variant, product, unit in resolved:
            variant.stock -= ci.quantity
            items_data.append(
                {
                    "product_id": product.id,
                    "variant_id": variant.id,
                    "quantity": ci.quantity,
                    "price": unit.quantize(Decimal("0.01")),
                }
            )

        order = await self.create(
            user_id=user_id,
            total_amount=total.quantize(Decimal("0.01")),
            shipping_address=shipping_address,
            items_data=items_data,
        )
        for ci, _, _, _ in resolved:
            self.store.cart_items.pop(ci.id, None)
        return order

    async def cancel_and_restore_stock_rpc(
        self, order_id: int, actor_user_id: UUID, *, is_admin: bool = False
    ):
        """Atomic simulation of PostgreSQL RPC `cancel_order_and_restore_stock`."""
        order = self.store.orders.get(order_id)
        if not order or (not is_admin and order.user_id != actor_user_id):
            raise Exception("ORDER_NOT_FOUND")
        if order.status not in ("pending", "confirmed"):
            raise Exception(f"INVALID_TRANSITION: {order.status}")
        for item in order.items:
            if item.variant_id is not None and item.variant_id in self.store.variants:
                self.store.variants[item.variant_id].stock += item.quantity
        order.status = "cancelled"
        return order

    async def admin_dashboard_summary_rpc(self, low_stock_threshold: int = 5):
        stats = await self.summary_stats()
        return {
            "total_products": len(self.store.products),
            "active_products": sum(1 for p in self.store.products.values() if p.is_active),
            "low_stock_variants": sum(
                1 for v in self.store.variants.values() if (v.stock or 0) <= low_stock_threshold
            ),
            "total_orders": stats["total_orders"],
            "pending_orders": stats["pending_orders"],
            "total_revenue": str(stats["total_revenue"]),
            "total_users": len(self.store.profiles),
        }


class MockProfileRepository:
    def __init__(self, store: FakeStore) -> None:
        self.store = store

    async def get_by_id(self, user_id: UUID):
        return self.store.profiles.get(user_id)

    async def list_all(self, page: int = 1, page_size: int = 20):
        profiles = list(self.store.profiles.values())
        start = (page - 1) * page_size
        return profiles[start : start + page_size], len(profiles)

    async def update_fields(self, profile: FakeProfile, data: dict):
        for k, v in data.items():
            setattr(profile, k, v)
        return profile

    async def count_all(self) -> int:
        return len(self.store.profiles)
