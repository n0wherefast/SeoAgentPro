"""
On-page SEO issue detection.

Works only on the data extracted from the page HTML (output of
graph_tools.extract_seo_elements_pure). Checks that need extra network requests
(robots.txt, sitemap, HTTPS, HTTP status, compression, security headers) live in
seo_technical.run_technical_checks, so no rule is counted twice.

Each issue is a dict with:
  id, category, severity, penalty, difficulty, description, suggested_fix, [snippet_code]
"""

import re
from typing import Dict, List

# Thresholds shared by every scan. The dashboard mirrors them in
# frontend/seo-dashboard/lib/seoRules.ts: change both together.
TITLE_MIN, TITLE_MAX = 30, 60
DESCRIPTION_MIN, DESCRIPTION_MAX = 120, 160
MIN_WORDS, MAX_WORDS = 300, 3000
MIN_INTERNAL_LINKS = 3
HEAVY_PAGE_KB = 2000


def page_word_count(scraped: Dict) -> int:
    """Words of visible text, as counted by the scraper (fallback: paragraphs only)."""
    count = scraped.get("word_count")
    if isinstance(count, (int, float)) and count >= 0:
        return int(count)
    paragraphs = scraped.get("paragraphs") or []
    return len(" ".join(p for p in paragraphs if isinstance(p, str)).split())


def _issue(id_, category, severity, penalty, difficulty, description, suggested_fix, snippet_code=None):
    issue = {
        "id": id_,
        "category": category,
        "severity": severity,
        "penalty": penalty,
        "difficulty": difficulty,
        "description": description,
        "suggested_fix": suggested_fix,
    }
    if snippet_code:
        issue["snippet_code"] = snippet_code
    return issue


