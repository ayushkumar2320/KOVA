from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import settings
from app.database.supabase_client import check_supabase_health
from app.schemas.common import DatabaseStatus, HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check API and Supabase HTTPS/PostgREST connectivity",
)
async def health_check() -> HealthResponse:
    """Return service status and live HTTPS connectivity check across all 10 tables."""
    db_status = await check_supabase_health()
    return HealthResponse(
        status="ok" if db_status["connected"] else "degraded",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        database=DatabaseStatus(**db_status),
    )
