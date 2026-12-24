"""
LLM provider presets and user settings (API keys, base URLs, models).

- PROVIDERS describes the presets shown in the Settings page.
- Settings chosen by the user are saved OUTSIDE the project folder, in the per-user
  config directory (Windows: %LOCALAPPDATA%\\SeoAgentPro, macOS: ~/Library/Application
  Support/SeoAgentPro, Linux: ~/.config/seo-agent-pro), so API keys are never synced by
  OneDrive/Dropbox or committed. Override with LLM_SETTINGS_PATH. A file left in the
  old location (backend/data/llm_settings.json) is moved there automatically.
- API keys are never returned by the API: only a masked hint is exposed.
- A key saved in the settings wins over the matching environment variable, so
  an existing backend/.env keeps working until the user overrides it.

Single-tenant by design: the configuration is shared by everyone who can reach
this backend. Set ADMIN_API_KEY to restrict who can change it.
"""

import hashlib
import json
import logging
import os
import re
import shutil
import sys
import tempfile
import threading
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

# ── External services (non-LLM keys) ───────────────────────────────────────
SERVICES: Dict[str, Dict[str, Any]] = {
    "pagespeed": {
        "label": "Google PageSpeed Insights",
        "description": "Calcola il punteggio performance e i Core Web Vitals in ogni scansione. "
                       "Senza chiave Google applica una quota condivisa che di solito è già esaurita.",
        "env_keys": ["PAGESPEED_API_KEY", "GOOGLE_PSI_KEY"],
        "key_url": "https://developers.google.com/speed/docs/insights/v5/get-started",
    },
}

# ── Presets ────────────────────────────────────────────────────────────────
# kind: which client is used to talk to the provider
#   anthropic     → langchain-anthropic
#   openai        → langchain-openai (api.openai.com)
#   openai_compat → langchain-openai pointed to another OpenAI-compatible base URL
#   mistral / ollama → their own clients
PROVIDERS: Dict[str, Dict[str, Any]] = {
    "anthropic": {
        "label": "Claude (Anthropic)",
        "icon": "🟣",
        "description": "Modelli Claude di Anthropic.",
        "kind": "anthropic",
        "env_keys": ["ANTHROPIC_API_KEY"],
        "requires_key": True,
        "key_url": "https://console.anthropic.com/settings/keys",
        "default_base_url": None,
        "base_url_editable": False,
        "models": [
            "claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5",
            "claude-fable-5-2", "claude-sonnet-4-20250514",
        ],
        "default_model": "claude-sonnet-5-5",
    },
    "openai": {
        "label": "OpenAI",
        "icon": "🟢",
        "description": "GPT di OpenAI. La stessa chiave serve anche per gli embedding di RAG e AI Chat.",
        "kind": "openai",
        "env_keys": ["OPENAI_API_KEY"],
        "requires_key": True,
        "key_url": "https://platform.openai.com/api-keys",
        "default_base_url": None,
        "base_url_editable": False,
        "models": ["gpt-4o-mini", "gpt-4o", "gpt-4.1", "gpt-4.1-mini", "gpt-5", "gpt-5-mini"],
        "default_model": "gpt-4o-mini",
    },
    "google": {
        "label": "Google (Gemini)",
        "icon": "🔵",
        "description": "Gemini tramite l'endpoint OpenAI-compatibile di Google AI Studio.",
        "kind": "openai_compat",
        "env_keys": ["GOOGLE_API_KEY", "GEMINI_API_KEY"],
        "requires_key": True,
        "key_url": "https://aistudio.google.com/apikey",
        "default_base_url": "https://generativelanguage.googleapis.com/v1beta/openai/",
        "base_url_editable": False,
        "models": ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.5-flash-lite"],
        "default_model": "gemini-2.5-flash",
    },
    "omniroute": {
        "label": "OmniRoute",
        "icon": "🟠",
        "description": (
            "Gateway AI self-hosted compatibile con l'API OpenAI. Avvia OmniRoute, indica qui il suo "
            "indirizzo e il nome del modello/combo configurato (usa «Carica modelli» per vederli)."
        ),
        "kind": "openai_compat",
        "env_keys": ["OMNIROUTE_API_KEY"],
        "requires_key": False,  # only needed when OmniRoute itself requires an API key
        "key_url": "https://omniroute.online/",
        "default_base_url": "http://localhost:20128/v1",
        "base_url_editable": True,
        "models": [],
        "default_model": "",
    },
    "mistral": {
        "label": "Mistral",
        "icon": "🔷",
        "description": "Modelli Mistral / Devstral.",
        "kind": "mistral",
        "env_keys": ["MISTRAL_API_KEY"],
        "requires_key": True,
        "key_url": "https://console.mistral.ai/api-keys",
        "default_base_url": None,
        "base_url_editable": False,
        "models": ["devstral-small-2505", "mistral-large-latest", "codestral-latest", "mistral-small-latest"],
        "default_model": "devstral-small-2505",
    },
    "ollama": {
        "label": "Ollama (locale)",
        "icon": "🦙",
        "description": "Modelli locali con Ollama. Nessuna chiave necessaria.",
        "kind": "ollama",
        "env_keys": [],
        "requires_key": False,
        "key_url": "https://ollama.com/download",
        "default_base_url": "http://localhost:11434",
        "base_url_editable": True,
        "models": ["llama3.1:8b", "llama3.3:latest", "llama3.1:70b", "qwen2.5:latest", "gemma2:latest"],
        "default_model": "llama3.1:8b",
    },
}

