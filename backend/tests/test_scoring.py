"""Tests for the unified scoring engine and the on-page detection rules."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from bs4 import BeautifulSoup  # noqa: E402

from app.modules.graph_tools import analyze_security_pure, extract_seo_elements_pure  # noqa: E402
from app.modules.seo_detection_unified import detect_seo_issues_unified  # noqa: E402
from app.modules.seo_rules import compute_seo_score  # noqa: E402


# ── scoring ────────────────────────────────────────────────────────────────

def test_clean_site_scores_100():
    result = compute_seo_score([])
    assert result["score"] == 100 and result["final_score"] == 100
    assert "performance" not in result["category_breakdown"]


def test_categories_without_issues_count_as_100():
    # One onpage issue must not drag the whole score down to that category's score
    result = compute_seo_score([{"category": "onpage", "penalty": 50, "severity": "warning"}])
    assert result["category_breakdown"]["onpage"] == 50
    assert result["category_breakdown"]["technical"] == 100
    assert 85 <= result["score"] < 100


def test_performance_score_is_used_as_base():
    result = compute_seo_score([], performance_score=40)
    assert result["category_breakdown"]["performance"] == 40
    assert result["score"] < 100


def test_penalties_floor_at_zero_and_score_in_range():
    issues = [{"category": "security", "penalty": 500}] * 3
    result = compute_seo_score(issues)
    assert result["category_breakdown"]["security"] == 0
    assert 0 <= result["score"] <= 100


def test_missing_penalty_uses_severity_default():
    result = compute_seo_score([{"category": "technical", "severity": "error"}])
    assert result["category_breakdown"]["technical"] == 85
    assert result["severity_summary"]["error"] == 1


# ── detection on real extracted data ───────────────────────────────────────

GOOD_HTML = """<!doctype html><html lang="it"><head>
<title>Scarpe da corsa leggere per maratona e trail</title>
<meta name="description" content="Scarpe da corsa leggere e ammortizzate per maratona, trail e allenamento quotidiano: guida alla scelta e modelli consigliati.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="https://example.com/scarpe">
<link rel="icon" href="/favicon.ico">
<meta property="og:title" content="Scarpe da corsa">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article"}</script>
</head><body>
<h1>Scarpe da corsa leggere</h1><h2>Come scegliere</h2>
<a href="/a">A</a><a href="/b">B</a><a href="https://www.example.com/c">C</a><a href="https://other.org">X</a>
<img src="/x.jpg" alt="scarpa">
<p>""" + ("Modelli comodi per correre ogni giorno su strada e sentiero, con suola reattiva. " * 40 + "Le scarpe giuste fanno la differenza. " * 10) + """</p>
</body></html>"""


def _extract(html, url="https://example.com/scarpe"):
    return extract_seo_elements_pure(html, url, BeautifulSoup(html, "lxml"))


def test_well_formed_page_has_no_onpage_issues():
    ids = {i["id"] for i in detect_seo_issues_unified(_extract(GOOD_HTML))}
    assert ids == set(), ids


def test_detection_reads_the_scraper_keys():
    html = ("<html><head><title>x</title><meta name='robots' content='noindex'></head>"
            "<body><img src='a.png'></body></html>")
    ids = {i["id"] for i in detect_seo_issues_unified(_extract(html))}
    assert {"noindex_meta", "missing_viewport", "missing_open_graph", "missing_alt",
            "missing_h1", "missing_canonical", "short_title", "poor_internal_linking"} <= ids


def test_internal_links_ignore_www_and_flag_external():
    data = _extract(GOOD_HTML)
    external = [l["href"] for l in data["links"] if l["is_external"]]
    assert external == ["https://other.org"]


def test_multiple_canonical_detected():
    html = GOOD_HTML.replace('<link rel="icon"', '<link rel="canonical" href="https://example.com/b"><link rel="icon"')
    ids = {i["id"] for i in detect_seo_issues_unified(_extract(html))}
    assert "multiple_canonical" in ids


def test_mixed_content_only_on_https_pages():
    html = '<img src="http://cdn.example.com/a.png"><a href="http://example.com">link</a>'
    assert [i["id"] for i in analyze_security_pure(html, "https://example.com")] == ["mixed_content"]
    assert analyze_security_pure(html, "http://example.com") == []
    # a plain http:// link is not mixed content
    assert analyze_security_pure('<a href="http://x.org">x</a>', "https://example.com") == []


def test_sitemap_parser_rejects_entity_bombs(monkeypatch):
    from types import SimpleNamespace
    import app.modules.seo_technical as tech

    bomb = b"""<?xml version="1.0"?>
<!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">]>
<urlset><url><loc>&lol2;</loc></url></urlset>"""
    good = b"""<?xml version="1.0"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://example.com/a</loc></url><url><loc>https://example.com/b</loc></url></urlset>"""
    pages = {"https://example.com/bomb.xml": bomb, "https://example.com/sitemap.xml": good}
    monkeypatch.setattr(tech, "safe_get", lambda url, **k: SimpleNamespace(status_code=200, content=pages[url]))
    monkeypatch.setattr(tech, "_safe_head", lambda url: {"status_code": 200, "url": url})

    rejected = tech.analyze_sitemap("https://example.com/bomb.xml")
    assert rejected["total_urls"] == 0 and rejected["errors"]
    ok = tech.analyze_sitemap("https://example.com/sitemap.xml")
    assert ok["total_urls"] == 2
