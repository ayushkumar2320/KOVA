from decimal import Decimal
from typing import Any

from supabase import AsyncClient

from app.database.records import ProductRecord, ProductVariantRecord
from app.schemas.product import ProductFilterParams


def _json_safe(data: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in data.items():
        if isinstance(v, Decimal):
            out[k] = float(v)
        else:
            out[k] = v
    return out


class ProductRepository:
    def __init__(self, client: AsyncClient) -> None:
        self.client = client

    _SELECT_FULL = "*, categories(*), product_variants(*)"

    async def list_filtered(
        self, filters: ProductFilterParams
    ) -> tuple[list[ProductRecord], int]:
        use_cat_inner = bool(filters.category)
        use_var_inner = bool(filters.color or filters.size or filters.in_stock is True)

        cat_embed = "categories!inner(*)" if use_cat_inner else "categories(*)"
        var_embed = "product_variants!inner(*)" if use_var_inner else "product_variants(*)"
        select_expr = f"*, {cat_embed}, {var_embed}"

        query = self.client.table("products").select(select_expr, count="exact")

        if filters.is_active is not None:
            query = query.eq("is_active", filters.is_active)
        if filters.category_id is not None:
            query = query.eq("category_id", filters.category_id)
        if filters.category:
            query = query.ilike("categories.slug", filters.category.strip().lower())
        if filters.search:
            term = filters.search.strip().replace(",", " ")
            query = query.or_(
                f"name.ilike.%{term}%,description.ilike.%{term}%,"
                f"fabric.ilike.%{term}%,fit.ilike.%{term}%"
            )
        if filters.color:
            query = query.ilike("product_variants.color", filters.color.strip())
        if filters.size:
            query = query.ilike("product_variants.size", filters.size.strip())
        if filters.in_stock is True:
            query = query.gt("product_variants.stock", 0)

        # Effective price filtering (handles both discounted and regular products)
        needs_post_filter = (
            filters.min_price is not None
            or filters.max_price is not None
            or filters.in_stock is False
            or filters.sort in ("price_asc", "price_desc")
        )

        if filters.sort == "name_asc":
            query = query.order("name", desc=False).order("id", desc=True)
        elif filters.sort == "price_asc":
            query = query.order("price", desc=False).order("id", desc=True)
        elif filters.sort == "price_desc":
            query = query.order("price", desc=True).order("id", desc=True)
        else:
            query = query.order("created_at", desc=True).order("id", desc=True)

        if not needs_post_filter:
            start = (filters.page - 1) * filters.page_size
            end = start + filters.page_size - 1
            resp = await query.range(start, end).execute()
            items = [ProductRecord.from_row(r) for r in (resp.data or [])]
            total = int(resp.count if resp.count is not None else len(items))
            return items, total

        # When filtering/sorting by COALESCE(discount_price, price) or in_stock=False,
        # evaluate accurately on effective price to keep pagination totals exact.
        resp = await query.execute()
        all_items = [ProductRecord.from_row(r) for r in (resp.data or [])]

        def eff_price(p: ProductRecord) -> Decimal:
            return p.discount_price if p.discount_price is not None else p.price

        if filters.min_price is not None:
            all_items = [p for p in all_items if eff_price(p) >= filters.min_price]
        if filters.max_price is not None:
            all_items = [p for p in all_items if eff_price(p) <= filters.max_price]
        if filters.in_stock is False:
            all_items = [p for p in all_items if all(v.stock == 0 for v in p.variants)]

        if filters.sort == "price_asc":
            all_items.sort(key=lambda p: (eff_price(p), -p.id))
        elif filters.sort == "price_desc":
            all_items.sort(key=lambda p: (-eff_price(p), -p.id))

        total = len(all_items)
        start = (filters.page - 1) * filters.page_size
        return all_items[start : start + filters.page_size], total

    async def get_by_id(self, product_id: int) -> ProductRecord | None:
        resp = (
            await self.client.table("products")
            .select(self._SELECT_FULL)
            .eq("id", product_id)
            .limit(1)
            .execute()
        )
        return ProductRecord.from_row(resp.data[0]) if resp.data else None

    async def get_by_slug(self, slug: str) -> ProductRecord | None:
        resp = (
            await self.client.table("products")
            .select(self._SELECT_FULL)
            .eq("slug", slug)
            .limit(1)
            .execute()
        )
        return ProductRecord.from_row(resp.data[0]) if resp.data else None

    async def create(self, data: dict, variants_data: list[dict]) -> ProductRecord:
        resp = (
            await self.client.table("products")
            .insert(_json_safe(data))
            .execute()
        )
        product_id = int(resp.data[0]["id"])

        if variants_data:
            rows = [{**v, "product_id": product_id} for v in variants_data]
            try:
                await self.client.table("product_variants").insert(rows).execute()
            except Exception:
                # Compensating cleanup if variant insert fails
                await self.client.table("products").delete().eq("id", product_id).execute()
                raise

        loaded = await self.get_by_id(product_id)
        return loaded or ProductRecord.from_row(resp.data[0])

    async def update(self, product: ProductRecord, data: dict) -> ProductRecord:
        await (
            self.client.table("products")
            .update(_json_safe(data))
            .eq("id", product.id)
            .execute()
        )
        loaded = await self.get_by_id(product.id)
        return loaded or product

    async def delete(self, product: ProductRecord) -> None:
        await self.client.table("products").delete().eq("id", product.id).execute()

    async def list_variants(self, product_id: int) -> list[ProductVariantRecord]:
        resp = (
            await self.client.table("product_variants")
            .select("*")
            .eq("product_id", product_id)
            .order("color", desc=False)
            .order("size", desc=False)
            .execute()
        )
        return [ProductVariantRecord.from_row(r) for r in (resp.data or [])]

    async def get_variant_by_id(self, variant_id: int) -> ProductVariantRecord | None:
        resp = (
            await self.client.table("product_variants")
            .select("*, products(*)")
            .eq("id", variant_id)
            .limit(1)
            .execute()
        )
        return ProductVariantRecord.from_row(resp.data[0]) if resp.data else None

    async def get_variant_by_attrs(
        self, product_id: int, color: str, size: str
    ) -> ProductVariantRecord | None:
        resp = (
            await self.client.table("product_variants")
            .select("*")
            .eq("product_id", product_id)
            .ilike("color", color.strip())
            .ilike("size", size.strip())
            .limit(1)
            .execute()
        )
        return ProductVariantRecord.from_row(resp.data[0]) if resp.data else None

    async def add_variant(self, product_id: int, data: dict) -> ProductVariantRecord:
        resp = (
            await self.client.table("product_variants")
            .insert({**data, "product_id": product_id})
            .execute()
        )
        return ProductVariantRecord.from_row(resp.data[0])

    async def update_variant(
        self, variant: ProductVariantRecord, data: dict
    ) -> ProductVariantRecord:
        resp = (
            await self.client.table("product_variants")
            .update(data)
            .eq("id", variant.id)
            .execute()
        )
        return ProductVariantRecord.from_row(resp.data[0])

    async def delete_variant(self, variant: ProductVariantRecord) -> None:
        await self.client.table("product_variants").delete().eq("id", variant.id).execute()

    async def count_summary(self, low_stock_threshold: int = 5) -> dict[str, int]:
        total = await self.client.table("products").select("id", count="exact").limit(1).execute()
        active = (
            await self.client.table("products")
            .select("id", count="exact")
            .eq("is_active", True)
            .limit(1)
            .execute()
        )
        low_stock = (
            await self.client.table("product_variants")
            .select("id", count="exact")
            .lte("stock", low_stock_threshold)
            .limit(1)
            .execute()
        )
        return {
            "total_products": int(total.count or 0),
            "active_products": int(active.count or 0),
            "low_stock_variants": int(low_stock.count or 0),
        }
