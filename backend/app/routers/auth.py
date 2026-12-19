from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_user
from app.dependencies.services import get_auth_service
from app.schemas.auth import AuthenticatedUser, ProfileResponse, ProfileUpdate
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Auth & Profile"])


@router.get("/me", response_model=AuthenticatedUser, summary="Get authenticated user profile")
async def get_me(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """Return the authenticated Supabase user merged with their `public.profiles` role."""
    return current_user


@router.patch("/me", response_model=ProfileResponse, summary="Update own profile details")
async def update_me(
    payload: ProfileUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: AuthService = Depends(get_auth_service),
) -> ProfileResponse:
    """Update allowed self-service profile fields (`full_name`, `phone`). Role is immutable here."""
    return await service.update_profile(current_user.id, payload)
