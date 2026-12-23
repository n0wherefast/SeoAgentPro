# app/modules/competitor/ranking.py
from typing import Dict

def _authority_signals(scan: Dict) -> int | None:
    """
    On-page trust/authority SIGNALS (0-100). Real domain authority needs backlink data,
    which this app does not have: this measures what the page itself shows (HTTPS,
    structured data, social metadata, canonical, language, favicon, link structure).
    """
    if not scan.get("url") and not scan.get("title"):
        return None
    social = scan.get("social_tags") or {}
    og_count = sum(1 for k in ("og:title", "og:description", "og:image") if social.get(k))
    links = scan.get("links") or []
    internal = scan.get("links_internal", sum(1 for link in links if not link.get("is_external")))
    external = scan.get("links_external", sum(1 for link in links if link.get("is_external")))

    score = 0
    score += 20 if scan.get("has_https", scan.get("https", str(scan.get("url", "")).startswith("https"))) else 0
    score += 20 if scan.get("structured_data_present") else 0
    score += 5 * og_count                       # up to 15
    score += 5 if scan.get("twitter_card") else 0
    score += 10 if scan.get("canonical") else 0
    score += 5 if scan.get("html_lang") else 0
    score += 5 if scan.get("favicon") else 0
    score += min(10, int(internal or 0) // 3)    # internal linking structure
    score += min(10, int(external or 0) * 2)    # cites external sources
    return min(100, score)


def _content_score(scan: Dict) -> int | None:
    paragraphs = scan.get("paragraphs") or []
    words = scan.get("word_count") or sum(len(p.split()) for p in paragraphs)
    if not words:
        return None
    headings = scan.get("headings") or {}
    score = min(70, int(words / 15))             # ~1000 words → 66
    score += 15 if len(headings.get("h1") or []) == 1 else 0
    score += 15 if headings.get("h2") else 0
    return min(100, score)


def _technical_score(scan: Dict) -> int | None:
    flags = [scan.get(k) for k in ("canonical", "robots_txt_found", "sitemap_found", "https")]
    known = [f for f in flags if f is not None]
    if not known:
        return None
    return int(100 * sum(1 for f in flags if f) / len(flags))


def _keyword_coverage(scan: Dict, top_k: int = 10) -> int | None:
    """
    Share of the page's own top content terms that also appear in its prominent
    places (title, meta description, H1, H2): does the page signal what it is about?
    """
    from app.modules.competitor.keyword_extractor import extract_keywords_advanced

    text = " ".join(scan.get("paragraphs") or [])
    terms = [k["kw"] for k in extract_keywords_advanced(text, top_k=top_k)]
    if not terms:
        return None
    headings = scan.get("headings") or {}
    prominent = " ".join(
        [scan.get("title") or "", scan.get("meta_description") or ""]
        + list(headings.get("h1") or [])
        + list(headings.get("h2") or [])
    ).lower()
    hits = sum(1 for t in terms if t in prominent)
    return int(100 * hits / len(terms))


def compute_simple_scores(scan: Dict) -> Dict:
    """
    Synthetic 0-100 metrics from a scan (None when the data needed is missing):
      authority        on-page trust signals (no backlink data)
      content          amount of text + heading structure
      performance      PageSpeed score when available
      technical        canonical / robots.txt / sitemap / HTTPS
      keyword_coverage top content terms present in title, description, H1, H2
    """
    perf = scan.get("performance_score")
    return {
        "authority": _authority_signals(scan),
        "content": _content_score(scan),
        "performance": int(min(100, perf)) if isinstance(perf, (int, float)) else None,
        "technical": _technical_score(scan),
        "keyword_coverage": _keyword_coverage(scan),
    }


def rank_competitor(yours: Dict, comp: Dict) -> Dict:
    """
    Confronta due chip di metriche e produce:
      - winner: 'you' / 'competitor' / 'tie'
      - scores: both metrics
      - delta per dimension
    """
    my_scores = compute_simple_scores(yours)
    comp_scores = compute_simple_scores(comp)

    # overall: media pesata (weights can be tuned)
    weights = {
        "authority": 0.30,
        "content": 0.25,
        "performance": 0.20,
        "technical": 0.15,
        "keyword_coverage": 0.10
    }
    def weighted(scores):
        total = 0
        weight_sum = 0
        for k in weights:
            value = scores.get(k)
            if value is not None:
                total += value * weights[k]
                weight_sum += weights[k]
        # Normalizza in base ai pesi che hanno valori non-None
        return total / weight_sum if weight_sum > 0 else 0

    my_overall = weighted(my_scores)
    comp_overall = weighted(comp_scores)

    if my_overall > comp_overall + 2:
        winner = "you"
    elif comp_overall > my_overall + 2:
        winner = "competitor"
    else:
        winner = "tie"

    # delta: gestisce None values
    delta = {}
    for k in my_scores.keys():
        my_val = my_scores.get(k)
        comp_val = comp_scores.get(k)
        if my_val is not None and comp_val is not None:
            delta[k] = comp_val - my_val
        elif comp_val is not None:
            delta[k] = comp_val
        elif my_val is not None:
            delta[k] = -my_val
        else:
            delta[k] = None

    return {
        "winner": winner,
        "my_overall": round(my_overall, 2) if my_overall else 0,
        "comp_overall": round(comp_overall, 2) if comp_overall else 0,
        "my_scores": my_scores,
        "comp_scores": comp_scores,
        "delta": delta
    }
