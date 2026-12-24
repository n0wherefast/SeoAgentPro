import asyncio
import logging
from urllib.parse import urlparse

from fastapi import APIRouter, HTTPException

from app.modules.scraper import smart_scrape_url
from app.modules.seo_rules import compute_seo_score
from app.modules.seo_audit import analyze_page
from app.modules.competitor.lighthouse_client import run_performance_engine
from app.modules.authority_engine import run_authority_engine
from app.utils.validators import validate_url
from app.utils.sse import sse, sse_response

logger = logging.getLogger(__name__)

router = APIRouter()


# =========================
# 🔹 QUICK SCAN (SSE STREAMING)
# =========================
@router.get("/quick-scan")
async def quick_scan(url: str):
    """Quick scan: scrape + on-page + technical + performance + authority + score (no AI, no competitor)."""
    try:
        url = await asyncio.to_thread(validate_url, url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    async def event_generator():
        try:
            logger.info("QUICK-SCAN START: url=%s", url)

            # 1) SCRAPE
            scraped = await asyncio.to_thread(smart_scrape_url, url)
            if scraped.get("error"):
                yield sse("scan_error", {"message": scraped["error"]})
                return
            html = scraped.pop("html_content", "")  # too large for the frontend
            yield sse("scrape", scraped)

            # 2-3) ON-PAGE + SECURITY + TECHNICAL (same pipeline as every other scan)
            onpage_errors, technical = await asyncio.to_thread(analyze_page, scraped, html, url)
            yield sse("onpage_errors", onpage_errors)
            yield sse("technical", technical)

            # 4) PERFORMANCE
            performance = await asyncio.to_thread(run_performance_engine, url)
            perf_score = performance.get("performance_score")
            yield sse("performance", performance)

            # 5) AUTHORITY
            authority = await asyncio.to_thread(run_authority_engine, scraped, None)
            yield sse("authority", authority)

            # 6) SEO SCORE
            all_errors = technical["technical_errors"] + onpage_errors
            seo_score = compute_seo_score(all_errors, performance_score=perf_score)
            yield sse("seo_score", seo_score)

            # 7) STORE IN RAG (so the AI chat can reference this scan)
            scan_id = None
            try:
                from app.modules.scan_store import store_scan_result
                scan_id = await asyncio.to_thread(
                    store_scan_result,
                    url=url,
                    scraped=scraped,
                    errors=all_errors,
                    seo_score=seo_score,
                    technical=technical,
                    performance=performance,
                    authority=authority,
                )
            except Exception as e:
                logger.warning("Quick scan not stored in RAG: %s", e)

            done_payload = {
                "status": "completed",
                "domain": urlparse(url).netloc,
                "url": url,
                "seo_score": seo_score["score"],
            }
            if scan_id:
                done_payload["scan_id"] = scan_id
            yield sse("done", done_payload)
            logger.info("QUICK-SCAN COMPLETED")

        except Exception as e:
            logger.error("ERROR in quick_scan: %s", e, exc_info=True)
            yield sse("scan_error", {"message": str(e)})

    return sse_response(event_generator())
