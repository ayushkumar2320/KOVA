from uuid import UUID

from fastapi import HTTPException, status

from app.schemas.auth import ProfileResponse, ProfileUpdate


class AuthService:
    def __init__(self, profile_repo, db=None) -> None:
        self.profile_repo = profile_repo
        self.db = db

    async def get_profile(self, user_id: UUID) -> ProfileResponse:
        profile = await self.profile_repo.get_by_id(user_id)
        if profile is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile not found",
            )
        return ProfileResponse.model_validate(profile)

    async def update_profile(self, user_id: UUID, payload: ProfileUpdate) -> ProfileResponse:
        profile = await self.profile_repo.get_by_id(user_id)
        if profile is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Profile not found",
            )

        updates = payload.model_dump(exclude_unset=True)
        # Defensive guard: users can never modify their own role
        updates.pop("role", None)

        if not updates:
            return ProfileResponse.model_validate(profile)

        updated = await self.profile_repo.update_fields(profile, updates)
        if self.db is not None:
            await self.db.commit()
        return ProfileResponse.model_validate(updated)
