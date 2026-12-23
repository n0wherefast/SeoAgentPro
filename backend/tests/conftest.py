"""Shared fixtures: every test gets its own settings file and a clean provider environment."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

_PROVIDER_ENV = [
    "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_API_KEY", "GEMINI_API_KEY",
    "MISTRAL_API_KEY", "OMNIROUTE_API_KEY", "LLM_PROVIDER", "LLM_MODEL", "ADMIN_API_KEY", "OLLAMA_BASE_URL",
]


@pytest.fixture(autouse=True)
def isolated_llm_settings(tmp_path, monkeypatch):
    for name in _PROVIDER_ENV:
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("LLM_SETTINGS_PATH", str(tmp_path / "llm_settings.json"))
    from app.core.llm_factory import reset_llm_instances
    reset_llm_instances()
    yield
    reset_llm_instances()
