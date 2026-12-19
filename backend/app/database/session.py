from collections.abc import AsyncGenerator
import logging
from pathlib import Path
import re
import ssl
from typing import Any

import certifi
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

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

_PG_URI_PATTERN = re.compile(r"postgres(?:ql(?:\+asyncpg)?)?://[^\s,'\"]+", re.IGNORECASE)
_HOST_PATTERN = re.compile(
    r"[a-zA-Z0-9.-]+\.(?:supabase\.co|pooler\.supabase\.com)(?::\d+)?",
    re.IGNORECASE,
)


def _normalize_async_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+asyncpg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return url


def sanitize_db_error(error: str | Exception) -> str:
    """Redact credentials/URIs always; simplify raw details when DEBUG=false."""
    redacted = _PG_URI_PATTERN.sub("postgresql+asyncpg://[REDACTED]", str(error))
    if settings.DEBUG:
        return _HOST_PATTERN.sub("[SUPABASE-HOST]", redacted)
    return "Database connectivity check failed. Verify DATABASE_URL, SSL CA, and network access."


def _build_verified_ssl_context() -> ssl.SSLContext:
    """Build a strictly verified TLS context using Supabase's Root CA when present."""
    ca_path = Path(settings.DB_SSL_CA_PATH) if settings.DB_SSL_CA_PATH else None
    if ca_path and ca_path.is_file():
        ctx = ssl.create_default_context(cafile=str(ca_path))
    else:
        ctx = ssl.create_default_context(cafile=certifi.where())
    ctx.check_hostname = True
    ctx.verify_mode = ssl.CERT_REQUIRED
    return ctx


class DatabaseManager:
    """Manages SQLAlchemy 2.0 async engine and session factory lifecycle."""

    def __init__(self) -> None:
        self.engine: AsyncEngine | None = None
        self.session_factory: async_sessionmaker[AsyncSession] | None = None
        self.is_connected: bool = False
        self.last_error: str | None = None

    def _ensure_engine(self) -> AsyncEngine | None:
        if self.engine is not None:
            return self.engine

        raw_url = settings.DATABASE_URL.strip()
        if not raw_url:
            self.last_error = (
                "DATABASE_URL is not configured. Copy backend/.env.example to "
                "backend/.env and set your Supabase Session Pooler connection string."
            )
            logger.warning(self.last_error)
            return None

        async_url = _normalize_async_database_url(raw_url)
        ssl_ctx = _build_verified_ssl_context()

        self.engine = create_async_engine(
            async_url,
            echo=settings.DB_ECHO,
            pool_pre_ping=True,
            pool_size=settings.DB_POOL_SIZE,
            max_overflow=settings.DB_MAX_OVERFLOW,
            connect_args={
                "ssl": ssl_ctx,
                "timeout": settings.DB_CONNECT_TIMEOUT,
                # Required for Supabase PgBouncer / pooler compatibility
                "statement_cache_size": 0,
            },
        )
        self.session_factory = async_sessionmaker(
            bind=self.engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autoflush=False,
        )
        return self.engine

    async def connect(self) -> bool:
        """Initialize the async engine and verify live connectivity via SELECT 1."""
        engine = self._ensure_engine()
        if engine is None:
            self.is_connected = False
            return False

        try:
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
            self.is_connected = True
            self.last_error = None
            logger.info("Connected to Supabase PostgreSQL successfully.")
            return True
        except (SQLAlchemyError, OSError, ssl.SSLError) as exc:
            error_message = sanitize_db_error(exc)
            self.is_connected = False
            self.last_error = error_message
            logger.error("Failed to connect to Supabase PostgreSQL: %s", error_message)
            return False

    async def check_health(self) -> dict[str, Any]:
        """Execute SELECT 1 and list accessible public tables."""
        engine = self._ensure_engine()
        if engine is None:
            return {
                "connected": False,
                "engine": "postgresql",
                "tables": [],
                "error": self.last_error or "DATABASE_URL is not configured",
            }

        try:
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))
                rows = (
                    await conn.execute(
                        text(
                            "SELECT table_name FROM information_schema.tables "
                            "WHERE table_schema = 'public' ORDER BY table_name"
                        )
                    )
                ).fetchall()
            tables = [row[0] for row in rows]
            self.is_connected = True
            self.last_error = None
            return {
                "connected": True,
                "engine": "postgresql",
                "tables": tables,
                "error": None,
            }
        except (SQLAlchemyError, OSError, ssl.SSLError) as exc:
            error_message = sanitize_db_error(exc)
            self.is_connected = False
            self.last_error = error_message
            return {
                "connected": False,
                "engine": "postgresql",
                "tables": [],
                "error": error_message,
            }

    async def dispose(self) -> None:
        """Gracefully dispose the SQLAlchemy async engine connection pool."""
        if self.engine is not None:
            await self.engine.dispose()
            logger.info("PostgreSQL connection pool disposed gracefully.")
        self.engine = None
        self.session_factory = None
        self.is_connected = False


db_manager = DatabaseManager()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency yielding an asynchronous SQLAlchemy database session."""
    db_manager._ensure_engine()
    if db_manager.session_factory is None:
        raise RuntimeError("Database connection is not configured")

    async with db_manager.session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise


async def check_db_connection() -> dict[str, Any]:
    return await db_manager.check_health()


async def dispose_engine() -> None:
    await db_manager.dispose()
