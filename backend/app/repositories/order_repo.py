from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.order import Order, OrderItem


class OrderRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(
        self,
        user_id: UUID,
        total_amount: Decimal,
        shipping_address: dict,
        items_data: list[dict],
        status: str = "pending",
        payment_status: str = "pending",
    ) -> Order:
        order = Order(
            user_id=user_id,
            total_amount=total_amount,
            status=status,
            payment_status=payment_status,
            shipping_address=shipping_address,
        )
        for item in items_data:
            order.items.append(OrderItem(**item))
        self.db.add(order)
        await self.db.flush()
        loaded = await self.get_by_id(order.id)
        return loaded or order

    async def get_by_id(self, order_id: int) -> Order | None:
        result = await self.db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order_id)
        )
        return result.scalar_one_or_none()

    async def list_by_user(
        self, user_id: UUID, page: int = 1, page_size: int = 20
    ) -> tuple[list[Order], int]:
        total = int(
            (
                await self.db.execute(
                    select(func.count(Order.id)).where(Order.user_id == user_id)
                )
            ).scalar_one()
        )
        result = await self.db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.user_id == user_id)
            .order_by(Order.created_at.desc(), Order.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(result.scalars().unique().all()), total

    async def list_all(
        self,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Order], int]:
        stmt = select(Order).options(selectinload(Order.items))
        count_stmt = select(func.count(Order.id))
        if status:
            stmt = stmt.where(Order.status == status)
            count_stmt = count_stmt.where(Order.status == status)

        total = int((await self.db.execute(count_stmt)).scalar_one())
        result = await self.db.execute(
            stmt.order_by(Order.created_at.desc(), Order.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(result.scalars().unique().all()), total

    async def update_status(
        self,
        order: Order,
        status: str | None = None,
        payment_status: str | None = None,
    ) -> Order:
        if status is not None:
            order.status = status
        if payment_status is not None:
            order.payment_status = payment_status
        await self.db.flush()
        loaded = await self.get_by_id(order.id)
        return loaded or order

    async def summary_stats(self) -> dict:
        total_orders = int(
            (await self.db.execute(select(func.count(Order.id)))).scalar_one()
        )
        pending_orders = int(
            (
                await self.db.execute(
                    select(func.count(Order.id)).where(Order.status == "pending")
                )
            ).scalar_one()
        )
        revenue = (
            await self.db.execute(
                select(func.coalesce(func.sum(Order.total_amount), Decimal("0.00"))).where(
                    Order.status != "cancelled"
                )
            )
        ).scalar_one()
        return {
            "total_orders": total_orders,
            "pending_orders": pending_orders,
            "total_revenue": Decimal(str(revenue)).quantize(Decimal("0.01")),
        }
