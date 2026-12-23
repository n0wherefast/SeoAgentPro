"""Google PageSpeed Insights client (performance score + Core Web Vitals)."""

import logging
import os

import requests

logger = logging.getLogger(__name__)

PAGESPEED_URL = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"


def _api_key() -> str:
    # PAGESPEED_API_KEY is the documented name; GOOGLE_PSI_KEY kept for older .env files
    return (os.getenv("PAGESPEED_API_KEY") or os.getenv("GOOGLE_PSI_KEY") or "").strip()


def fetch_pagespeed_score(url: str, strategy: str = "mobile") -> dict:
    """
    Call PageSpeed Insights. Works without an API key too, but Google then applies
    a very low shared quota, so set PAGESPEED_API_KEY for regular use.
    """
    params = {"url": url, "strategy": strategy, "category": "performance"}
    key = _api_key()
    if key:
        params["key"] = key

    try:
        r = requests.get(PAGESPEED_URL, params=params, timeout=60)
    except Exception as e:
        return {"error": f"pagespeed request exception: {e}"}

    if r.status_code != 200:
        return {"error": f"pagespeed request failed ({r.status_code})"}

    report = r.json()
    try:
        perf_score = int(round(report["lighthouseResult"]["categories"]["performance"]["score"] * 100))
    except Exception:
        perf_score = None
    return {"performance_score": perf_score, "lighthouse_report": report}


def run_performance_engine(url: str, strategy: str = "mobile") -> dict:
    """
    Returns {"performance_score": 0-100 | None, "metrics": {...}} and never raises.
    The full Lighthouse report (several MB) is not returned, to keep SSE payloads small.
    """
    data = fetch_pagespeed_score(url, strategy=strategy)
    if "error" in data:
        logger.warning("Performance API error: %s", data["error"])
        return {"performance_score": None, "metrics": {}, "note": "API PageSpeed non disponibile", "error": data["error"]}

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
