"""Shared fixtures: every test gets its own settings file and a clean provider environment."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

_PROVIDER_ENV = [
    "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_API_KEY", "GEMINI_API_KEY",
    "MISTRAL_API_KEY", "OMNIROUTE_API_KEY", "LLM_PROVIDER", "LLM_MODEL", "ADMIN_API_KEY", "OLLAMA_BASE_URL",
    "EMBEDDING_PROVIDER", "AI_CACHE_TTL_HOURS", "LLM_MAX_TOKENS", "PAGESPEED_API_KEY", "GOOGLE_PSI_KEY",
]


@pytest.fixture(autouse=True)
def isolated_llm_settings(tmp_path, monkeypatch):
    for name in _PROVIDER_ENV:
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("LLM_SETTINGS_PATH", str(tmp_path / "llm_settings.json"))
    monkeypatch.setenv("APP_DATA_DIR", str(tmp_path / "appdata"))  # AI cache + chat history DB
    monkeypatch.setenv("CHROMA_PERSIST_DIR", str(tmp_path / "chroma"))  # never touch the real vector DB
    from app.core import vector_store
    vector_store.reset_chroma_client()
    from app.core.llm_factory import reset_llm_instances
    reset_llm_instances()
    yield
    reset_llm_instances()
    vector_store.reset_chroma_client()
