"""Idempotent, non-destructive KOVA® catalog seed script.

Extracts exact category and product data directly from
`frontend/src/data/products.js` via Node.js (zero duplicated product data)
and seeds Supabase PostgreSQL over HTTPS/PostgREST.

Usage:
    python scripts/seed_catalog.py --dry-run
    python scripts/seed_catalog.py
"""

from __future__ import annotations

import argparse
import asyncio
from decimal import Decimal
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
FRONTEND_PRODUCTS_JS = REPO_ROOT / "frontend" / "src" / "data" / "products.js"

# Ensure backend package imports & backend/.env resolve regardless of cwd
os.chdir(BACKEND_DIR)
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database.supabase_client import close_supabase_client, supabase_manager


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")


def load_frontend_catalog() -> tuple[list[str], list[dict[str, Any]]]:
    """Read SUBCATEGORIES and PRODUCTS directly from frontend/src/data/products.js."""
    if not FRONTEND_PRODUCTS_JS.is_file():
        raise FileNotFoundError(f"Frontend catalog not found: {FRONTEND_PRODUCTS_JS}")

    file_url = FRONTEND_PRODUCTS_JS.resolve().as_uri()
    js_expr = (
        f"import('{file_url}').then(m => "
        "console.log(JSON.stringify({subcategories: m.SUBCATEGORIES, products: m.PRODUCTS})))"
    )
    result = subprocess.run(
        ["node", "--input-type=module", "-e", js_expr],
        capture_output=True,
        text=True,
        check=True,
    )
    payload = json.loads(result.stdout)
    return list(payload["subcategories"]), list(payload["products"])


def distribute_stock(total_stock: int, combo_count: int) -> list[int]:
    """Split `total_stock` evenly across `combo_count` variants preserving exact sum."""
    if combo_count <= 0:
        return []
    base, remainder = divmod(int(total_stock), combo_count)
    return [base + (1 if idx < remainder else 0) for idx in range(combo_count)]


def build_seed_plan(
    subcategories: list[str], products: list[dict[str, Any]]
) -> tuple[list[dict[str, str]], list[dict[str, Any]]]:
    """Convert raw frontend catalog objects into Supabase table payloads."""
    categories_plan = [
        {"name": name.strip(), "slug": slugify(name)} for name in subcategories
    ]

    products_plan: list[dict[str, Any]] = []
    for p in products:
        price_val = Decimal(str(p["price"])).quantize(Decimal("0.01"))
        compare_at = p.get("compareAtPrice")
        if compare_at is not None and Decimal(str(compare_at)) > price_val:
            db_price = Decimal(str(compare_at)).quantize(Decimal("0.01"))
            db_discount_price: Decimal | None = price_val
        else:
            db_price = price_val
            db_discount_price = None

        # Deduplicate preserving primary image first
        raw_images = [p["image"], *(p.get("gallery") or [])]
        images: list[str] = list(dict.fromkeys(img for img in raw_images if img))

        combos = [
            (color["name"].strip(), size.strip())
            for color in p.get("colors", [])
            for size in p.get("sizes", [])
        ]
        stock_allocations = distribute_stock(int(p["stock"]), len(combos))
        variants = [
            {"color": color_name, "size": size_code, "stock": qty}
            for (color_name, size_code), qty in zip(combos, stock_allocations)
        ]

        assert sum(v["stock"] for v in variants) == int(p["stock"]), (
            f"Stock mismatch for {p['slug']}"
        )

        products_plan.append(
            {
                "category_slug": slugify(p["category"]),
                "expected_stock_total": int(p["stock"]),
                "product": {
                    "name": p["name"].strip(),
                    "slug": p["slug"].strip(),
                    "description": p["description"].strip(),
                    "price": float(db_price),
                    "discount_price": (
                        float(db_discount_price) if db_discount_price is not None else None
                    ),
                    "fabric": p["composition"].strip(),
                    "fit": p["fit"].strip(),
                    "images": images,
                    "is_active": True,
                },
                "variants": variants,
            }
        )

    return categories_plan, products_plan


