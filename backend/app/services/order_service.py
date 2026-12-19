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


def _map_rpc_error(exc: Exception) -> HTTPException:
    """Translate PostgreSQL RPC exception codes/messages into clean HTTP errors."""
    msg = str(exc)
    if "CART_EMPTY" in msg:
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your cart is empty",
        )
    if "ORDER_NOT_FOUND" in msg:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )
    if "INSUFFICIENT_STOCK" in msg:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Insufficient stock for one or more items in your cart",
        )
    if "PRODUCT_UNAVAILABLE" in msg:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more items in your cart are no longer available",
        )
    if "INVALID_TRANSITION" in msg:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Order cannot be transitioned to the requested status",
        )
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Order transaction failed",
    )


class OrderService:
    def __init__(self, order_repo, cart_repo=None, product_repo=None, db=None) -> None:
        self.order_repo = order_repo
        self.cart_repo = cart_repo
        self.product_repo = product_repo
        self.db = db

    async def checkout_from_cart(self, user_id: UUID, payload: OrderCreate) -> OrderResponse:
        """Execute atomic checkout via PostgreSQL RPC `create_order_from_cart`.

        Never runs checkout as separate non-atomic REST requests.
        """
        shipping_payload = payload.shipping_address.model_dump()
        if payload.delivery_instructions:
            shipping_payload["delivery_instructions"] = payload.delivery_instructions

        try:
            order = await self.order_repo.create_from_cart_rpc(user_id, shipping_payload)
            return OrderResponse.model_validate(order)
        except HTTPException:
            raise
        except Exception as exc:
            raise _map_rpc_error(exc) from exc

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
        """Atomically cancel an order and restore variant stock via PostgreSQL RPC."""
        try:
            updated = await self.order_repo.cancel_and_restore_stock_rpc(
                order_id=order_id,
                actor_user_id=user_id,
                is_admin=False,
            )
            return OrderResponse.model_validate(updated)
        except HTTPException:
            raise
        except Exception as exc:
            raise _map_rpc_error(exc) from exc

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
        self,
        order_id: int,
        payload: OrderStatusUpdate,
        acting_admin_id: UUID | None = None,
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

        if new_status == "cancelled" and order.status != "cancelled":
            try:
                updated = await self.order_repo.cancel_and_restore_stock_rpc(
                    order_id=order_id,
                    actor_user_id=acting_admin_id or order.user_id,
                    is_admin=True,
                )
            except HTTPException:
                raise
            except Exception as exc:
                raise _map_rpc_error(exc) from exc

            if payload.payment_status is not None:
                updated = await self.order_repo.update_status(
                    updated, payment_status=payload.payment_status
                )
            return OrderResponse.model_validate(updated)

        updated = await self.order_repo.update_status(
            order,
            status=new_status,
            payment_status=payload.payment_status,
        )
        return OrderResponse.model_validate(updated)
