"""
Security tests: SSRF protection (validate_url, safe_request) and admin API key.
Run from backend/:  python -m pytest tests -q
"""

import asyncio
import socket
import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.utils import safe_http  # noqa: E402
from app.utils.safe_http import UnsafeURLError, safe_get  # noqa: E402
from app.utils.validators import validate_url  # noqa: E402


def _fake_dns(mapping):
    def getaddrinfo(host, *args, **kwargs):
        if host not in mapping:
            raise socket.gaierror("not found")
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (mapping[host], 0))]
    return getaddrinfo


@pytest.fixture(autouse=True)
def fake_dns(monkeypatch):
    safe_http._resolve_is_public.cache_clear()
    monkeypatch.setattr(
        socket,
        "getaddrinfo",
        _fake_dns({
            "example.com": "93.184.215.14",
            "internal.example.com": "10.0.0.5",
            "metadata.example.com": "169.254.169.254",
            "loop.example.com": "127.0.0.1",
        }),
    )
    yield
    safe_http._resolve_is_public.cache_clear()


@pytest.mark.parametrize("url", [
    "http://localhost/",
    "http://localhost:8000/api/health",
    "http://127.0.0.1/",
    "http://10.1.2.3/",
    "http://192.168.1.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://0.0.0.0/",
    "http://[::1]/",
    "http://internal.example.com/",
    "http://metadata.example.com/",
    "http://loop.example.com/",
    "http://does-not-resolve.example.org/",
    "ftp://example.com/",
    "file:///etc/passwd",
])
def test_validate_url_rejects_unsafe(url):
    with pytest.raises(ValueError):
        validate_url(url)


def test_validate_url_accepts_public():
    assert validate_url("  https://example.com/page?x=1 ") == "https://example.com/page?x=1"


def _response(status, location=None):
    r = MagicMock()
    r.status_code = status
    r.is_redirect = status in (301, 302, 303, 307, 308) and location is not None
    r.is_permanent_redirect = False
    r.headers = {"location": location} if location else {}
    return r


def test_safe_get_blocks_redirect_to_private(monkeypatch):
    calls = []

    def fake_request(method, url, **kwargs):
        calls.append(url)
        assert kwargs["allow_redirects"] is False
        return _response(302, "http://169.254.169.254/latest/meta-data/")

    monkeypatch.setattr(safe_http.requests, "request", fake_request)
    with pytest.raises(UnsafeURLError):
        safe_get("https://example.com/")
    assert calls == ["https://example.com/"]


def test_safe_get_follows_public_redirect(monkeypatch):
    responses = iter([_response(301, "/new"), _response(200)])
    seen = []

    def fake_request(method, url, **kwargs):
        seen.append(url)
        return next(responses)

    monkeypatch.setattr(safe_http.requests, "request", fake_request)
    assert safe_get("https://example.com/old").status_code == 200
    assert seen == ["https://example.com/old", "https://example.com/new"]


def test_admin_key(monkeypatch):
    from fastapi import HTTPException
    from app.core.security import require_admin_key

    monkeypatch.delenv("ADMIN_API_KEY", raising=False)
    asyncio.run(require_admin_key(None))  # open when not configured

    monkeypatch.setenv("ADMIN_API_KEY", "s3cret")
    with pytest.raises(HTTPException):
        asyncio.run(require_admin_key(None))
    with pytest.raises(HTTPException):
        asyncio.run(require_admin_key("wrong"))
    asyncio.run(require_admin_key("s3cret"))
