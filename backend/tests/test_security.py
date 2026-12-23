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

    monkeypatch.setattr(safe_http, "_send", fake_request)
    with pytest.raises(UnsafeURLError):
        safe_get("https://example.com/")
    assert calls == ["https://example.com/"]


def test_safe_get_follows_public_redirect(monkeypatch):
    responses = iter([_response(301, "/new"), _response(200)])
    seen = []

    def fake_request(method, url, **kwargs):
        seen.append(url)
        return next(responses)

    monkeypatch.setattr(safe_http, "_send", fake_request)
    assert safe_get("https://example.com/old").status_code == 200
    assert seen == ["https://example.com/old", "https://example.com/new"]


def _request(host="127.0.0.1", headers=None):
    from starlette.requests import Request
    raw = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    return Request({"type": "http", "client": (host, 50000), "headers": raw})


def test_admin_key(monkeypatch):
    from fastapi import HTTPException
    from app.core.security import require_admin_key

    monkeypatch.delenv("ADMIN_API_KEY", raising=False)
    asyncio.run(require_admin_key(_request("127.0.0.1"), None))  # local, no key configured: allowed
    asyncio.run(require_admin_key(_request("::1"), None))

    monkeypatch.setenv("ADMIN_API_KEY", "s3cret")
    with pytest.raises(HTTPException):
        asyncio.run(require_admin_key(_request(), None))
    with pytest.raises(HTTPException):
        asyncio.run(require_admin_key(_request(), "wrong"))
    asyncio.run(require_admin_key(_request("203.0.113.9"), "s3cret"))  # with the key: from anywhere


@pytest.mark.parametrize(
    "host, headers",
    [
        ("192.168.1.20", {}),                                 # another machine on the LAN
        ("203.0.113.9", {}),                                  # Internet
        ("127.0.0.1", {"X-Forwarded-For": "203.0.113.9"}),    # behind a reverse proxy
        ("127.0.0.1", {"X-Real-IP": "203.0.113.9"}),
    ],
)
def test_without_admin_key_remote_requests_are_forbidden(monkeypatch, host, headers):
    from fastapi import HTTPException
    from app.core.security import require_admin_key

    monkeypatch.delenv("ADMIN_API_KEY", raising=False)
    with pytest.raises(HTTPException) as exc:
        asyncio.run(require_admin_key(_request(host, headers), None))
    assert exc.value.status_code == 403


def test_config_reports_lock_for_remote_clients():
    from fastapi.testclient import TestClient
    from app.main import app

    remote = TestClient(app, client=("192.168.1.20", 50000))
    assert remote.get("/api/llm/config").json()["config_locked"] is True
    assert remote.put("/api/llm/providers/omniroute", json={"base_url": "http://10.0.0.5/v1"}).status_code == 403
    local = TestClient(app, client=("127.0.0.1", 50000))
    assert local.get("/api/llm/config").json()["config_locked"] is False


class _StreamResponse:
    """Minimal stand-in for a streamed requests.Response."""

    def __init__(self, body: bytes, headers=None):
        self._body = body
        self.headers = headers or {}
        self.status_code = 200
        self.is_redirect = self.is_permanent_redirect = False
        self.encoding = "utf-8"
        self.closed = False

    def iter_content(self, chunk_size=1):
        for i in range(0, len(self._body), chunk_size):
            yield self._body[i:i + chunk_size]

    def close(self):
        self.closed = True


def test_max_bytes_aborts_oversized_bodies(monkeypatch):
    from app.utils import safe_http

    monkeypatch.setattr(safe_http, "ensure_public_url", lambda u: u)
    big = _StreamResponse(b"x" * 2000)
    monkeypatch.setattr(safe_http, "_send", lambda *a, **k: big)
    with pytest.raises(safe_http.ResponseTooLargeError):
        safe_http.safe_get("https://example.com", max_bytes=1000)
    assert big.closed

    declared = _StreamResponse(b"", headers={"content-length": "999999"})
    monkeypatch.setattr(safe_http, "_send", lambda *a, **k: declared)
    with pytest.raises(safe_http.ResponseTooLargeError):
        safe_http.safe_get("https://example.com", max_bytes=1000)


def test_max_bytes_keeps_small_bodies(monkeypatch):
    from app.utils import safe_http

    captured = {}

    def fake_request(method, url, **kwargs):
        captured.update(kwargs)
        return _StreamResponse(b"<html>ok</html>")

    monkeypatch.setattr(safe_http, "ensure_public_url", lambda u: u)
    monkeypatch.setattr(safe_http, "_send", fake_request)
    resp = safe_http.safe_get("https://example.com", max_bytes=1000)
    assert resp._content == b"<html>ok</html>"
    assert captured["stream"] is True and captured["timeout"] == 15


def test_connection_to_a_private_ip_is_refused_even_if_the_precheck_passed(monkeypatch):
    """Simulates DNS rebinding: the name check passes, the socket lands on 127.0.0.1."""
    import http.server
    import threading
    from app.utils import safe_http

    server = http.server.HTTPServer(("127.0.0.1", 0), http.server.SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        # the check saw a public answer, the connection-time lookup returns loopback
        monkeypatch.setattr(safe_http, "ensure_public_url", lambda u: u)
        def rebinding_dns(host, port, *args, **kwargs):
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", int(port or 0)))]

        monkeypatch.setattr(socket, "getaddrinfo", rebinding_dns)
        with pytest.raises(safe_http.UnsafeURLError):
            safe_http.safe_get(f"http://rebind.test:{server.server_port}/", timeout=5)
    finally:
        server.shutdown()
