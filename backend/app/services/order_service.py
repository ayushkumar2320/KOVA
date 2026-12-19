from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status

from app.schemas.common import PaginatedResponse
from app.schemas.order import OrderCreate, OrderResponse, OrderStatusUpdate

ALLOWED_ORDER_TRANSITIONS: dict[str, set[str]] = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"shipped", "cancelled"},
    "shipped": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}


def _authoritative_unit_price(product) -> Decimal:
    raw = product.discount_price if product.discount_price is not None else product.price
    return Decimal(str(raw)).quantize(Decimal("0.01"))


class OrderService:
    def __init__(self, order_repo, cart_repo, product_repo, db=None) -> None:
        self.order_repo = order_repo
        self.cart_repo = cart_repo
        self.product_repo = product_repo
        self.db = db

    async def checkout_from_cart(self, user_id: UUID, payload: OrderCreate) -> OrderResponse:
        """Create an order solely from the user's persisted cart & authoritative DB prices.

        Atomically decrements stock for every variant inside one database transaction.
        If any variant lacks sufficient stock, the entire transaction rolls back.
        """
        cart = await self.cart_repo.get_by_user_id(user_id)
        if cart is None or not cart.items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your cart is empty",
            )

        items_data: list[dict] = []
        total_amount = Decimal("0.00")

        try:
            for ci in cart.items:
                variant = ci.variant
                product = variant.product if variant is not None else None
                if variant is None or product is None or not product.is_active:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="One or more items in your cart are no longer available",
                    )

                decremented = await self.product_repo.decrement_stock_atomic(
                    variant.id, ci.quantity
                )
                if not decremented:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=(
                            f"Insufficient stock for {product.name} "
                            f"({variant.color}, {variant.size})"
                        ),
                    )

                unit_price = _authoritative_unit_price(product)
                total_amount += unit_price * ci.quantity
                items_data.append(
                    {
                        "product_id": product.id,
                        "variant_id": variant.id,
                        "quantity": ci.quantity,
                        "price": unit_price,
                    }
                )

            shipping_payload = payload.shipping_address.model_dump()
            if payload.delivery_instructions:
                shipping_payload["delivery_instructions"] = payload.delivery_instructions

            order = await self.order_repo.create(
                user_id=user_id,
                total_amount=total_amount.quantize(Decimal("0.01")),
                shipping_address=shipping_payload,
                items_data=items_data,
                status="pending",
                payment_status="pending",
            )
            await self.cart_repo.clear_cart(cart.id)

            if self.db is not None:
                await self.db.commit()
            return OrderResponse.model_validate(order)
        except Exception:
            if self.db is not None:
                await self.db.rollback()
            raise

    async def list_my_orders(
        self, user_id: UUID, page: int = 1, page_size: int = 20
    ) -> PaginatedResponse[OrderResponse]:
        orders, total = await self.order_repo.list_by_user(user_id, page, page_size)
        return PaginatedResponse.build(
            items=[OrderResponse.model_validate(o) for o in orders],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def get_my_order(self, user_id: UUID, order_id: int) -> OrderResponse:
        order = await self.order_repo.get_by_id(order_id)
        if order is None or order.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        return OrderResponse.model_validate(order)

    async def cancel_my_order(self, user_id: UUID, order_id: int) -> OrderResponse:
        order = await self.order_repo.get_by_id(order_id)
        if order is None or order.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        if "cancelled" not in ALLOWED_ORDER_TRANSITIONS.get(order.status or "", set()):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Order in status '{order.status}' cannot be cancelled",
            )

        try:
            for item in order.items:
                if item.variant_id is not None:
                    await self.product_repo.increment_stock_atomic(
                        item.variant_id, item.quantity
                    )
            updated = await self.order_repo.update_status(order, status="cancelled")
            if self.db is not None:
                await self.db.commit()
            return OrderResponse.model_validate(updated)
        except Exception:
            if self.db is not None:
                await self.db.rollback()
            raise

    async def list_all_orders(
        self,
        status_filter: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[OrderResponse]:
        orders, total = await self.order_repo.list_all(status_filter, page, page_size)
        return PaginatedResponse.build(
            items=[OrderResponse.model_validate(o) for o in orders],
            total=total,
            page=page,
            page_size=page_size,
        )

    async def admin_update_order(
        self, order_id: int, payload: OrderStatusUpdate
    ) -> OrderResponse:
        order = await self.order_repo.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )

        new_status = payload.status
        if new_status is not None and new_status != order.status:
            allowed = ALLOWED_ORDER_TRANSITIONS.get(order.status or "", set())
            if new_status not in allowed:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Invalid order status transition: "
                        f"'{order.status}' -> '{new_status}'"
                    ),
                )

        try:
            if new_status == "cancelled" and order.status != "cancelled":
                for item in order.items:
                    if item.variant_id is not None:
                        await self.product_repo.increment_stock_atomic(
                            item.variant_id, item.quantity
                        )
            updated = await self.order_repo.update_status(
                order,
                status=new_status,
                payment_status=payload.payment_status,
            )
            if self.db is not None:
                await self.db.commit()
            return OrderResponse.model_validate(updated)
        except Exception:
            if self.db is not None:
                await self.db.rollback()
            raise
