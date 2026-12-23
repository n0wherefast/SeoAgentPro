"""
Optional API-key protection for sensitive endpoints.

If ADMIN_API_KEY is set in the environment, endpoints that depend on
`require_admin_key` require the header `X-API-Key: <ADMIN_API_KEY>`.
If it is not set (local development), they stay open, as before.
"""

import hmac
import os

from fastapi import Header, HTTPException, status


async def require_admin_key(x_api_key: str | None = Header(default=None)) -> None:
    expected = os.getenv("ADMIN_API_KEY", "").strip()
    if not expected:
        return
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key mancante o non valida (header X-API-Key).",
        )
