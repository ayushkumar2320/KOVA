import logging
import re
from typing import Any

from supabase import AsyncClient, AsyncClientOptions, acreate_client

from app.core.config import settings

logger = logging.getLogger(__name__)

EXPECTED_TABLES: tuple[str, ...] = (
    "categories",
    "profiles",
    "products",
    "product_variants",
    "carts",
    "cart_items",
    "wishlists",
    "orders",
    "order_items",
    "reviews",
)

_URL_PATTERN = re.compile(r"https?://[a-zA-Z0-9.-]+\.supabase\.co[^\s,'\"]*", re.IGNORECASE)
_JWT_PATTERN = re.compile(r"eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+")


def sanitize_supabase_error(error: str | Exception) -> str:
    """Redact Supabase project URLs and keys/JWTs from error messages."""
    redacted = _JWT_PATTERN.sub("[REDACTED-KEY]", str(error))
    if settings.DEBUG:
        return _URL_PATTERN.sub("[SUPABASE-URL]", redacted)
    return "Supabase HTTPS API request failed. Verify SUPABASE_URL, credentials, and network access."


class SupabaseClientManager:
    """Manages the official asynchronous Supabase Python client over HTTPS (port 443)."""

    def __init__(self) -> None:
        self.client: AsyncClient | None = None
        self.is_connected: bool = False
        self.last_error: str | None = None

    async def connect(self) -> bool:
        """Create the AsyncClient (strict verified TLS) and test PostgREST reachability."""
        url = settings.SUPABASE_URL.strip().rstrip("/")
        key = settings.SUPABASE_SERVICE_ROLE_KEY.strip()

        if not url or not key or "<PROJECT_REF>" in url:
            self.is_connected = False
            self.last_error = (
                "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in "
                "backend/.env (backend only — never expose service-role keys in React)."
            )
            logger.warning(self.last_error)
            return False

        try:
            options = AsyncClientOptions(
                postgrest_client_timeout=settings.SUPABASE_TIMEOUT_SECONDS,
                auto_refresh_token=False,
                persist_session=False,
            )
            self.client = await acreate_client(url, key, options=options)
            # Probe PostgREST over HTTPS port 443
            await self.client.table("categories").select("id").limit(1).execute()
            self.is_connected = True
            self.last_error = None
            logger.info("Connected to Supabase HTTPS REST API successfully.")
            return True
        except Exception as exc:
            error_msg = sanitize_supabase_error(exc)
            self.is_connected = False
            self.last_error = error_msg
            logger.error("Failed to connect to Supabase HTTPS REST API: %s", error_msg)
            await self.close()
            self.last_error = error_msg
            return False

    async def check_health(self) -> dict[str, Any]:
        """Verify live HTTPS connectivity and accessibility of all 10 tables."""
        if self.client is None:
            ok = await self.connect()
            if not ok or self.client is None:
                return {
                    "connected": False,
                    "engine": "supabase-rest",
                    "tables": [],
                    "error": self.last_error or "Supabase client is not configured",
                }

        accessible: list[str] = []
        missing_or_failed: list[str] = []
        try:
            for table_name in EXPECTED_TABLES:
                try:
                    await self.client.table(table_name).select("id").limit(1).execute()
                    accessible.append(table_name)
                except Exception:
                    missing_or_failed.append(table_name)

            connected = len(accessible) == len(EXPECTED_TABLES)
            self.is_connected = connected
            self.last_error = (
                None
                if connected
                else f"Inaccessible tables: {', '.join(missing_or_failed)}"
            )
            return {
                "connected": connected,
                "engine": "supabase-rest",
                "tables": accessible,
                "error": self.last_error,
            }
        except Exception as exc:
            error_msg = sanitize_supabase_error(exc)
            self.is_connected = False
            self.last_error = error_msg
            return {
                "connected": False,
                "engine": "supabase-rest",
                "tables": accessible,
                "error": error_msg,
            }

    async def close(self) -> None:
        """Gracefully close underlying httpx clients."""
        if self.client is not None:
            try:
                postgrest = getattr(self.client, "postgrest", None)
                session = getattr(postgrest, "session", None)
                if session is not None and hasattr(session, "aclose"):
                    await session.aclose()
            except Exception:
                pass
            logger.info("Supabase HTTPS client closed gracefully.")
        self.client = None
        self.is_connected = False


supabase_manager = SupabaseClientManager()


async def get_supabase_client() -> AsyncClient:
    """FastAPI dependency returning the active Supabase AsyncClient.

    Never falls back to mock data.
    """
    if supabase_manager.client is None:
        await supabase_manager.connect()
    if supabase_manager.client is None:
        raise RuntimeError(
            supabase_manager.last_error or "Supabase HTTPS client is not configured"
        )
    return supabase_manager.client


async def check_supabase_health() -> dict[str, Any]:
    return await supabase_manager.check_health()


async def close_supabase_client() -> None:
    await supabase_manager.close()
