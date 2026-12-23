import asyncio
import logging
import re
from urllib.parse import urlparse

from fastapi import APIRouter, HTTPException

from app.modules.scraper import smart_scrape_url
from app.modules.seo_detection_unified import detect_seo_issues_unified
from app.modules.seo_technical import run_technical_checks, analyze_sitemap
from app.modules.competitor.lighthouse_client import run_performance_engine
from app.modules.authority_engine import run_authority_engine
from app.modules.seo_rules import compute_seo_score
from app.modules.competitor.ranking import rank_competitor
from app.modules.competitor.radar import radar_payload
from app.utils.validators import validate_url
from app.utils.sse import sse, sse_response

logger = logging.getLogger(__name__)

router = APIRouter()

MAX_KEYWORDS = 20
AI_STEP_TIMEOUT = 150  # seconds per AI module


# =========================
# 🔹 KEYWORD ANALYSIS HELPER
# =========================
def analyze_keyword_presence(scraped: dict, keywords: list) -> dict:
    """
    Analizza la presenza delle keyword target nel contenuto della pagina.
    Restituisce un report dettagliato su dove ogni keyword appare.
    """
    if not keywords or not scraped:
        return {"keywords": [], "summary": "No keywords to analyze"}

    headings = scraped.get("headings") or {}
    title = (scraped.get("title") or "").lower()
    meta_desc = (scraped.get("meta_description") or "").lower()
    h1_list = [h.lower() for h in (headings.get("h1") or [])]
    h2_list = [h.lower() for h in (headings.get("h2") or [])]
    paragraphs = " ".join(scraped.get("paragraphs") or []).lower()
    alt_texts = " ".join((img.get("alt") or "") for img in (scraped.get("images") or [])).lower()
    url = (scraped.get("url") or "").lower()

    results = []
    total_found = 0

    for kw in keywords:
        kw_lower = kw.lower().strip()
        if not kw_lower:
            continue

        presence = {
            "keyword": kw,
            "in_title": kw_lower in title,
            "in_meta_description": kw_lower in meta_desc,
            "in_h1": any(kw_lower in h for h in h1_list),
            "in_h2": any(kw_lower in h for h in h2_list),
            "in_content": kw_lower in paragraphs,
            "in_url": kw_lower.replace(" ", "-") in url or kw_lower in url,
            "in_alt_text": kw_lower in alt_texts,
            "content_count": len(re.findall(re.escape(kw_lower), paragraphs)),
        }

        score = 0
        if presence["in_title"]: score += 25
        if presence["in_meta_description"]: score += 20
        if presence["in_h1"]: score += 20
        if presence["in_h2"]: score += 10
        if presence["in_content"]: score += 15
        if presence["in_url"]: score += 5
        if presence["in_alt_text"]: score += 5

        presence["optimization_score"] = min(score, 100)
        presence["status"] = "optimized" if score >= 60 else "needs_work" if score >= 30 else "missing"
        if score > 0:
            total_found += 1
        results.append(presence)

    return {
        "keywords": results,
        "total_keywords": len(keywords),
        "keywords_found": total_found,
        "coverage_percent": round(total_found / len(keywords) * 100) if keywords else 0,
        "summary": f"{total_found}/{len(keywords)} keywords trovate nel contenuto",
    }


def _enrich_for_ranking(scraped: dict, technical: dict, perf_score, url: str) -> dict:
    flags = technical.get("technical_flags", {})
    return {
        **scraped,
        "performance_score": perf_score,
        "canonical": scraped.get("canonical"),
        "robots_txt_found": flags.get("robots_txt_found"),
        "sitemap_found": flags.get("sitemap_found"),
        "https": flags.get("https", url.startswith("https")),
    }


async def _keyword_comparison(scraped: dict, competitor_scraped: dict) -> dict:
    from app.core.async_helpers import parallel_keyword_analysis
    from app.modules.competitor.keyword_clustering import cluster_keywords

    my_text = " ".join(scraped.get("paragraphs") or [])
    comp_text = " ".join(competitor_scraped.get("paragraphs") or [])
    my_keywords, comp_keywords = await parallel_keyword_analysis(my_text, comp_text, top_k=50)

    my_kw_set = {kw["kw"] for kw in my_keywords if isinstance(kw, dict)}
    comp_kw_set = {kw["kw"] for kw in comp_keywords if isinstance(kw, dict)}
    overlap = sorted(my_kw_set & comp_kw_set)
    gap = sorted(comp_kw_set - my_kw_set)
    clusters = await asyncio.to_thread(cluster_keywords, sorted(my_kw_set | comp_kw_set), 6)

    return {
        "your_keywords": my_keywords[:20],
        "competitor_keywords": comp_keywords[:20],
        "keyword_overlap": overlap[:20],
        "keyword_gap": gap[:20],
        "clusters": clusters,
    }


