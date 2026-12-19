from sqlalchemy import exists, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.category import Category
from app.models.product import Product, ProductVariant
from app.schemas.product import ProductFilterParams


class ProductRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def _base_options(self):
        return (selectinload(Product.category), selectinload(Product.variants))

    async def list_filtered(
        self, filters: ProductFilterParams
    ) -> tuple[list[Product], int]:
        stmt = select(Product).options(*self._base_options())
        count_stmt = select(func.count(Product.id))

        conditions = []
        if filters.is_active is not None:
            conditions.append(Product.is_active.is_(filters.is_active))
        if filters.category_id is not None:
            conditions.append(Product.category_id == filters.category_id)
        if filters.category:
            cat_exists = exists(
                select(Category.id).where(
                    Category.id == Product.category_id,
                    func.lower(Category.slug) == filters.category.strip().lower(),
                )
            )
            conditions.append(cat_exists)
        if filters.search:
            term = f"%{filters.search.strip()}%"
            conditions.append(
                or_(
                    Product.name.ilike(term),
                    Product.description.ilike(term),
                    Product.fabric.ilike(term),
                    Product.fit.ilike(term),
                )
            )

        effective_price = func.coalesce(Product.discount_price, Product.price)
        if filters.min_price is not None:
            conditions.append(effective_price >= filters.min_price)
        if filters.max_price is not None:
            conditions.append(effective_price <= filters.max_price)

        if filters.color or filters.size or filters.in_stock is True:
            var_conds = [ProductVariant.product_id == Product.id]
            if filters.color:
                var_conds.append(func.lower(ProductVariant.color) == filters.color.strip().lower())
            if filters.size:
                var_conds.append(func.upper(ProductVariant.size) == filters.size.strip().upper())
            if filters.in_stock is True:
                var_conds.append(ProductVariant.stock > 0)
            conditions.append(exists(select(ProductVariant.id).where(*var_conds)))
        elif filters.in_stock is False:
            in_stock_exists = exists(
                select(ProductVariant.id).where(
                    ProductVariant.product_id == Product.id,
                    ProductVariant.stock > 0,
                )
            )
            conditions.append(~in_stock_exists)

        if conditions:
            stmt = stmt.where(*conditions)
            count_stmt = count_stmt.where(*conditions)

        if filters.sort == "price_asc":
            stmt = stmt.order_by(effective_price.asc(), Product.id.desc())
        elif filters.sort == "price_desc":
            stmt = stmt.order_by(effective_price.desc(), Product.id.desc())
        elif filters.sort == "name_asc":
            stmt = stmt.order_by(Product.name.asc(), Product.id.desc())
        else:
            stmt = stmt.order_by(Product.created_at.desc(), Product.id.desc())

        offset = (filters.page - 1) * filters.page_size
        stmt = stmt.offset(offset).limit(filters.page_size)

        total = int((await self.db.execute(count_stmt)).scalar_one())
        items = list((await self.db.execute(stmt)).scalars().unique().all())
        return items, total

    async def get_by_id(self, product_id: int) -> Product | None:
        result = await self.db.execute(
            select(Product).options(*self._base_options()).where(Product.id == product_id)
        )
        return result.scalar_one_or_none()

    async def get_by_slug(self, slug: str) -> Product | None:
        result = await self.db.execute(
            select(Product).options(*self._base_options()).where(Product.slug == slug)
        )
        return result.scalar_one_or_none()

    async def create(self, data: dict, variants_data: list[dict]) -> Product:
        product = Product(**data)
        for v in variants_data:
            product.variants.append(ProductVariant(**v))
        self.db.add(product)
        await self.db.flush()
        loaded = await self.get_by_id(product.id)
        return loaded or product

    async def update(self, product: Product, data: dict) -> Product:
        for field, value in data.items():
            setattr(product, field, value)
        await self.db.flush()
        loaded = await self.get_by_id(product.id)
        return loaded or product

    async def delete(self, product: Product) -> None:
        await self.db.delete(product)
        await self.db.flush()

    async def list_variants(self, product_id: int) -> list[ProductVariant]:
        result = await self.db.execute(
            select(ProductVariant)
            .where(ProductVariant.product_id == product_id)
            .order_by(ProductVariant.color.asc(), ProductVariant.size.asc())
        )
        return list(result.scalars().all())

    async def get_variant_by_id(self, variant_id: int) -> ProductVariant | None:
        result = await self.db.execute(
            select(ProductVariant)
            .options(selectinload(ProductVariant.product))
            .where(ProductVariant.id == variant_id)
        )
        return result.scalar_one_or_none()

    async def get_variant_by_attrs(
        self, product_id: int, color: str, size: str
    ) -> ProductVariant | None:
        result = await self.db.execute(
            select(ProductVariant).where(
                ProductVariant.product_id == product_id,
                func.lower(ProductVariant.color) == color.strip().lower(),
                func.upper(ProductVariant.size) == size.strip().upper(),
            )
        )
        return result.scalar_one_or_none()

    async def add_variant(self, product_id: int, data: dict) -> ProductVariant:
        variant = ProductVariant(product_id=product_id, **data)
        self.db.add(variant)
        await self.db.flush()
        await self.db.refresh(variant)
        return variant

    async def update_variant(self, variant: ProductVariant, data: dict) -> ProductVariant:
        for field, value in data.items():
            setattr(variant, field, value)
        await self.db.flush()
        await self.db.refresh(variant)
        return variant

    async def delete_variant(self, variant: ProductVariant) -> None:
        await self.db.delete(variant)
        await self.db.flush()

    async def decrement_stock_atomic(self, variant_id: int, quantity: int) -> bool:
        """Atomically decrement variant stock only when sufficient inventory exists."""
        result = await self.db.execute(
            update(ProductVariant)
            .where(
                ProductVariant.id == variant_id,
                ProductVariant.stock >= quantity,
            )
            .values(stock=ProductVariant.stock - quantity)
        )
        return (result.rowcount or 0) == 1

    async def increment_stock_atomic(self, variant_id: int, quantity: int) -> None:
        """Atomically restore variant stock (e.g. on order cancellation)."""
        await self.db.execute(
            update(ProductVariant)
            .where(ProductVariant.id == variant_id)
            .values(stock=func.coalesce(ProductVariant.stock, 0) + quantity)
        )

    async def count_summary(self, low_stock_threshold: int = 5) -> dict[str, int]:
        total = int((await self.db.execute(select(func.count(Product.id)))).scalar_one())
        active = int(
            (
                await self.db.execute(
                    select(func.count(Product.id)).where(Product.is_active.is_(True))
                )
            ).scalar_one()
        )
        low_stock = int(
            (
                await self.db.execute(
                    select(func.count(ProductVariant.id)).where(
                        ProductVariant.stock <= low_stock_threshold
                    )
                )
            ).scalar_one()
        )
        return {
            "total_products": total,
            "active_products": active,
            "low_stock_variants": low_stock,
        }
