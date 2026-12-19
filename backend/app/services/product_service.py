from decimal import Decimal

from fastapi import HTTPException, status

from app.schemas.common import PaginatedResponse
from app.schemas.product import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
    ProductCreate,
    ProductFilterParams,
    ProductResponse,
    ProductUpdate,
    ProductVariantCreate,
    ProductVariantResponse,
    ProductVariantUpdate,
)


class ProductService:
    def __init__(self, product_repo, category_repo, db=None) -> None:
        self.product_repo = product_repo
        self.category_repo = category_repo
        self.db = db

    async def list_categories(self) -> list[CategoryResponse]:
        categories = await self.category_repo.list_all()
        return [CategoryResponse.model_validate(c) for c in categories]

    async def get_category_by_slug(self, slug: str) -> CategoryResponse:
        category = await self.category_repo.get_by_slug(slug)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return CategoryResponse.model_validate(category)

    async def create_category(self, payload: CategoryCreate) -> CategoryResponse:
        if await self.category_repo.get_by_slug(payload.slug):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Category slug '{payload.slug}' already exists",
            )
        if await self.category_repo.get_by_name(payload.name):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Category name '{payload.name}' already exists",
            )
        category = await self.category_repo.create(name=payload.name, slug=payload.slug)
        if self.db is not None:
            await self.db.commit()
        return CategoryResponse.model_validate(category)

    async def update_category(
        self, category_id: int, payload: CategoryUpdate
    ) -> CategoryResponse:
        category = await self.category_repo.get_by_id(category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        updates = payload.model_dump(exclude_unset=True)
        if "slug" in updates and updates["slug"] != category.slug:
            if await self.category_repo.get_by_slug(updates["slug"]):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Category slug '{updates['slug']}' already exists",
                )
        if "name" in updates and updates["name"] != category.name:
            if await self.category_repo.get_by_name(updates["name"]):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Category name '{updates['name']}' already exists",
                )
        updated = await self.category_repo.update(category, updates)
        if self.db is not None:
            await self.db.commit()
        return CategoryResponse.model_validate(updated)

    async def delete_category(self, category_id: int) -> None:
        category = await self.category_repo.get_by_id(category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        await self.category_repo.delete(category)
        if self.db is not None:
            await self.db.commit()

    async def list_products(
        self, filters: ProductFilterParams, *, include_inactive: bool = False
    ) -> PaginatedResponse[ProductResponse]:
        if not include_inactive:
            filters = filters.model_copy(update={"is_active": True})
        items, total = await self.product_repo.list_filtered(filters)
        responses = [ProductResponse.model_validate(p) for p in items]
        return PaginatedResponse.build(
            items=responses,
            total=total,
            page=filters.page,
            page_size=filters.page_size,
        )

    async def get_product_by_slug(
        self, slug: str, *, include_inactive: bool = False
    ) -> ProductResponse:
        product = await self.product_repo.get_by_slug(slug)
        if product is None or (not include_inactive and not product.is_active):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        return ProductResponse.model_validate(product)

    async def get_product_by_id(
        self, product_id: int, *, include_inactive: bool = False
    ) -> ProductResponse:
        product = await self.product_repo.get_by_id(product_id)
        if product is None or (not include_inactive and not product.is_active):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        return ProductResponse.model_validate(product)

    async def create_product(self, payload: ProductCreate) -> ProductResponse:
        if await self.product_repo.get_by_slug(payload.slug):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product slug '{payload.slug}' already exists",
            )
        if payload.category_id is not None:
            category = await self.category_repo.get_by_id(payload.category_id)
            if category is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Referenced category does not exist",
                )

        product_data = payload.model_dump(exclude={"variants"})
        variants_data = [v.model_dump() for v in payload.variants]
        product = await self.product_repo.create(product_data, variants_data)
        if self.db is not None:
            await self.db.commit()
        return ProductResponse.model_validate(product)

    async def update_product(
        self, product_id: int, payload: ProductUpdate
    ) -> ProductResponse:
        product = await self.product_repo.get_by_id(product_id)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        updates = payload.model_dump(exclude_unset=True)
        if "slug" in updates and updates["slug"] != product.slug:
            if await self.product_repo.get_by_slug(updates["slug"]):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Product slug '{updates['slug']}' already exists",
                )
        if "category_id" in updates and updates["category_id"] is not None:
            if await self.category_repo.get_by_id(updates["category_id"]) is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Referenced category does not exist",
                )

        effective_price = Decimal(str(updates.get("price", product.price)))
        effective_discount = updates.get("discount_price", product.discount_price)
        if effective_discount is not None and Decimal(str(effective_discount)) > effective_price:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="discount_price cannot exceed price",
            )

        updated = await self.product_repo.update(product, updates)
        if self.db is not None:
            await self.db.commit()
        return ProductResponse.model_validate(updated)

    async def delete_product(self, product_id: int, *, hard_delete: bool = False) -> None:
        product = await self.product_repo.get_by_id(product_id)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        if hard_delete:
            await self.product_repo.delete(product)
        else:
            await self.product_repo.update(product, {"is_active": False})
        if self.db is not None:
            await self.db.commit()

    async def list_variants(
        self, product_id: int, *, include_inactive: bool = False
    ) -> list[ProductVariantResponse]:
        product = await self.product_repo.get_by_id(product_id)
        if product is None or (not include_inactive and not product.is_active):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        variants = await self.product_repo.list_variants(product_id)
        return [ProductVariantResponse.model_validate(v) for v in variants]

    async def add_variant(
        self, product_id: int, payload: ProductVariantCreate
    ) -> ProductVariantResponse:
        product = await self.product_repo.get_by_id(product_id)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        existing = await self.product_repo.get_variant_by_attrs(
            product_id, payload.color, payload.size
        )
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Variant ({payload.color}, {payload.size}) already exists",
            )
        variant = await self.product_repo.add_variant(product_id, payload.model_dump())
        if self.db is not None:
            await self.db.commit()
        return ProductVariantResponse.model_validate(variant)

    async def update_variant(
        self, product_id: int, variant_id: int, payload: ProductVariantUpdate
    ) -> ProductVariantResponse:
        variant = await self.product_repo.get_variant_by_id(variant_id)
        if variant is None or variant.product_id != product_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product variant not found",
            )
        updates = payload.model_dump(exclude_unset=True)
        new_color = updates.get("color", variant.color)
        new_size = updates.get("size", variant.size)
        if (
            new_color.strip().lower() != variant.color.strip().lower()
            or new_size.strip().upper() != variant.size.strip().upper()
        ):
            conflict = await self.product_repo.get_variant_by_attrs(
                product_id, new_color, new_size
            )
            if conflict is not None and conflict.id != variant.id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Variant ({new_color}, {new_size}) already exists",
                )

        updated = await self.product_repo.update_variant(variant, updates)
        if self.db is not None:
            await self.db.commit()
        return ProductVariantResponse.model_validate(updated)

    async def update_variant_stock(
        self, variant_id: int, stock: int
    ) -> ProductVariantResponse:
        variant = await self.product_repo.get_variant_by_id(variant_id)
        if variant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product variant not found",
            )
        updated = await self.product_repo.update_variant(variant, {"stock": stock})
        if self.db is not None:
            await self.db.commit()
        return ProductVariantResponse.model_validate(updated)

    async def delete_variant(self, product_id: int, variant_id: int) -> None:
        variant = await self.product_repo.get_variant_by_id(variant_id)
        if variant is None or variant.product_id != product_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product variant not found",
            )
        await self.product_repo.delete_variant(variant)
        if self.db is not None:
            await self.db.commit()
