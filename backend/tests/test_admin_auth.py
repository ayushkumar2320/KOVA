from decimal import Decimal

from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
import pytest

from app.database.supabase_client import get_supabase_client
from app.dependencies.auth import get_current_user
from app.dependencies.services import get_admin_service
from app.main import app
from app.schemas.admin import ProfileRoleUpdate
from app.schemas.auth import ProfileUpdate


@pytest.mark.asyncio
async def test_admin_cannot_modify_own_role(services, users):
    admin = users["admin"]
    with pytest.raises(HTTPException) as exc:
        await services["admin"].update_user_role(
            acting_admin_id=admin.id,
            target_user_id=admin.id,
            payload=ProfileRoleUpdate(role="customer"),
        )
    assert exc.value.status_code == 403

    # Can update another user's role
    updated = await services["admin"].update_user_role(
        acting_admin_id=admin.id,
        target_user_id=users["customer"].id,
        payload=ProfileRoleUpdate(role="admin"),
    )
    assert updated.role == "admin"


@pytest.mark.asyncio
async def test_self_profile_update_cannot_escalate_role(services, users):
    customer = users["customer"]
    updated = await services["auth"].update_profile(
        customer.id, ProfileUpdate(full_name="Aarav M.")
    )
    assert updated.full_name == "Aarav M."
    assert updated.role == "customer"


@pytest.mark.asyncio
async def test_admin_http_routes_enforce_auth_and_role(services, users, seeded_catalog):
    app.dependency_overrides[get_admin_service] = lambda: services["admin"]
    app.dependency_overrides[get_supabase_client] = lambda: object()
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
            # 1. Unauthenticated -> 401
            r_unauth = await ac.get("/api/v1/admin/summary")
            assert r_unauth.status_code == 401

            # 2. Customer -> 403
            app.dependency_overrides[get_current_user] = lambda: users["customer"]
            r_cust = await ac.get("/api/v1/admin/summary")
            assert r_cust.status_code == 403

            # 3. Admin -> 200
            app.dependency_overrides[get_current_user] = lambda: users["admin"]
            r_admin = await ac.get("/api/v1/admin/summary")
            assert r_admin.status_code == 200
            body = r_admin.json()
            assert body["total_products"] == 2
            assert body["active_products"] == 2
            assert Decimal(str(body["total_revenue"])) == Decimal("0.00")
    finally:
        app.dependency_overrides.clear()
