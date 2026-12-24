"""PageSpeed key storage, error explanations and the shared issue pipeline."""

import json
from types import SimpleNamespace

from app.core import llm_settings
from app.modules.competitor import lighthouse_client as lc

KEY = "AIzaTestKey1234567890abcdefghijklmno"


def test_pagespeed_key_is_saved_masked_and_removable(monkeypatch):
    assert llm_settings.get_service_key("pagespeed") == ("", None)
    monkeypatch.setenv("PAGESPEED_API_KEY", "env-key-123456789")
    assert llm_settings.get_service_key("pagespeed") == ("env-key-123456789", "env")

    llm_settings.save_service_key("pagespeed", api_key=KEY)
    assert llm_settings.get_service_key("pagespeed") == (KEY, "settings")
    view = llm_settings.public_view()
    assert KEY not in json.dumps(view)
    assert view["services"]["pagespeed"]["has_key"] and view["services"]["pagespeed"]["key_source"] == "settings"

    llm_settings.save_service_key("pagespeed", clear_api_key=True)
    assert llm_settings.get_service_key("pagespeed")[1] == "env"


def test_service_route_saves_key_without_returning_it():
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app, client=("127.0.0.1", 50000))
    r = client.put("/api/llm/services/pagespeed", json={"api_key": KEY})
    assert r.status_code == 200 and KEY not in r.text
    assert r.json()["service"]["has_key"] is True
    assert client.put("/api/llm/services/unknown", json={"api_key": KEY}).status_code == 404


def _fake_get(status, payload, seen):
    def get(url, params=None, headers=None, timeout=None):
        seen.update(url=url, params=params or {}, headers=headers or {})
        return SimpleNamespace(status_code=status, json=lambda: payload)
    return get


def test_key_travels_in_header_never_in_url(monkeypatch):
    llm_settings.save_service_key("pagespeed", api_key=KEY)
    seen = {}
    report = {"lighthouseResult": {"categories": {"performance": {"score": 0.87}}, "audits": {}}}
    monkeypatch.setattr(lc.requests, "get", _fake_get(200, report, seen))
    result = lc.run_performance_engine("https://example.com")
    assert result["performance_score"] == 87
    assert seen["headers"]["X-goog-api-key"] == KEY
    assert KEY not in json.dumps(seen["params"]) and KEY not in seen["url"]


def test_quota_without_key_explains_how_to_fix(monkeypatch):
    seen = {}
    monkeypatch.setattr(lc.requests, "get", _fake_get(429, {"error": {"message": "Quota exceeded"}}, seen))
    result = lc.run_performance_engine("https://example.com")
    assert result["performance_score"] is None
    assert result["reason"] == "no_key" and result["has_key"] is False
    assert "Impostazioni" in result["error"]


def test_invalid_key_is_reported(monkeypatch):
    llm_settings.save_service_key("pagespeed", api_key=KEY)
    monkeypatch.setattr(lc.requests, "get", _fake_get(400, {"error": {"message": "API key not valid."}}, {}))
    assert lc.run_performance_engine("https://example.com")["reason"] == "invalid_key"


def test_every_scan_uses_the_same_issue_set(monkeypatch):
    """Quick, full and advanced audit all go through analyze_page: same page → same issues."""
    import app.modules.seo_audit as seo_audit

    monkeypatch.setattr(seo_audit, "run_technical_checks", lambda s, u: {"technical_errors": [], "technical_flags": {}})
    html = '<html><body><img src="http://cdn.example/a.png"><script>var k="sk_live_abc123"</script></body></html>'
    scraped = {"title": "Titolo", "word_count": 1000, "headings": {"h1": ["Titolo"]}}
    onpage, technical = seo_audit.analyze_page(scraped, html, "https://example.com")
    ids = {i["id"] for i in onpage}
    assert {"security_leak", "mixed_content", "short_title"} <= ids
    assert "thin_content" not in ids  # word_count from the scraper is used, not the paragraph count
