"""SEO knowledge-base snippets (RAG) used to ground the AI fixes and the audit report."""

import logging

logger = logging.getLogger(__name__)


def retrieve_seo_knowledge(query: str, n_results: int = 3) -> str:
    """Relevant best practices from the indexed knowledge base, or "" when it is not available."""
    try:
        from app.core.knowledge_indexer import query_knowledge
        results = query_knowledge(query, n_results=n_results) or []
    except Exception as e:
        logger.debug("RAG retrieval skipped: %s", e)
        return ""
    parts = [f"[{r['title']}] {r['content']}" for r in results if r.get("distance", 1.0) < 1.5]
    return "\n\n---\n\n".join(parts)
