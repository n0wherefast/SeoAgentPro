"""Smoke tests: the app imports, starts and validates input without any API key."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


@pytest.fixture(scope="module")
def client():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app, client=("127.0.0.1", 50000)) as c:
        yield c


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_llm_config_lists_providers(client):
    r = client.get("/api/llm/config")
    assert r.status_code == 200
    assert {"openai", "anthropic", "google", "omniroute"} <= set(r.json()["providers"])


@pytest.mark.parametrize("path", [
    "/api/quick-scan?url=http://127.0.0.1/",
    "/api/scan-full/stream?url=http://localhost:8000/",
    "/api/scan-full/stream?url=https://example.com&competitor_url=http://169.254.169.254/",
])
def test_scan_endpoints_reject_internal_urls(client, path):
    assert client.get(path).status_code == 400


def test_full_scan_limits_auto_competitors(client):
    assert client.get("/api/scan-full/stream?url=https://example.com&auto_competitors=50").status_code == 422


def test_admin_key_protects_llm_switch(client, monkeypatch):
    monkeypatch.setenv("ADMIN_API_KEY", "secret")
    assert client.post("/api/llm/config", json={"provider": "ollama"}).status_code == 401
    r = client.post("/api/llm/config", json={"provider": "ollama"}, headers={"X-API-Key": "secret"})
    assert r.status_code == 200 and r.json()["provider"] == "ollama"


def test_cors_preflight_allows_put_for_provider_settings():
    from fastapi.testclient import TestClient
    from app.main import app

    r = TestClient(app, client=("127.0.0.1", 50000)).options(
        "/api/llm/providers/omniroute",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "PUT",
            "Access-Control-Request-Headers": "content-type,x-api-key",
        },
    )
    assert r.status_code == 200
    assert "PUT" in r.headers["access-control-allow-methods"]
