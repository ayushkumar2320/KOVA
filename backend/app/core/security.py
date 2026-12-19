from typing import Any

import jwt
from jwt import PyJWKClient

from app.core.config import settings

_jwks_client: PyJWKClient | None = None


def _get_jwks_client() -> PyJWKClient | None:
    global _jwks_client
    supabase_url = settings.SUPABASE_URL.strip().rstrip("/")
    if not supabase_url:
        return None
    if _jwks_client is None:
        _jwks_client = PyJWKClient(f"{supabase_url}/auth/v1/.well-known/jwks.json")
    return _jwks_client


def verify_supabase_jwt(token: str) -> dict[str, Any]:
    """Verify a Supabase-issued Bearer JWT token.

    Supports both:
    - Asymmetric JWKS verification (recommended for Supabase projects using ES256/RS256)
      when `SUPABASE_URL` is configured.
    - Symmetric HS256 verification using `SUPABASE_JWT_SECRET` (legacy Supabase JWT secret).

    Raises `jwt.PyJWTError` if the token is invalid, expired, or misconfigured.
    """
    if settings.SUPABASE_JWT_SECRET.strip():
        return jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET.strip(),
            algorithms=["HS256"],
            audience="authenticated",
        )

    jwks_client = _get_jwks_client()
    if jwks_client is not None:
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
        )

    raise jwt.InvalidTokenError(
        "Supabase Auth verification is not configured. Set SUPABASE_URL or SUPABASE_JWT_SECRET."
    )