def detect_seo_issues_unified(scraped: Dict) -> List[Dict]:
    """Run all on-page rules on a scraped page. Returns a list of issues."""
    if not scraped or scraped.get("error"):
        return []

    errors: List[Dict] = []

    title = (scraped.get("title") or "").strip()
    meta_description = (scraped.get("meta_description") or "").strip()
    headings = scraped.get("headings") or {}
    if not isinstance(headings, dict):
        headings = {}
    h1s = headings.get("h1") or []
    h2s = headings.get("h2") or []
    images = scraped.get("images") or []
    paragraphs = scraped.get("paragraphs") or []
    links = scraped.get("links") or []
    canonical = scraped.get("canonical")
    canonical_count = scraped.get("canonical_count", 1 if canonical else 0)
    meta_robots = (scraped.get("robots") or "").lower()
    social_tags = scraped.get("social_tags") or {}
    twitter_card = scraped.get("twitter_card") or {}
    full_text = " ".join(paragraphs) if isinstance(paragraphs, list) else ""

    # 1. TITLE
    if not title:
        errors.append(_issue(
            "missing_title", "technical", "error", 15, "easy",
            "Meta title assente.",
            f"Aggiungi un tag <title> con la keyword principale ({TITLE_MIN}-{TITLE_MAX} caratteri).",
            "<title>Titolo Ottimizzato - keyword principale</title>",
        ))
    elif len(title) < TITLE_MIN:
        errors.append(_issue(
            "short_title", "onpage", "warning", 8, "easy",
            f"Title troppo breve ({len(title)} caratteri). Non sfrutti lo spazio in SERP.",
            f"Espandi il title a {TITLE_MIN}-{TITLE_MAX} caratteri.",
        ))
    elif len(title) > TITLE_MAX:
        errors.append(_issue(
            "long_title", "onpage", "warning", 6, "easy",
            f"Title lungo ({len(title)} caratteri). Verrà troncato nelle SERP.",
            f"Riduci il title a {TITLE_MIN}-{TITLE_MAX} caratteri.",
            f"<title>{title[:TITLE_MAX - 3]}...</title>",
        ))

    # 2. META DESCRIPTION
    if not meta_description:
        errors.append(_issue(
            "missing_meta_description", "onpage", "warning", 10, "easy",
            "Meta description mancante. Riduce il CTR.",
            f"Aggiungi una meta description di {DESCRIPTION_MIN}-{DESCRIPTION_MAX} caratteri.",
            f'<meta name="description" content="Breve descrizione ottimizzata ({DESCRIPTION_MIN}-{DESCRIPTION_MAX} caratteri)">',
        ))
    elif len(meta_description) < DESCRIPTION_MIN:
        errors.append(_issue(
            "short_meta_description", "onpage", "notice", 4, "easy",
            f"Meta description troppo breve ({len(meta_description)} caratteri).",
            f"Allungala a {DESCRIPTION_MIN}-{DESCRIPTION_MAX} caratteri per migliorare il CTR.",
        ))
    elif len(meta_description) > DESCRIPTION_MAX:
        errors.append(_issue(
            "long_meta_description", "onpage", "warning", 5, "easy",
            f"Meta description troppo lunga ({len(meta_description)} caratteri). Verrà troncata.",
            f"Riducila a {DESCRIPTION_MIN}-{DESCRIPTION_MAX} caratteri.",
        ))

    # 3. H1
    if not h1s:
        errors.append(_issue(
            "missing_h1", "content", "error", 18, "easy",
            "H1 mancante. Google faticherà a capire il topic.",
            "Aggiungi un singolo tag <h1> semantico.",
            "<h1>Titolo principale della pagina</h1>",
        ))
    else:
        if len(h1s) > 1:
            errors.append(_issue(
                "multiple_h1", "content", "warning", 8, "medium",
                f"Trovati {len(h1s)} tag H1. Usa uno solo.",
                "Mantieni un solo H1 principale per page clarity.",
            ))
        h1_text = h1s[0].strip().lower()
        title_text = title.lower()
        if h1_text and title_text and h1_text not in title_text and title_text not in h1_text:
            errors.append(_issue(
                "h1_title_mismatch", "content", "notice", 5, "easy",
                "H1 e title non coerenti.",
                "Allinea H1 e title sulla stessa keyword principale.",
            ))

    # 4. HEADING HIERARCHY
    if h1s and not h2s:
        errors.append(_issue(
            "missing_h2", "content", "notice", 4, "medium",
            "Nessun H2 trovato. Struttura heading incompleta.",
            "Aggiungi H2 per sottosezioni logiche.",
        ))

    # 5. ALT TEXT
    missing_alt = [img for img in images if not (img.get("alt") or "").strip()]
    if missing_alt:
        errors.append(_issue(
            "missing_alt", "onpage", "warning", min(20, len(missing_alt) * 2), "medium",
            f"{len(missing_alt)} immagini senza ALT text.",
            "Aggiungi alt text descrittivo per tutte le immagini.",
            '<img src="/img.jpg" alt="Descrizione dettagliata immagine">',
        ))

    # 6. OPEN GRAPH / TWITTER
    if not (isinstance(social_tags, dict) and social_tags.get("og:title")):
        errors.append(_issue(
            "missing_open_graph", "social", "notice", 4, "easy",
            "Tag Open Graph mancanti. Anteprima social scarsa.",
            "Aggiungi og:title, og:description, og:image.",
            '<meta property="og:title" content="Titolo">\n<meta property="og:description" content="Descrizione">',
        ))
    if not (isinstance(twitter_card, dict) and (twitter_card.get("twitter:card") or twitter_card.get("twitter:title"))):
        errors.append(_issue(
            "missing_twitter_card", "social", "notice", 2, "easy",
            "Twitter Card non trovata o incompleta.",
            "Aggiungi meta tag twitter:card e twitter:title per ottimizzare la condivisione.",
        ))

    # 7. JSON-LD SCHEMA
    if not scraped.get("structured_data_present"):
        errors.append(_issue(
            "missing_schema", "technical", "notice", 6, "medium",
            "Nessun JSON-LD rilevato. Riduce rich snippet.",
            "Aggiungi schema JSON-LD per articolo/prodotto/localBusiness.",
            '<script type="application/ld+json">\n{ "@context": "https://schema.org", "@type": "Article", ... }\n</script>',
        ))

    # 8. CANONICAL (presence; coherence with the URL is checked in seo_technical)
    if not canonical:
        errors.append(_issue(
            "missing_canonical", "technical", "warning", 10, "easy",
            "Tag Canonical assente. Rischio duplicate content.",
            "Aggiungi un <link rel='canonical'> che punti alla versione principale della pagina.",
            f'<link rel="canonical" href="{scraped.get("url") or "https://tuosito.com/pagina"}">',
        ))
    elif canonical_count > 1:
        errors.append(_issue(
            "multiple_canonical", "technical", "error", 15, "medium",
            f"Trovati {canonical_count} tag canonical (errore critico).",
            "Mantieni un solo canonical per pagina.",
        ))

    # 9. META ROBOTS NOINDEX
    if "noindex" in meta_robots:
        errors.append(_issue(
            "noindex_meta", "technical", "error", 50, "easy",
            "Meta robots='noindex'. La pagina è nascosta dai motori.",
            "Rimuovi noindex dal meta robots se vuoi che sia indicizzata.",
            '<meta name="robots" content="index, follow">',
        ))

    # 10. MOBILE VIEWPORT
    if not scraped.get("meta_viewport"):
        errors.append(_issue(
            "missing_viewport", "technical", "warning", 12, "easy",
            "Meta viewport assente. Sito non responsive.",
            "Aggiungi <meta name='viewport' content='width=device-width, initial-scale=1'>.",
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
        ))

    # 11. LANG ATTRIBUTE
    if not scraped.get("html_lang"):
        errors.append(_issue(
            "missing_lang", "technical", "notice", 3, "easy",
            "Attributo lang mancante nel tag <html>.",
            "Aggiungi lang='it' (o altra lingua) all'<html>.",
            '<html lang="it">',
        ))

    # 12. FAVICON
    if not scraped.get("favicon"):
        errors.append(_issue(
            "missing_favicon", "ux", "notice", 2, "easy",
            "Favicon non trovata.",
            "Aggiungi <link rel=\"icon\" href=\"/favicon.ico\"> nell'head.",
        ))

    # 13. INTERNAL LINKS
    internal_links = [l for l in links if isinstance(l, dict) and not l.get("is_external")]
    if len(internal_links) < MIN_INTERNAL_LINKS:
        errors.append(_issue(
            "poor_internal_linking", "structure", "warning", 10, "medium",
            f"Pochi link interni ({len(internal_links)}). Rischio pagina orfana.",
            "Aggiungi almeno 3-5 link interni rilevanti.",
        ))

    # 14. PAGE SIZE
    page_size = scraped.get("page_size_kb") or 0
    if page_size > HEAVY_PAGE_KB:
        errors.append(_issue(
            "heavy_page", "performance", "warning", 8, "hard",
            f"Pagina molto pesante ({int(page_size)}KB). Rallenta caricamento.",
            "Comprimi immagini, minifica JS/CSS, abilita lazy loading.",
        ))

    # 15. CONTENT LENGTH
    word_count = page_word_count(scraped)
    if word_count < MIN_WORDS:
        errors.append(_issue(
            "thin_content", "content", "warning", 12, "medium",
            f"Contenuto scarso ({word_count} parole). Google penalizza thin content.",
            f"Espandi il contenuto a {MIN_WORDS}+ parole con informazioni rilevanti.",
        ))
    elif word_count > MAX_WORDS:
        errors.append(_issue(
            "excessive_content", "content", "notice", 2, "easy",
            f"Contenuto molto lungo ({word_count} parole). Potrebbe ridurre engagement.",
            "Considera di dividere in pagine secondarie o usare sottosezioni.",
        ))

    # 16. KEYWORD DENSITY (first meaningful word of the title, whole-word match)
    if title and full_text:
        candidates = [w for w in re.findall(r"\w+", title.lower()) if len(w) >= 4]
        if candidates:
            keyword = candidates[0]
            words = re.findall(r"\w+", full_text.lower())
            total_words = len(words)
            keyword_count = sum(1 for w in words if w == keyword)
            density = (keyword_count / total_words) * 100 if total_words else 0
            if 0 < density < 0.5:
                errors.append(_issue(
                    "low_keyword_density", "content", "notice", 3, "medium",
                    f"Densità keyword principale '{keyword}' molto bassa ({density:.1f}%).",
                    "Includi la keyword principale naturalmente nel contenuto.",
                ))
            elif density > 3:
                errors.append(_issue(
                    "high_keyword_density", "content", "warning", 6, "easy",
                    f"Densità keyword '{keyword}' troppo alta ({density:.1f}%). Rischio keyword stuffing.",
                    "Riduci le ripetizioni e usa sinonimi.",
                ))

    return errors
