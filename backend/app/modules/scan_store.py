"""
Scan Results Store
Persists scan results into ChromaDB for RAG retrieval and chat context.
Each scan is stored as multiple documents (one per section) for granular retrieval.
"""

import logging
import hashlib
from datetime import datetime, timezone
from typing import Dict, Any, Optional
from urllib.parse import urlparse

from app.core.vector_store import get_collection, get_embeddings

logger = logging.getLogger(__name__)

COLLECTION_NAME = "scan_results"


def _scan_doc_id(scan_id: str, section: str) -> str:
    """Document ID unique per scan + section, so previous scans are kept as history."""
    return f"{scan_id}_{section}"


def _is_ai_text(value) -> bool:
    """True for real AI output (not empty, not one of the modules' 'X failed: ...' messages)."""
    return isinstance(value, str) and len(value) > 50 and " failed:" not in value[:80]


def store_scan_result(
    url: str,
    scraped: Dict[str, Any],
    errors: list,
    seo_score: Dict[str, Any],
    technical: Dict[str, Any],
    performance: Optional[Dict[str, Any]] = None,
    authority: Optional[Dict[str, Any]] = None,
    ai_autofix: Optional[str] = None,
    ai_schema: Optional[str] = None,
    ai_roadmap: Optional[str] = None,
) -> str:
    """
    Store a complete scan result in ChromaDB for future RAG retrieval.
    
    Splits the scan into logical sections for granular retrieval.
    Returns a scan_id for referencing this scan.
    """
    collection = get_collection(COLLECTION_NAME)
    embeddings = get_embeddings()
    
    domain = urlparse(url).netloc
    scan_date = datetime.now(timezone.utc).isoformat()
    scan_id = hashlib.md5(f"{url}::{scan_date}".encode()).hexdigest()[:16]
    tech_stack = scraped.get("tech_stack", "Unknown")
    score_value = int(seo_score.get("score", 0) or 0) if isinstance(seo_score, dict) else 0
    
    base_metadata = {
        "scan_id": scan_id,
        "url": url,
        "domain": domain,
        "scan_date": scan_date,
        "tech_stack": str(tech_stack),
        "seo_score": score_value,
        "source": "scan_result",
    }
    
    documents = []
    ids = []
    metadatas = []
    
    # 1) Page overview
    title = scraped.get("title", "N/A")
    meta_desc = scraped.get("meta_description", "N/A")
    h1_list = (scraped.get("headings") or {}).get("h1", [])
    overview_text = (
        f"Scan SEO di {url}\n"
        f"Title: {title}\n"
        f"Meta Description: {meta_desc}\n"
        f"H1: {', '.join(h1_list) if h1_list else 'Nessuno'}\n"
        f"Stack Tecnologico: {tech_stack}\n"
        f"SEO Score: {score_value}/100\n"
        f"Data scan: {scan_date}"
    )
    documents.append(overview_text)
    ids.append(_scan_doc_id(scan_id, "overview"))
    metadatas.append({**base_metadata, "section": "overview"})
    
    # 2) Errors summary
    if errors:
        error_lines = [
            f"- [{e.get('severity', '')}/{e.get('category', '')}] {e.get('description', '')}"
            if isinstance(e, dict) else f"- {str(e)[:200]}"
            for e in errors[:30]
        ]
        errors_text = f"Problemi SEO rilevati su {url}:\n" + "\n".join(error_lines)
        documents.append(errors_text)
        ids.append(_scan_doc_id(scan_id, "errors"))
        metadatas.append({**base_metadata, "section": "errors"})
    
    # 3) Technical details
    if technical:
        flags = technical.get("technical_flags", technical)
        tech_text = (
            f"Analisi tecnica di {url}:\n"
            f"Robots.txt: {'trovato' if flags.get('robots_txt_found') else 'non trovato'}\n"
            f"Sitemap: {'trovata' if flags.get('sitemap_found') else 'non trovata'}\n"
            f"HTTPS: {'sì' if flags.get('https') else 'no'}\n"
            f"Canonical: {flags.get('canonical') or scraped.get('canonical') or 'N/A'}\n"
            f"Errori tecnici: {len(technical.get('technical_errors', []))}"
        )
        documents.append(tech_text)
        ids.append(_scan_doc_id(scan_id, "technical"))
        metadatas.append({**base_metadata, "section": "technical"})
    
    # 4) Performance
    if performance and isinstance(performance, dict):
        perf_score = performance.get("performance_score", "N/A")
        metrics = performance.get("metrics") or {}

        def _m(key):
            value = metrics.get(key) or {}
            return value.get("display") or "N/A" if isinstance(value, dict) else value

        perf_text = (
            f"Performance di {url}:\n"
            f"Score: {perf_score}\n"
            f"LCP: {_m('largest_contentful_paint')}\n"
            f"CLS: {_m('cumulative_layout_shift')}\n"
            f"FCP: {_m('first_contentful_paint')}\n"
            f"TTFB: {_m('time_to_first_byte')}"
        )
        documents.append(perf_text)
        ids.append(_scan_doc_id(scan_id, "performance"))
        metadatas.append({**base_metadata, "section": "performance"})
    
    # 5) Authority
    if authority and isinstance(authority, dict):
        auth_text = (
            f"Autorità di {url}:\n"
            f"Score autorità stimato (dai link della pagina): {authority.get('your_authority', 'N/A')}"
        )
        documents.append(auth_text)
        ids.append(_scan_doc_id(scan_id, "authority"))
        metadatas.append({**base_metadata, "section": "authority"})
    
    # 6) AI Autofix (if generated)
    if _is_ai_text(ai_autofix):
        # Truncate to avoid huge embeddings
        autofix_text = f"Fix AI suggeriti per {url}:\n{ai_autofix[:3000]}"
        documents.append(autofix_text)
        ids.append(_scan_doc_id(scan_id, "ai_autofix"))
        metadatas.append({**base_metadata, "section": "ai_autofix"})
    
    # 7) AI Schema
    if _is_ai_text(ai_schema):
        documents.append(f"Schema markup suggerito per {url}:\n{ai_schema[:3000]}")
        ids.append(_scan_doc_id(scan_id, "ai_schema"))
        metadatas.append({**base_metadata, "section": "ai_schema"})

    # 8) AI Roadmap
    if _is_ai_text(ai_roadmap):
        roadmap_text = f"Roadmap SEO per {url}:\n{ai_roadmap[:3000]}"
        documents.append(roadmap_text)
        ids.append(_scan_doc_id(scan_id, "ai_roadmap"))
        metadatas.append({**base_metadata, "section": "ai_roadmap"})
    
    # Embed and upsert — errors propagate so callers don't report a scan_id that was never stored
    vectors = embeddings.embed_documents(documents)
    collection.upsert(
        ids=ids,
        documents=documents,
        metadatas=metadatas,
        embeddings=vectors,
    )
    logger.info("Stored scan result for %s: %d docs, scan_id=%s", url, len(documents), scan_id)
    return scan_id


