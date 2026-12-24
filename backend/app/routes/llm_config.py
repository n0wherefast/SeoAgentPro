"""
LLM provider settings API (used by the Settings page).

GET  /api/llm/config                      current provider + all presets (keys are never returned)
POST /api/llm/config                      choose the active provider/model
PUT  /api/llm/providers/{id}              save API key / base URL / model of one provider
POST /api/llm/providers/{id}/test         send a tiny request to verify the key and model
POST /api/llm/providers/{id}/models       list the models exposed by the provider's API
PUT  /api/llm/services/{id}               save / remove the key of an external service (PageSpeed)
POST /api/llm/services/{id}/test          verify a service key with one real request

Every endpoint that changes settings or spends tokens requires the X-API-Key header
when ADMIN_API_KEY is set (see app.core.security).
"""

import asyncio
import logging
import threading
import time
from typing import Optional

import requests
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.core import llm_settings
from app.core.llm_factory import (
    build_llm_for,
    get_current_provider_info,
    message_text,
    reset_llm_instances,
    set_provider,
)
from app.core.llm_settings import PROVIDERS
from app.core.security import admin_key_configured, is_local_request, require_admin_key

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/llm")


class ActiveRequest(BaseModel):
    provider: str = Field(max_length=50)
    model: Optional[str] = Field(default=None, max_length=200)


class ProviderUpdate(BaseModel):
    api_key: Optional[str] = Field(default=None, max_length=600)
    clear_api_key: bool = False
    base_url: Optional[str] = Field(default=None, max_length=500)
    model: Optional[str] = Field(default=None, max_length=200)


class ServiceUpdate(BaseModel):
    api_key: Optional[str] = Field(default=None, max_length=600)
    clear_api_key: bool = False


class ModelRequest(BaseModel):
    model: Optional[str] = Field(default=None, max_length=200)


def _provider_or_404(provider_id: str) -> str:
    provider_id = provider_id.lower().strip()
    if provider_id not in PROVIDERS:
        raise HTTPException(status_code=404, detail=f"Provider sconosciuto: {provider_id}")
    return provider_id


def _view(provider_id: Optional[str] = None) -> dict:
    info = get_current_provider_info()
    info["admin_key_required"] = admin_key_configured()
    return info if provider_id is None else info["providers"][provider_id]


def _index_knowledge_base_in_background() -> None:
    """After an embedding-capable key (OpenAI/Google) is saved, embed the SEO knowledge base with it."""
    def _run():
        try:
            from app.core.knowledge_indexer import index_knowledge_base
            count = index_knowledge_base()
            logger.info("Knowledge base ready: %d documents", count)
        except Exception as e:
            logger.warning("Knowledge base indexing skipped: %s", llm_settings.sanitize_message(e))

    threading.Thread(target=_run, daemon=True, name="kb-indexer").start()


@router.get("/config")
async def get_llm_config(request: Request):
    info = _view()
    # Without ADMIN_API_KEY, changes are accepted only from this machine
    info["config_locked"] = not admin_key_configured() and not is_local_request(request)
    return info


@router.post("/config", dependencies=[Depends(require_admin_key)])
async def update_llm_config(req: ActiveRequest):
    """Switch the active provider and/or model (persisted)."""
    provider = _provider_or_404(req.provider)
    try:
        result = set_provider(provider, req.model)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"status": "ok", **result}


