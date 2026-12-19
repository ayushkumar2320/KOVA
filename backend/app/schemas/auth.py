from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Literal["customer", "admin"] = "customer"
    created_at: Optional[datetime] = None


class AuthenticatedUser(BaseModel):
    """Identity extracted from a verified Supabase Auth JWT plus `profiles` row."""

    id: UUID
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Literal["customer", "admin"] = "customer"