def query_scan_history(
    query: str,
    n_results: int = 5,
    domain: Optional[str] = None,
    scan_id: Optional[str] = None,
    query_vector: Optional[list[float]] = None,
) -> list[dict]:
    """
    Query scan history for relevant documents.
    
    Args:
        query: The search query.
        n_results: Number of results.
        domain: Optional domain filter.
        scan_id: Optional scan_id filter to scope to one scan.
        query_vector: Pre-computed embedding of `query` (avoids a second embedding call).
        
    Returns:
        List of dicts with 'content', 'section', 'url', 'scan_date', 'distance'.
    """
    collection = get_collection(COLLECTION_NAME)
    
    if collection.count() == 0:
        return []
    
    if query_vector is None:
        query_vector = get_embeddings().embed_query(query)
    
    where_filter = None
    if scan_id and domain:
        where_filter = {"$and": [{"scan_id": scan_id}, {"domain": domain}]}
    elif scan_id:
        where_filter = {"scan_id": scan_id}
    elif domain:
        where_filter = {"domain": domain}
    
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=min(n_results, collection.count()),
        where=where_filter,
        include=["documents", "metadatas", "distances"],
    )
    
    output = []
    if results and results["documents"] and results["documents"][0]:
        for i, doc in enumerate(results["documents"][0]):
            meta = results["metadatas"][0][i] if results["metadatas"] else {}
            dist = results["distances"][0][i] if results["distances"] else 1.0
            output.append({
                "content": doc,
                "section": meta.get("section", ""),
                "url": meta.get("url", ""),
                "domain": meta.get("domain", ""),
                "scan_id": meta.get("scan_id", ""),
                "scan_date": meta.get("scan_date", ""),
                "seo_score": meta.get("seo_score", 0),
                "distance": dist,
            })
    
    return output
