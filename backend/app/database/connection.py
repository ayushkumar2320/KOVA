import logging
import re
from typing import Any

import certifi
from pymongo import ASCENDING, AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import CollectionInvalid, PyMongoError

from app.core.config import settings

logger = logging.getLogger(__name__)

# Initial MongoDB collections for the KOVA platform
INITIAL_COLLECTIONS: tuple[str, ...] = (
    "users",
    "products",
    "categories",
    "carts",
    "orders",
    "wishlists",
    "reviews",
)

_URI_PATTERN = re.compile(r"mongodb(?:\+srv)?://[^\s,'\"]+", re.IGNORECASE)
_HOST_PATTERN = re.compile(r"[a-zA-Z0-9.-]+\.mongodb\.net(?::\d+)?", re.IGNORECASE)


def sanitize_db_error(error: str | Exception) -> str:
    """Redact credentials/URIs always; simplify raw topology details when DEBUG=false."""
    raw = str(error)
    redacted = _URI_PATTERN.sub("mongodb://[REDACTED]", raw)

    if settings.DEBUG:
        return _HOST_PATTERN.sub("[ATLAS-HOST]", redacted)

    if "SSL handshake failed" in raw or "WinError 64" in raw or "WinError 10054" in raw:
        return (
            "Unable to complete TLS handshake with MongoDB Atlas. Verify Atlas "
            "Network Access IP allowlist and outbound port 27017."
        )
    if "Authentication failed" in raw:
        return "MongoDB authentication failed. Verify database credentials."
    return "Database connectivity check failed. Verify configuration and network access."


class MongoDatabaseManager:
    """Manages the asynchronous PyMongo client lifecycle and database handle."""

    def __init__(self) -> None:
        self.client: AsyncMongoClient | None = None
        self.db: AsyncDatabase | None = None
        self.is_connected: bool = False
        self.last_error: str | None = None

    async def connect(self) -> bool:
        """Initialize AsyncMongoClient, verify connectivity, and prepare collections."""
        uri = settings.MONGODB_URI.strip()
        if not uri or "<username>" in uri or "<cluster-url>" in uri:
            self.is_connected = False
            self.last_error = (
                "MONGODB_URI is not configured. Copy backend/.env.example to "
                "backend/.env and set your MongoDB Atlas connection string."
            )
            logger.warning(self.last_error)
            return False

        timeout_ms = settings.MONGODB_SERVER_SELECTION_TIMEOUT_MS
        try:
            self.client = AsyncMongoClient(
                uri,
                tlsCAFile=certifi.where(),
                serverSelectionTimeoutMS=timeout_ms,
                connectTimeoutMS=timeout_ms,
                socketTimeoutMS=max(timeout_ms * 2, 10000),
            )
            await self.client.admin.command("ping")
            self.db = self.client[settings.MONGODB_DB_NAME]
            self.is_connected = True
            self.last_error = None

            await self._initialize_collections_and_indexes()
            logger.info(
                "Connected to MongoDB Atlas database '%s' successfully.",
                settings.MONGODB_DB_NAME,
            )
            return True
        except PyMongoError as exc:
            error_message = sanitize_db_error(exc)
            logger.error("Failed to connect to MongoDB Atlas: %s", error_message)
            await self.close()
            self.last_error = error_message
            return False

    async def _initialize_collections_and_indexes(self) -> None:
        """Create initial collections (idempotently) and essential indexes."""
        if self.db is None:
            return

        existing = set(await self.db.list_collection_names())
        for collection_name in INITIAL_COLLECTIONS:
            if collection_name not in existing:
                try:
                    await self.db.create_collection(collection_name)
                    logger.info("Created collection '%s'", collection_name)
                except CollectionInvalid:
                    pass

        # Essential unique and query indexes
        await self.db["users"].create_index([("email", ASCENDING)], unique=True)
        await self.db["categories"].create_index([("slug", ASCENDING)], unique=True)
        await self.db["products"].create_index([("slug", ASCENDING)], unique=True)
        await self.db["products"].create_index([("category", ASCENDING)])
        await self.db["products"].create_index([("is_active", ASCENDING)])
        await self.db["carts"].create_index([("user_id", ASCENDING)], unique=True)
        await self.db["wishlists"].create_index([("user_id", ASCENDING)], unique=True)
        await self.db["orders"].create_index([("user_id", ASCENDING)])
        await self.db["reviews"].create_index([("product_id", ASCENDING)])

    async def ping(self) -> dict[str, Any]:
        """Run a live ping check against MongoDB and report status."""
        if not self.client or not self.db:
            return {
                "connected": False,
                "database": settings.MONGODB_DB_NAME,
                "error": self.last_error or "MongoDB client is not initialized",
                "collections": [],
            }

        try:
            await self.client.admin.command("ping")
            collections = sorted(await self.db.list_collection_names())
            self.is_connected = True
            self.last_error = None
            return {
                "connected": True,
                "database": settings.MONGODB_DB_NAME,
                "collections": collections,
            }
        except PyMongoError as exc:
            error_message = sanitize_db_error(exc)
            self.is_connected = False
            self.last_error = error_message
            return {
                "connected": False,
                "database": settings.MONGODB_DB_NAME,
                "error": error_message,
                "collections": [],
            }

    async def close(self) -> None:
        """Gracefully close the asynchronous MongoDB client connection."""
        if self.client is not None:
            await self.client.close()
            logger.info("MongoDB connection closed gracefully.")
        self.client = None
        self.db = None
        self.is_connected = False


db_manager = MongoDatabaseManager()


def get_database() -> AsyncDatabase:
    """FastAPI dependency returning the active asynchronous MongoDB database."""
    if db_manager.db is None:
        raise RuntimeError("Database connection is not initialized")
    return db_manager.db
