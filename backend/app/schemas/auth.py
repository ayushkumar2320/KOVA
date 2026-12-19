from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Literal["customer", "admin"] = "customer"
    created_at: Optional[datetime] = None


class ProfileUpdate(BaseModel):
    """Allowed self-service profile fields (role is intentionally excluded)."""

    full_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    phone: Optional[str] = Field(default=None, min_length=5, max_length=20)


class AuthenticatedUser(BaseModel):
    """Identity extracted from a verified Supabase Auth JWT plus `profiles` row."""

    id: UUID
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Literal["customer", "admin"] = "customer"