DEFAULT_PROVIDER = "openai"

_KEY_RE = re.compile(r"^[\x21-\x7E]{8,512}$")          # printable ASCII, no spaces/newlines
_MODEL_RE = re.compile(r"^[A-Za-z0-9._:/@+\-]{1,200}$")
_lock = threading.RLock()


LEGACY_SETTINGS_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "llm_settings.json"
_migration_done = False


def user_data_dir() -> Path:
    """Per-user app directory, outside the project (not synced with it nor committed)."""
    custom = os.getenv("APP_DATA_DIR", "").strip()
    if custom:
        return Path(custom)
    if sys.platform == "win32":
        return Path(os.getenv("LOCALAPPDATA") or Path.home() / "AppData" / "Local") / "SeoAgentPro"
    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / "SeoAgentPro"
    return Path(os.getenv("XDG_CONFIG_HOME") or Path.home() / ".config") / "seo-agent-pro"


def default_settings_path() -> Path:
    return user_data_dir() / "llm_settings.json"


def _migrate_legacy(target: Path) -> None:
    """Move backend/data/llm_settings.json (older versions) to the per-user location, once."""
    global _migration_done
    if _migration_done:
        return
    _migration_done = True
    if not LEGACY_SETTINGS_PATH.exists() or LEGACY_SETTINGS_PATH.resolve() == target.resolve():
        return
    if target.exists():
        logger.warning(
            "Trovato un vecchio file impostazioni in %s (ignorato: è in uso %s). Eliminalo: contiene API key.",
            LEGACY_SETTINGS_PATH, target,
        )
        return
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(LEGACY_SETTINGS_PATH), str(target))
        logger.info("Impostazioni AI spostate fuori dalla cartella del progetto: %s", target)
    except OSError as e:
        logger.warning("Impossibile spostare %s: %s", LEGACY_SETTINGS_PATH, e)


def _settings_path() -> Path:
    custom = os.getenv("LLM_SETTINGS_PATH", "").strip()
    if custom:
        return Path(custom)
    path = default_settings_path()
    _migrate_legacy(path)
    return path


# ── Persistence ────────────────────────────────────────────────────────────

def _load() -> Dict[str, Any]:
    path = _settings_path()
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict):
            data.setdefault("providers", {})
            data.setdefault("services", {})
            return data
    except FileNotFoundError:
        pass
    except Exception as e:
        logger.error("Impossibile leggere %s: %s", path, e)
    return {"providers": {}, "services": {}}


def _save(data: Dict[str, Any]) -> None:
    path = _settings_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=".llm_settings_", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        try:
            os.chmod(tmp, 0o600)  # owner-only where the OS supports it
        except OSError:
            pass
        os.replace(tmp, path)
    except Exception:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