# =========================
# 🔹 STREAMING SSE VERSION
# =========================
@router.get("/scan-full/stream")
async def scan_full_stream(
    url: str,
    competitor_url: str | None = None,
    keywords: str | None = None,
):
    target_keywords = [k.strip()[:100] for k in (keywords or "").split(",") if k.strip()][:MAX_KEYWORDS]

    try:
        url = await asyncio.to_thread(validate_url, url)
        if competitor_url:
            competitor_url = await asyncio.to_thread(validate_url, competitor_url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    async def event_generator():
        try:
            logger.info("SCAN-FULL START: url=%s competitor=%s keywords=%s", url, competitor_url, target_keywords)

            # 1) SCRAPE
            scraped = await asyncio.to_thread(smart_scrape_url, url)
            if scraped.get("error"):
                yield sse("scan_error", {"message": scraped["error"]})
                return
            scraped.pop("html_content", None)
            yield sse("scrape", scraped)

            # 2) ON-PAGE + TECHNICAL
            onpage_errors = await asyncio.to_thread(detect_seo_issues_unified, scraped)
            yield sse("onpage_errors", onpage_errors)

            technical = await asyncio.to_thread(run_technical_checks, scraped, url)
            yield sse("technical", technical)

            if target_keywords:
                yield sse("target_keyword_analysis", analyze_keyword_presence(scraped, target_keywords))

            # 3) SITEMAP
            sitemap_url = technical["technical_flags"].get("sitemap_url")
            if sitemap_url:
                sitemap_data = await asyncio.to_thread(analyze_sitemap, sitemap_url)
            else:
                sitemap_data = {
                    "sitemap_url": None,
                    "is_index": False,
                    "total_urls": 0,
                    "urls": [],
                    "invalid": [],
                    "errors": ["Nessuna sitemap trovata per questo sito."],
                }
            yield sse("sitemap_analysis", sitemap_data)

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

            # 7) AI MODULES (each returns Markdown, or an error message on failure)
            from app.modules.ai_fix_agents import generate_autofix_report
            from app.modules.ai_schema_agent import generate_schema
            from app.modules.ai_content_expander import expand_content
            from app.modules.ai_roadmap_agent import generate_roadmap

            # The four generators are independent LLM calls: run them concurrently and
            # stream each result as soon as it is ready (sequentially they took minutes
            # during which the UI looked stuck right after the SEO score).
            ai_jobs = {
                "ai_autofix": (generate_autofix_report, (all_errors, scraped)),
                "ai_schema": (generate_schema, (scraped,)),
                "ai_expanded_content": (expand_content, (scraped, target_keywords)),
                "ai_roadmap": (generate_roadmap, (all_errors, scraped)),
            }

            async def _run_ai(name, fn, args):
                try:
                    return name, await asyncio.wait_for(asyncio.to_thread(fn, *args), AI_STEP_TIMEOUT)
                except asyncio.TimeoutError:
                    return name, f"⚠️ Generazione AI scaduta dopo {AI_STEP_TIMEOUT}s: riprova o scegli un modello più veloce."
                except Exception as e:  # one failing module must not stop the scan
                    logger.error("%s failed: %s", name, e)
                    from app.core.llm_settings import sanitize_message
                    return name, f"⚠️ Generazione AI non riuscita: {sanitize_message(e)[:200]}"

            ai_results: dict = {}
            for finished in asyncio.as_completed([_run_ai(n, fn, args) for n, (fn, args) in ai_jobs.items()]):
                name, value = await finished
                ai_results[name] = value
                yield sse(name, value)
            ai_autofix = ai_results["ai_autofix"]
            ai_schema = ai_results["ai_schema"]
            ai_roadmap = ai_results["ai_roadmap"]

            # 8) COMPETITOR ANALYSIS (optional)
            if competitor_url:
                competitor_scraped = await asyncio.to_thread(smart_scrape_url, competitor_url)
                if competitor_scraped.get("error"):
                    yield sse("competitor_error", {"message": competitor_scraped["error"]})
                else:
                    competitor_scraped.pop("html_content", None)
                    comp_technical = await asyncio.to_thread(run_technical_checks, competitor_scraped, competitor_url)
                    comp_performance = await asyncio.to_thread(run_performance_engine, competitor_url)

                    enriched_mine = _enrich_for_ranking(scraped, technical, perf_score, url)
                    enriched_comp = _enrich_for_ranking(
                        competitor_scraped, comp_technical, comp_performance.get("performance_score"), competitor_url
                    )

                    ranking = rank_competitor(enriched_mine, enriched_comp)
                    yield sse("ranking", ranking)
                    radar = radar_payload(ranking["my_scores"], ranking["comp_scores"])
                    yield sse("radar", radar)

                    try:
                        keyword_analysis = await _keyword_comparison(scraped, competitor_scraped)
                    except Exception as e:
                        logger.error("keyword_analysis failed: %s", e)
                        keyword_analysis = {"error": str(e)[:200], "keyword_gap": [], "keyword_overlap": [], "clusters": {}}
                    yield sse("keyword_analysis", keyword_analysis)

                    from app.modules.ai_strategy_agent import generate_strategy
                    ai_strategy = await asyncio.to_thread(
                        generate_strategy,
                        {
                            "ranking": ranking,
                            "radar": radar,
                            "keyword_gap": keyword_analysis.get("keyword_gap", []),
                            "keyword_overlap": keyword_analysis.get("keyword_overlap", []),
                            "clusters": keyword_analysis.get("clusters", {}),
                        },
                    )
                    yield sse("ai_strategy", ai_strategy)

            # 9) STORE IN RAG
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
                    ai_autofix=ai_autofix,
                    ai_schema=ai_schema,
                    ai_roadmap=ai_roadmap,
                )
            except Exception as e:
                logger.error("Failed to store scan in RAG: %s", e)

            # 10) DONE
            done_payload = {
                "status": "completed",
                "domain": urlparse(url).netloc,
                "url": url,
                "seo_score": seo_score["score"],
            }
            if scan_id:
                done_payload["scan_id"] = scan_id
            yield sse("done", done_payload)
            logger.info("SCAN-FULL COMPLETED")

        except Exception as e:
            logger.error("ERROR in scan_full_stream: %s", e, exc_info=True)
            yield sse("scan_error", {"message": str(e)})

    return sse_response(event_generator())
