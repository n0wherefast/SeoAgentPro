"""
Protection for sensitive endpoints (AI provider settings, PDF upload).

- ADMIN_API_KEY set   → the header `X-API-Key: <ADMIN_API_KEY>` is required, from anywhere.
- ADMIN_API_KEY unset → the endpoints are allowed only from this machine (loopback).
  Anyone else reaching the backend over the network gets 403: otherwise they could
  point OmniRoute at their own server (and receive every prompt), probe the internal
  network through "test connection", or delete the stored keys.

Behind a reverse proxy every request looks local, so a request carrying proxy headers
(X-Forwarded-For / Forwarded / X-Real-IP) is treated as remote: set ADMIN_API_KEY there.
"""

import hmac
import ipaddress
import os

from fastapi import Header, HTTPException, Request, status

_PROXY_HEADERS = ("x-forwarded-for", "forwarded", "x-real-ip")


def admin_key_configured() -> bool:
    return bool(os.getenv("ADMIN_API_KEY", "").strip())


def is_local_request(request: Request) -> bool:
    """True when the TCP peer is loopback and no proxy forwarded the request."""
    if any(h in request.headers for h in _PROXY_HEADERS):
        return False
    host = (request.client.host if request.client else "") or ""
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host.split("%", 1)[0]).is_loopback
    except ValueError:
        return False


async def require_admin_key(request: Request, x_api_key: str | None = Header(default=None)) -> None:
    expected = os.getenv("ADMIN_API_KEY", "").strip()
    if not expected:
        if is_local_request(request):
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Modifica consentita solo dal computer che esegue il backend. "
                "Per usarla da remoto imposta ADMIN_API_KEY nel backend e inseriscila in Impostazioni."
            ),
        )
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key mancante o non valida (header X-API-Key).",
        )