# ── Validation ─────────────────────────────────────────────────────────────

def _require_provider(provider: str) -> str:
    provider = (provider or "").lower().strip()
    if provider not in PROVIDERS:
        raise ValueError(f"Provider non supportato: '{provider}'. Disponibili: {', '.join(PROVIDERS)}")
    return provider


def _clean_key(api_key: str) -> str:
    api_key = (api_key or "").strip()
    if not _KEY_RE.match(api_key):
        raise ValueError("API key non valida: usa solo caratteri ASCII visibili, senza spazi (8-512 caratteri).")
    return api_key


def _clean_base_url(base_url: str) -> str:
    base_url = (base_url or "").strip()
    parsed = urlparse(base_url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("Base URL non valida: deve iniziare con http:// o https://")
    if parsed.username or parsed.password:
        raise ValueError("Base URL non valida: non inserire credenziali nell'URL (usa il campo API key).")
    return base_url.rstrip("/")


def _clean_model(model: str) -> str:
    model = (model or "").strip()
    if not _MODEL_RE.match(model):
        raise ValueError("Nome modello non valido.")
    return model


# ── Public API ─────────────────────────────────────────────────────────────

def get_api_key(provider: str) -> Tuple[str, Optional[str]]:
    """Return (key, source) where source is 'settings', 'env' or None."""
    provider = _require_provider(provider)
    with _lock:
        stored = (_load()["providers"].get(provider) or {}).get("api_key")
    if stored:
        return stored, "settings"
    for name in PROVIDERS[provider]["env_keys"]:
        value = os.getenv(name, "").strip()
        if value:
            return value, "env"
    return "", None


def get_base_url(provider: str) -> Optional[str]:
    provider = _require_provider(provider)
    spec = PROVIDERS[provider]
    with _lock:
        stored = (_load()["providers"].get(provider) or {}).get("base_url")
    if stored and spec["base_url_editable"]:
        return stored
    if provider == "ollama":
        return os.getenv("OLLAMA_BASE_URL", "").strip() or spec["default_base_url"]
    return spec["default_base_url"]


def get_saved_model(provider: str) -> str:
    provider = _require_provider(provider)
    with _lock:
        saved = (_load()["providers"].get(provider) or {}).get("model")
    return saved or PROVIDERS[provider]["default_model"]


def get_active() -> Tuple[str, str]:
    """Return the active (provider, model). Falls back to env vars, then defaults."""
    with _lock:
        data = _load()
    provider = data.get("active_provider") or os.getenv("LLM_PROVIDER", "").lower().strip() or DEFAULT_PROVIDER
    if provider not in PROVIDERS:
        logger.warning("Provider '%s' non supportato: uso '%s'.", provider, DEFAULT_PROVIDER)
        provider = DEFAULT_PROVIDER
    if data.get("active_provider"):
        return provider, get_saved_model(provider)
    explicit = os.getenv("LLM_MODEL", "").strip()
    return provider, explicit or get_saved_model(provider)


def is_configured(provider: str) -> bool:
    provider = _require_provider(provider)
    spec = PROVIDERS[provider]
    if spec["requires_key"] and not get_api_key(provider)[0]:
        return False
    if not get_saved_model(provider):  # e.g. OmniRoute: model names are user-defined
        return False
    if spec["kind"] in ("openai_compat", "ollama") and not get_base_url(provider):
        return False
    return True


def fingerprint(provider: str) -> str:
    """Short hash of everything that affects the client; used to invalidate cached LLM instances."""
    key, _ = get_api_key(provider)
    raw = f"{key}|{get_base_url(provider)}"
    return hashlib.sha256(raw.encode()).hexdigest()[:12]


def _require_service(service: str) -> str:
    service = (service or "").lower().strip()
    if service not in SERVICES:
        raise ValueError(f"Servizio non supportato: '{service}'. Disponibili: {', '.join(SERVICES)}")
    return service


def get_service_key(service: str) -> Tuple[str, Optional[str]]:
    """Return (key, source) for an external service; source is 'settings', 'env' or None."""
    service = _require_service(service)
    with _lock:
        stored = (_load()["services"].get(service) or {}).get("api_key")
    if stored:
        return stored, "settings"
    for name in SERVICES[service]["env_keys"]:
        value = os.getenv(name, "").strip()
        if value:
            return value, "env"
    return "", None


def save_service_key(service: str, api_key: Optional[str] = None, clear_api_key: bool = False) -> None:
    service = _require_service(service)
    with _lock:
        data = _load()
        entry = dict(data["services"].get(service) or {})
        if clear_api_key:
            entry.pop("api_key", None)
        elif api_key:
            entry["api_key"] = _clean_key(api_key)
        data["services"][service] = entry
        _save(data)


def mask_key(key: str) -> str:
    return "••••" + key[-4:] if len(key) >= 12 else "••••"


def sanitize_message(message: str, provider: Optional[str] = None) -> str:
    """Remove any API key from an error message before it is logged or returned."""
    text = str(message)
    keys = []
    if provider in PROVIDERS:
        keys.append(get_api_key(provider)[0])
    for name in PROVIDERS:
        keys.append(get_api_key(name)[0])
    for name in SERVICES:
        keys.append(get_service_key(name)[0])
    for key in {k for k in keys if k and len(k) >= 8}:
        text = text.replace(key, "***")
    return text[:400]


def save_provider(
    provider: str,
    api_key: Optional[str] = None,
    clear_api_key: bool = False,
    base_url: Optional[str] = None,
    model: Optional[str] = None,
) -> None:
    """Update a provider's settings. Fields left as None are unchanged."""
    provider = _require_provider(provider)
    spec = PROVIDERS[provider]
    with _lock:
        data = _load()
        entry = dict(data["providers"].get(provider) or {})
        if clear_api_key:
            entry.pop("api_key", None)
        elif api_key:
            entry["api_key"] = _clean_key(api_key)
        if base_url is not None:
            if not spec["base_url_editable"]:
                raise ValueError(f"{spec['label']}: la base URL non è modificabile.")
            if base_url.strip():
                entry["base_url"] = _clean_base_url(base_url)
            else:
                entry.pop("base_url", None)  # empty → back to the default
        if model is not None:
            if model.strip():
                entry["model"] = _clean_model(model)
            else:
                entry.pop("model", None)
        data["providers"][provider] = entry
        _save(data)


def set_active(provider: str, model: Optional[str] = None) -> Tuple[str, str]:
    provider = _require_provider(provider)
    with _lock:
        data = _load()
        if model:
            entry = dict(data["providers"].get(provider) or {})
            entry["model"] = _clean_model(model)
            data["providers"][provider] = entry
        data["active_provider"] = provider
        _save(data)
    return provider, get_saved_model(provider)


def public_view() -> Dict[str, Any]:
    """Everything the Settings page needs. Never includes an API key."""
    active_provider, active_model = get_active()
    providers = {}
    for pid, spec in PROVIDERS.items():
        key, source = get_api_key(pid)
        providers[pid] = {
            "label": spec["label"],
            "icon": spec["icon"],
            "description": spec["description"],
            "kind": spec["kind"],
            "models": spec["models"],
            "default_model": spec["default_model"],
            "model": get_saved_model(pid),
            "free_text_model": not spec["models"],
            "requires_key": spec["requires_key"],
            "has_key": bool(key),
            "key_hint": mask_key(key) if key else None,
            "key_source": source,
            "key_url": spec["key_url"],
            "base_url": get_base_url(pid),
            "default_base_url": spec["default_base_url"],
            "base_url_editable": spec["base_url_editable"],
            "supports_model_listing": spec["kind"] in ("openai", "openai_compat"),
            "configured": is_configured(pid),
        }
    services = {}
    for sid, spec in SERVICES.items():
        key, source = get_service_key(sid)
        services[sid] = {
            "label": spec["label"],
            "description": spec["description"],
            "has_key": bool(key),
            "key_hint": mask_key(key) if key else None,
            "key_source": source,
            "key_url": spec["key_url"],
        }
    return {
        "current_provider": active_provider,
        "current_model": active_model,
        "providers": providers,
        "services": services,
    }
