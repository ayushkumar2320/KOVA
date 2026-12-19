from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import settings
from app.database.connection import db_manager
from app.schemas.common import DatabaseStatus, HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check API and MongoDB Atlas connectivity",
)
async def health_check() -> HealthResponse:
    """Return service status and live asynchronous MongoDB Atlas ping result."""
    db_status = await db_manager.ping()
    return HealthResponse(
        status="ok" if db_status["connected"] else "degraded",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        database=DatabaseStatus(**db_status),
    )
