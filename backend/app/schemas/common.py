from datetime import datetime
from typing import Any, List, Optional

from pydantic import BaseModel, Field


class DatabaseStatus(BaseModel):
    connected: bool
    engine: str = "postgresql"
    tables: List[str] = Field(default_factory=list)
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    timestamp: datetime
    database: DatabaseStatus


class ErrorResponse(BaseModel):
    success: bool = False
    status_code: int
    error: str
    message: str
    path: str
    timestamp: str
    details: Optional[Any] = None