@router.put("/providers/{provider_id}", dependencies=[Depends(require_admin_key)])
async def save_provider_settings(provider_id: str, req: ProviderUpdate):
    provider_id = _provider_or_404(provider_id)
    try:
        llm_settings.save_provider(
            provider_id,
            api_key=req.api_key,
            clear_api_key=req.clear_api_key,
            base_url=req.base_url,
            model=req.model,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    reset_llm_instances()
    if provider_id in ("openai", "google") and req.api_key:
        _index_knowledge_base_in_background()
    return {"status": "saved", "provider": _view(provider_id)}


def _friendly_error(error: Exception, provider_id: str) -> str:
    status = getattr(error, "status_code", None)
    name = type(error).__name__
    base_url = llm_settings.get_base_url(provider_id)
    if status in (401, 403):
        return f"Chiave API rifiutata dal provider (HTTP {status}). Controlla che sia corretta e abilitata."
    if status == 404:
        return "Modello o endpoint non trovato (HTTP 404). Controlla il nome del modello e la base URL."
    if status == 429:
        return "Limite di richieste o credito esaurito (HTTP 429)."
    if "Connect" in name or "Timeout" in name:
        target = f" su {base_url}" if base_url else ""
        return f"Impossibile raggiungere il provider{target}. Verifica che il servizio sia avviato e l'indirizzo corretto."
    return llm_settings.sanitize_message(f"{name}: {error}", provider_id)


@router.post("/providers/{provider_id}/test", dependencies=[Depends(require_admin_key)])
async def test_provider(provider_id: str, req: ModelRequest):
    """Send one tiny prompt with the saved key/model. Costs a few tokens."""
    provider_id = _provider_or_404(provider_id)

    def _run() -> dict:
        started = time.monotonic()
        try:
            llm = build_llm_for(provider_id, req.model)
            reply = message_text(llm.invoke("Rispondi soltanto con la parola OK.")).strip()
        except ValueError as e:  # missing key / model: a configuration problem, not a provider failure
            return {"ok": False, "error": str(e)}
        except Exception as e:
            logger.warning("Provider test failed (%s): %s", provider_id, llm_settings.sanitize_message(e, provider_id))
            return {"ok": False, "error": _friendly_error(e, provider_id)}
        return {
            "ok": True,
            "model": req.model or llm_settings.get_saved_model(provider_id),
            "latency_ms": int((time.monotonic() - started) * 1000),
            "reply": reply[:80],
        }

    return await asyncio.to_thread(_run)


@router.post("/providers/{provider_id}/models", dependencies=[Depends(require_admin_key)])
async def list_provider_models(provider_id: str):
    """Ask an OpenAI-compatible API (GET {base_url}/models) which models it offers."""
    provider_id = _provider_or_404(provider_id)
    spec = PROVIDERS[provider_id]
    if spec["kind"] not in ("openai", "openai_compat"):
        raise HTTPException(status_code=400, detail="Questo provider non supporta l'elenco automatico dei modelli.")

    base_url = (llm_settings.get_base_url(provider_id) or "https://api.openai.com/v1").rstrip("/")
    api_key, _ = llm_settings.get_api_key(provider_id)
    if spec["requires_key"] and not api_key:
        raise HTTPException(status_code=400, detail=f"{spec['label']}: inserisci prima la API key.")

    def _run() -> list:
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        r = requests.get(f"{base_url}/models", headers=headers, timeout=10)
        r.raise_for_status()
        payload = r.json()
        items = payload.get("data", payload) if isinstance(payload, dict) else payload
        ids = []
        for item in items if isinstance(items, list) else []:
            model_id = item.get("id") if isinstance(item, dict) else None
            if isinstance(model_id, str):
                ids.append(model_id.removeprefix("models/"))  # Google prefixes ids with "models/"
        return sorted(set(ids))[:300]

    try:
        models = await asyncio.to_thread(_run)
    except requests.HTTPError as e:
        code = e.response.status_code if e.response is not None else 0
        detail = "Chiave API rifiutata dal provider." if code in (401, 403) else f"Il provider ha risposto HTTP {code}."
        raise HTTPException(status_code=502, detail=detail)
    except requests.RequestException:
        raise HTTPException(
            status_code=502,
            detail=f"Impossibile raggiungere {base_url}. Verifica che il servizio sia avviato e l'indirizzo corretto.",
        )
    except ValueError:
        raise HTTPException(status_code=502, detail="Risposta del provider non valida.")
    return {"models": models}


def _service_or_404(service_id: str) -> str:
    service_id = service_id.lower().strip()
    if service_id not in llm_settings.SERVICES:
        raise HTTPException(status_code=404, detail=f"Servizio sconosciuto: {service_id}")
    return service_id


@router.put("/services/{service_id}", dependencies=[Depends(require_admin_key)])
async def save_service_settings(service_id: str, req: ServiceUpdate):
    service_id = _service_or_404(service_id)
    try:
        llm_settings.save_service_key(service_id, api_key=req.api_key, clear_api_key=req.clear_api_key)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"status": "saved", "service": _view()["services"][service_id]}


@router.post("/services/{service_id}/test", dependencies=[Depends(require_admin_key)])
async def test_service(service_id: str):
    """Run one real PageSpeed analysis of a tiny page (takes 5-30 s, uses 1 query of the quota)."""
    service_id = _service_or_404(service_id)
    from app.modules.competitor.lighthouse_client import fetch_pagespeed_score

    if not llm_settings.get_service_key(service_id)[0]:
        return {"ok": False, "error": "Nessuna chiave salvata: inseriscila e premi Salva."}
    started = time.monotonic()
    result = await asyncio.to_thread(fetch_pagespeed_score, "https://example.com")
    if "error" in result:
        return {"ok": False, "error": result["error"]}
    return {
        "ok": True,
        "latency_ms": int((time.monotonic() - started) * 1000),
        "reply": f"Punteggio performance di example.com: {result.get('performance_score')}",
    }
