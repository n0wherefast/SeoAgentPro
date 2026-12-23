"""Tests for the LLM provider settings: store, factory and API."""

import json
from types import SimpleNamespace

import pytest

from app.core import llm_settings
from app.core.llm_factory import (
    build_llm_for, get_shared_llm, message_text, reset_llm_instances, set_provider,
)

FAKE_KEY = "sk-test-1234567890abcdef"


# ── store ──────────────────────────────────────────────────────────────────

def test_presets_include_the_four_requested_providers():
    assert {"anthropic", "openai", "google", "omniroute"} <= set(llm_settings.PROVIDERS)


def test_key_is_saved_and_never_exposed_in_the_public_view():
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    assert llm_settings.get_api_key("openai") == (FAKE_KEY, "settings")
    view = llm_settings.public_view()
    assert FAKE_KEY not in json.dumps(view)
    openai = view["providers"]["openai"]
    assert openai["has_key"] and openai["configured"]
    assert openai["key_hint"] == "••••cdef" and openai["key_source"] == "settings"


def test_env_key_is_used_when_nothing_is_saved_and_settings_override_it(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "env-key-abcdefghij")
    assert llm_settings.get_api_key("anthropic") == ("env-key-abcdefghij", "env")
    llm_settings.save_provider("anthropic", api_key="saved-key-abcdefghij")
    assert llm_settings.get_api_key("anthropic") == ("saved-key-abcdefghij", "settings")
    llm_settings.save_provider("anthropic", clear_api_key=True)
    assert llm_settings.get_api_key("anthropic") == ("env-key-abcdefghij", "env")


def test_google_accepts_either_env_variable(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "gemini-key-abcdefghij")
    assert llm_settings.get_api_key("google")[0] == "gemini-key-abcdefghij"


@pytest.mark.parametrize("bad", ["short", "has space in it 12345", "line\nbreak12345", "chiave-è-non-ascii-123"])
def test_invalid_keys_are_rejected(bad):
    with pytest.raises(ValueError):
        llm_settings.save_provider("openai", api_key=bad)


def test_empty_key_means_unchanged():
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    llm_settings.save_provider("openai", api_key="", model="gpt-4o")
    assert llm_settings.get_api_key("openai")[0] == FAKE_KEY


@pytest.mark.parametrize("bad", ["ftp://host/v1", "localhost:20128", "http://user:pw@host/v1", "javascript:alert(1)"])
def test_invalid_base_urls_are_rejected(bad):
    with pytest.raises(ValueError):
        llm_settings.save_provider("omniroute", base_url=bad)


def test_base_url_only_editable_where_it_makes_sense():
    with pytest.raises(ValueError):
        llm_settings.save_provider("openai", base_url="http://evil.example/v1")
    llm_settings.save_provider("omniroute", base_url="http://192.168.1.10:20128/v1/")
    assert llm_settings.get_base_url("omniroute") == "http://192.168.1.10:20128/v1"
    llm_settings.save_provider("omniroute", base_url="")  # empty → default
    assert llm_settings.get_base_url("omniroute") == "http://localhost:20128/v1"


def test_omniroute_needs_a_model_but_not_a_key():
    assert not llm_settings.is_configured("omniroute")
    llm_settings.save_provider("omniroute", model="my-combo")
    assert llm_settings.is_configured("omniroute")


def test_unknown_provider_is_rejected():
    with pytest.raises(ValueError):
        llm_settings.save_provider("nope", api_key=FAKE_KEY)


def test_active_provider_defaults_then_persists():
    assert llm_settings.get_active() == ("openai", "gpt-4o-mini")
    set_provider("anthropic", "claude-haiku-5-5")
    assert llm_settings.get_active() == ("anthropic", "claude-haiku-5-5")


def test_sanitize_message_removes_keys():
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    assert FAKE_KEY not in llm_settings.sanitize_message(f"Incorrect API key provided: {FAKE_KEY}", "openai")


# ── factory ────────────────────────────────────────────────────────────────

@pytest.mark.parametrize("provider", ["anthropic", "openai", "google", "mistral"])
def test_every_keyed_provider_builds_a_client(provider):
    llm_settings.save_provider(provider, api_key=FAKE_KEY)
    assert build_llm_for(provider) is not None


def test_omniroute_and_ollama_build_without_a_key():
    llm_settings.save_provider("omniroute", model="my-combo", base_url="http://localhost:20128/v1")
    assert build_llm_for("omniroute") is not None
    assert build_llm_for("ollama") is not None


def test_missing_key_gives_a_clear_error():
    with pytest.raises(ValueError, match="API key non configurata"):
        build_llm_for("anthropic")


def test_google_and_omniroute_use_their_own_base_url():
    llm_settings.save_provider("google", api_key=FAKE_KEY)
    llm_settings.save_provider("omniroute", model="x", base_url="http://10.0.0.5:20128/v1")
    assert "generativelanguage.googleapis.com" in str(build_llm_for("google").openai_api_base)
    assert str(build_llm_for("omniroute").openai_api_base) == "http://10.0.0.5:20128/v1"


def test_reasoning_models_get_no_temperature():
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    assert build_llm_for("openai", "gpt-5").temperature is None
    assert build_llm_for("openai", "o3-mini").temperature is None
    assert build_llm_for("openai", "gpt-4o-mini").temperature == 0


