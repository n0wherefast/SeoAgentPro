"""
Multi-provider LLM factory.

Providers, keys, base URLs and the active model come from app.core.llm_settings
(Settings page, with .env as fallback). All modules should call get_shared_llm()
and read replies with message_text(), never `.content` directly: some providers
return a list of content blocks instead of a plain string.
"""

import logging
import os
from typing import Any, Dict, Optional

from langchain_core.language_models.chat_models import BaseChatModel

from app.core import llm_settings
from app.core.llm_settings import PROVIDERS

logger = logging.getLogger(__name__)

# OpenAI reasoning models reject a custom temperature
_NO_TEMPERATURE_PREFIXES = ("o1", "o3", "o4", "gpt-5")

_instances: Dict[str, BaseChatModel] = {}


def message_text(message_or_chunk: Any) -> str:
    """Plain text of an LLM reply (str content, or a list of text blocks)."""
    content = getattr(message_or_chunk, "content", message_or_chunk)
    if content is None:
        return ""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and block.get("type", "text") == "text":
                parts.append(str(block.get("text", "")))
        return "".join(parts)
    return str(content)


def _temperature() -> float:
    try:
        return float(os.getenv("LLM_TEMPERATURE", "0"))
    except ValueError:
        return 0.0


def _build_llm(provider: str, model: str, streaming: bool) -> BaseChatModel:
    """Instantiate the LangChain chat model for a provider using its saved settings."""
    spec = PROVIDERS[provider]
    api_key, _ = llm_settings.get_api_key(provider)
    base_url = llm_settings.get_base_url(provider)

    if spec["requires_key"] and not api_key:
        raise ValueError(
            f"{spec['label']}: API key non configurata. Inseriscila in Impostazioni → Provider AI "
            f"o in backend/.env."
        )
    if not model:
        raise ValueError(f"{spec['label']}: nessun modello selezionato. Sceglilo in Impostazioni → Provider AI.")

    kind = spec["kind"]
    temperature = _temperature()

    if kind == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model=model,
            temperature=temperature,
            api_key=api_key,
            streaming=streaming,
            max_tokens=int(os.getenv("LLM_MAX_TOKENS", "4096")),
            timeout=120,
        )

    if kind in ("openai", "openai_compat"):
        from langchain_openai import ChatOpenAI
        kwargs: Dict[str, Any] = {
            "model": model,
            "api_key": api_key or "not-needed",  # OpenAI-compatible gateways may not require a key
            "streaming": streaming,
            "timeout": 120,
        }
        if base_url:
            kwargs["base_url"] = base_url
        if not model.lower().startswith(_NO_TEMPERATURE_PREFIXES):
            kwargs["temperature"] = temperature
        return ChatOpenAI(**kwargs)

    if kind == "mistral":
        from langchain_mistralai import ChatMistralAI
        return ChatMistralAI(model=model, temperature=temperature, api_key=api_key, streaming=streaming)

    if kind == "ollama":
        from langchain_ollama import ChatOllama
        return ChatOllama(model=model, temperature=temperature, base_url=base_url)

    raise ValueError(f"Tipo di provider non gestito: {kind}")


def build_llm_for(provider: str, model: Optional[str] = None, streaming: bool = False) -> BaseChatModel:
    """Fresh (uncached) client for a specific provider, e.g. to test a connection."""
    provider = provider.lower().strip()
    if provider not in PROVIDERS:
        raise ValueError(f"Provider non supportato: '{provider}'")
    return _build_llm(provider, model or llm_settings.get_saved_model(provider), streaming)


def get_shared_llm(streaming: bool = False) -> BaseChatModel:
    """
    Singleton client for the active provider/model. The cache key includes a
    fingerprint of the key and base URL, so changes made in Settings apply to
    the next request without restarting the server.
    """
    provider, model = llm_settings.get_active()
    cache_key = f"{provider}:{model}:{llm_settings.fingerprint(provider)}:stream={streaming}"
    if cache_key not in _instances:
        logger.info("Creating LLM instance: provider=%s model=%s streaming=%s", provider, model, streaming)
        _instances[cache_key] = _build_llm(provider, model, streaming)
    return _instances[cache_key]


def set_provider(provider: str, model: Optional[str] = None) -> Dict[str, str]:
    """Make a provider (and optionally a model) the active one. Persisted across restarts."""
    active, active_model = llm_settings.set_active(provider, model)
    reset_llm_instances()
    logger.info("Switched LLM to provider=%s model=%s", active, active_model)
    return {"provider": active, "model": active_model}


def get_current_provider_info() -> Dict[str, Any]:
    """Active provider/model plus every preset with its (masked) configuration state."""
    return llm_settings.public_view()


def reset_llm_instances() -> None:
    _instances.clear()