async def run_seed(*, dry_run: bool = False) -> None:
    subcategories, raw_products = load_frontend_catalog()
    categories_plan, products_plan = build_seed_plan(subcategories, raw_products)
    total_planned_variants = sum(len(item["variants"]) for item in products_plan)
    total_planned_stock = sum(item["expected_stock_total"] for item in products_plan)

    connected = await supabase_manager.connect()
    if not connected or supabase_manager.client is None:
        raise RuntimeError(
            f"Cannot connect to Supabase: {supabase_manager.last_error}"
        )

    client = supabase_manager.client
    try:
        # Read existing rows (strictly non-destructive — never overwrite!)
        existing_cats = {
            row["slug"]: row
            for row in (await client.table("categories").select("id, name, slug").execute()).data or []
        }
        existing_prods = {
            row["slug"]: row
            for row in (await client.table("products").select("id, slug, category_id").execute()).data or []
        }
        existing_vars = {
            (int(row["product_id"]), row["color"].lower(), row["size"].upper()): row
            for row in (
                await client.table("product_variants")
                .select("id, product_id, color, size, stock")
                .execute()
            ).data
            or []
        }

        cats_to_insert = [c for c in categories_plan if c["slug"] not in existing_cats]
        prods_to_insert = [p for p in products_plan if p["product"]["slug"] not in existing_prods]

        vars_to_insert_count = 0
        for p in products_plan:
            prod_row = existing_prods.get(p["product"]["slug"])
            if prod_row is None:
                vars_to_insert_count += len(p["variants"])
            else:
                pid = int(prod_row["id"])
                for v in p["variants"]:
                    key = (pid, v["color"].lower(), v["size"].upper())
                    if key not in existing_vars:
                        vars_to_insert_count += 1

        print(f"=== {'DRY RUN' if dry_run else 'EXECUTION'} PLAN ===")
        print(
            f"Categories: planned={len(categories_plan)} | existing={len(existing_cats)} "
            f"| to_insert={len(cats_to_insert)} | will_overwrite=0"
        )
        print(
            f"Products:   planned={len(products_plan)} | existing={len(existing_prods)} "
            f"| to_insert={len(prods_to_insert)} | will_overwrite=0"
        )
        print(
            f"Variants:   planned={total_planned_variants} | existing={len(existing_vars)} "
            f"| to_insert={vars_to_insert_count} | will_overwrite=0"
        )
        print(f"Total stock across planned catalog: {total_planned_stock}")

        if dry_run:
            print("\nProducts breakdown:")
            for item in products_plan:
                pr = item["product"]
                disc = f"discount={pr['discount_price']}" if pr["discount_price"] is not None else "no_discount"
                status_tag = "SKIP (exists)" if pr["slug"] in existing_prods else "INSERT"
                print(
                    f"  [{status_tag}] {pr['slug']} | cat={item['category_slug']} "
                    f"| price={pr['price']} ({disc}) | variants={len(item['variants'])} "
                    f"| stock_sum={sum(v['stock'] for v in item['variants'])}"
                )
            print("\nDry run complete. No database writes were performed.")
            return

        # 1. Insert missing categories
        inserted_cats = 0
        for cat in cats_to_insert:
            resp = await client.table("categories").insert(cat).execute()
            existing_cats[cat["slug"]] = resp.data[0]
            inserted_cats += 1

        # 2. Insert missing products + variants
        inserted_prods = 0
        inserted_vars = 0
        for item in products_plan:
            cat_row = existing_cats.get(item["category_slug"])
            if cat_row is None:
                raise RuntimeError(f"Missing category for slug '{item['category_slug']}'")

            slug = item["product"]["slug"]
            prod_row = existing_prods.get(slug)
            if prod_row is None:
                payload = {**item["product"], "category_id": int(cat_row["id"])}
                resp = await client.table("products").insert(payload).execute()
                prod_row = resp.data[0]
                existing_prods[slug] = prod_row
                inserted_prods += 1

            pid = int(prod_row["id"])
            missing_variants = [
                {**v, "product_id": pid}
                for v in item["variants"]
                if (pid, v["color"].lower(), v["size"].upper()) not in existing_vars
            ]
            if missing_variants:
                resp_v = await client.table("product_variants").insert(missing_variants).execute()
                for vr in resp_v.data or []:
                    existing_vars[(pid, vr["color"].lower(), vr["size"].upper())] = vr
                    inserted_vars += 1

        print("\n=== SEED INSERTED COUNTS ===")
        print(f"inserted_categories: {inserted_cats} (skipped={len(categories_plan) - inserted_cats})")
        print(f"inserted_products:   {inserted_prods} (skipped={len(products_plan) - inserted_prods})")
        print(f"inserted_variants:   {inserted_vars} (skipped={total_planned_variants - inserted_vars})")

        # 3. Post-seed verification of FKs, variant counts & exact stock totals
        final_cats = (await client.table("categories").select("id, slug").execute()).data or []
        final_cat_ids = {int(c["id"]) for c in final_cats}
        final_prods = (
            await client.table("products")
            .select("id, slug, category_id, price, discount_price, images, product_variants(id, color, size, stock)")
            .execute()
        ).data or []

        expected_by_slug = {item["product"]["slug"]: item for item in products_plan}
        verified_variants = 0
        for row in final_prods:
            if row["slug"] not in expected_by_slug:
                continue
            assert row["category_id"] is not None and int(row["category_id"]) in final_cat_ids, (
                f"Broken category FK on {row['slug']}"
            )
            vars_list = row.get("product_variants") or []
            expected = expected_by_slug[row["slug"]]
            stock_sum = sum(int(v["stock"] or 0) for v in vars_list)
            assert len(vars_list) == len(expected["variants"]), (
                f"Variant count mismatch on {row['slug']}: {len(vars_list)} != {len(expected['variants'])}"
            )
            assert stock_sum == expected["expected_stock_total"], (
                f"Stock mismatch on {row['slug']}: {stock_sum} != {expected['expected_stock_total']}"
            )
            verified_variants += len(vars_list)

        print("\n=== POST-SEED VERIFICATION ===")
        print(f"total_categories_in_db: {len(final_cats)}")
        print(f"total_products_in_db:   {len(final_prods)}")
        print(f"verified_variants:      {verified_variants}")
        print("FK_AND_STOCK_TOTAL_VERIFICATION: OK")
    finally:
        await close_supabase_client()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed KOVA catalog into Supabase.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview changes without inserting any database rows.",
    )
    args = parser.parse_args()
    asyncio.run(run_seed(dry_run=args.dry_run))


if __name__ == "__main__":
    main()