def test_shared_llm_follows_settings_changes_without_restart():
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    first = get_shared_llm()
    assert get_shared_llm() is first  # cached
    llm_settings.save_provider("openai", api_key="another-key-1234567890")
    assert get_shared_llm() is not first  # key changed → new client
    set_provider("openai", "gpt-4o")
    assert get_shared_llm().model_name == "gpt-4o"


def test_message_text_handles_strings_and_block_lists():
    assert message_text(SimpleNamespace(content="ciao")) == "ciao"
    blocks = [{"type": "text", "text": "Ci"}, {"type": "tool_use", "id": "x"}, {"type": "text", "text": "ao"}]
    assert message_text(SimpleNamespace(content=blocks)) == "Ciao"
    assert message_text(SimpleNamespace(content=None)) == ""


def test_embeddings_use_the_openai_key_from_settings():
    from app.core.vector_store import embeddings_available, get_embeddings
    assert not embeddings_available()
    with pytest.raises(ValueError, match="OpenAI"):
        get_embeddings()
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    assert embeddings_available()
    first = get_embeddings()
    assert get_embeddings() is first
    llm_settings.save_provider("openai", api_key="another-key-1234567890")
    assert get_embeddings() is not first


# ── API ────────────────────────────────────────────────────────────────────

@pytest.fixture()
def client():
    from fastapi.testclient import TestClient
    from app.main import app
    with TestClient(app) as c:
        yield c


def test_api_save_then_read_never_leaks_the_key(client):
    r = client.put("/api/llm/providers/anthropic", json={"api_key": FAKE_KEY, "model": "claude-haiku-5-5"})
    assert r.status_code == 200 and FAKE_KEY not in r.text
    cfg = client.get("/api/llm/config")
    assert FAKE_KEY not in cfg.text
    assert cfg.json()["providers"]["anthropic"]["has_key"] is True
    assert cfg.json()["providers"]["anthropic"]["model"] == "claude-haiku-5-5"


def test_api_validation_errors_are_400_and_unknown_provider_404(client):
    assert client.put("/api/llm/providers/openai", json={"api_key": "bad key"}).status_code == 400
    assert client.put("/api/llm/providers/omniroute", json={"base_url": "ftp://x"}).status_code == 400
    assert client.put("/api/llm/providers/nope", json={"api_key": FAKE_KEY}).status_code == 404


def test_api_writes_need_the_admin_key_when_configured(client, monkeypatch):
    monkeypatch.setenv("ADMIN_API_KEY", "secret")
    assert client.get("/api/llm/config").json()["admin_key_required"] is True
    for method, path, body in [
        ("put", "/api/llm/providers/openai", {"api_key": FAKE_KEY}),
        ("post", "/api/llm/config", {"provider": "openai"}),
        ("post", "/api/llm/providers/openai/test", {}),
        ("post", "/api/llm/providers/openai/models", {}),
    ]:
        assert getattr(client, method)(path, json=body).status_code == 401, path
    ok = client.put("/api/llm/providers/openai", json={"api_key": FAKE_KEY}, headers={"X-API-Key": "secret"})
    assert ok.status_code == 200


def test_api_test_endpoint_reports_success_and_failure(client, monkeypatch):
    import app.routes.llm_config as routes

    class FakeLLM:
        def invoke(self, _prompt):
            return SimpleNamespace(content=[{"type": "text", "text": "OK"}])

    monkeypatch.setattr(routes, "build_llm_for", lambda provider, model=None: FakeLLM())
    r = client.post("/api/llm/providers/anthropic/test", json={"model": "claude-haiku-5-5"})
    assert r.json()["ok"] is True and r.json()["reply"] == "OK"

    class Boom(Exception):
        status_code = 401

    def broken(provider, model=None):
        class L:
            def invoke(self, _):
                raise Boom(f"Incorrect API key provided: {FAKE_KEY}")
        return L()

    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    monkeypatch.setattr(routes, "build_llm_for", broken)
    r = client.post("/api/llm/providers/openai/test", json={})
    assert r.json()["ok"] is False and FAKE_KEY not in r.text and "401" in r.json()["error"]


def test_api_test_endpoint_without_key_explains_what_to_do(client):
    body = client.post("/api/llm/providers/google/test", json={}).json()
    assert body["ok"] is False and "API key" in body["error"]


def test_api_lists_models_from_an_openai_compatible_server(client, monkeypatch):
    import app.routes.llm_config as routes
    seen = {}

    def fake_get(url, headers=None, timeout=None):
        seen.update(url=url, headers=headers)
        return SimpleNamespace(
            raise_for_status=lambda: None,
            json=lambda: {"data": [{"id": "models/b-model"}, {"id": "a-model"}, {"id": "a-model"}]},
        )

    monkeypatch.setattr(routes.requests, "get", fake_get)
    llm_settings.save_provider("omniroute", base_url="http://localhost:20128/v1", api_key="omni-key-1234567890")
    r = client.post("/api/llm/providers/omniroute/models")
    assert r.json() == {"models": ["a-model", "b-model"]}
    assert seen["url"] == "http://localhost:20128/v1/models"
    assert seen["headers"] == {"Authorization": "Bearer omni-key-1234567890"}
    assert client.post("/api/llm/providers/anthropic/models").status_code == 400
