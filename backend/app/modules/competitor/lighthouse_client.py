"""Google PageSpeed Insights client (performance score + Core Web Vitals)."""

import logging
import os

import requests

from app.core import llm_settings

logger = logging.getLogger(__name__)

PAGESPEED_URL = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
TIMEOUT = 90  # Lighthouse runs a real page load on Google's side: heavy pages take a while

SETTINGS_HINT = "Aggiungi una chiave gratuita in Impostazioni → Servizi → PageSpeed."


def _api_key() -> str:
    """Key saved in the Settings page, else PAGESPEED_API_KEY / GOOGLE_PSI_KEY from the environment."""
    try:
        return llm_settings.get_service_key("pagespeed")[0]
    except Exception:  # settings file unreadable: fall back to the environment
        return (os.getenv("PAGESPEED_API_KEY") or os.getenv("GOOGLE_PSI_KEY") or "").strip()


def _google_message(response) -> str:
    try:
        return str(response.json().get("error", {}).get("message", ""))[:300]
    except Exception:
        return ""


def _explain(status: int, google_message: str, has_key: bool) -> tuple:
    """Map a PageSpeed failure to (reason code, message for the user)."""
    msg = google_message.lower()
    if status == 429 or "quota" in msg:
        if has_key:
            return "quota", "Quota giornaliera della chiave PageSpeed esaurita. Riprova domani o aumenta la quota su Google Cloud."
        return "no_key", "Quota PageSpeed anonima esaurita: Google la condivide tra tutti gli utenti senza chiave. " + SETTINGS_HINT
    if status in (400, 403) and ("api key" in msg or "api_key" in msg or "permission" in msg or "has not been used" in msg):
        if "has not been used" in msg or "disabled" in msg:
            return "api_disabled", "La PageSpeed Insights API non è abilitata nel progetto Google Cloud della chiave."
        return "invalid_key", "Chiave PageSpeed rifiutata da Google: controllala in Impostazioni."
    if "failed_document_request" in msg or "errored_document_request" in msg or "dns" in msg:
        return "unreachable", "Google non è riuscito a caricare la pagina (sito non raggiungibile da internet o bloccato)."
    if status >= 500:
        return "lighthouse_error", "Lighthouse non è riuscito ad analizzare la pagina (errore lato Google). Riprova più tardi."
    return "error", f"PageSpeed ha risposto HTTP {status}."


def fetch_pagespeed_score(url: str, strategy: str = "mobile") -> dict:
    """
    Call PageSpeed Insights. Returns {"performance_score", "lighthouse_report"} or
    {"error": <message for the user>, "reason": <code>}. The key travels in the
    X-goog-api-key header, so it never appears in a URL, a log line or an exception.
    """
    params = {"url": url, "strategy": strategy, "category": "performance"}
    key = _api_key()
    headers = {"X-goog-api-key": key} if key else {}

    try:
        r = requests.get(PAGESPEED_URL, params=params, headers=headers, timeout=TIMEOUT)
    except requests.Timeout:
        return {"error": f"PageSpeed non ha risposto entro {TIMEOUT} secondi.", "reason": "timeout"}
    except requests.RequestException as e:
        logger.warning("PageSpeed request failed: %s", type(e).__name__)
        return {"error": "Impossibile contattare PageSpeed Insights (connessione assente?).", "reason": "network"}

    if r.status_code != 200:
        reason, message = _explain(r.status_code, _google_message(r), bool(key))
        return {"error": message, "reason": reason}

    try:
        report = r.json()
        perf_score = int(round(report["lighthouseResult"]["categories"]["performance"]["score"] * 100))
    except Exception:
        return {"error": "Risposta PageSpeed senza punteggio performance.", "reason": "error"}
    return {"performance_score": perf_score, "lighthouse_report": report}


def run_performance_engine(url: str, strategy: str = "mobile") -> dict:
    """
    Returns {"performance_score": 0-100 | None, "metrics": {...}} and never raises.
    On failure also {"error": <message>, "reason": <code>, "has_key": bool} so the UI can explain why.
    The full Lighthouse report (several MB) is not returned, to keep SSE payloads small.
    """
    data = fetch_pagespeed_score(url, strategy=strategy)
    if "error" in data:
        logger.warning("PageSpeed unavailable (%s): %s", data.get("reason"), data["error"])
        return {
            "performance_score": None,
            "metrics": {},
            "error": data["error"],
            "reason": data.get("reason", "error"),
            "has_key": bool(_api_key()),
        }

    audits = data["lighthouse_report"].get("lighthouseResult", {}).get("audits", {})

    def _metric(audit_id: str):
        audit = audits.get(audit_id)
        if not audit:
            return None
        return {"numeric": audit.get("numericValue"), "display": audit.get("displayValue")}

    metrics = {
        "first_contentful_paint": _metric("first-contentful-paint"),
        "speed_index": _metric("speed-index"),
        "largest_contentful_paint": _metric("largest-contentful-paint"),
        "cumulative_layout_shift": _metric("cumulative-layout-shift"),
        "total_blocking_time": _metric("total-blocking-time"),
        "time_to_first_byte": _metric("server-response-time"),
    }
    return {"performance_score": data["performance_score"], "metrics": metrics}
