"""Competitor ranking metrics must come from real page data, never from constants."""

from app.modules.authority_engine import run_authority_engine
from app.modules.competitor.ranking import compute_simple_scores, rank_competitor


def _page(**overrides):
    page = {
        "url": "https://example.com/scarpe-running",
        "title": "Scarpe running leggere per maratona",
        "meta_description": "Guida alle scarpe running per la maratona: ammortizzazione e peso.",
        "headings": {"h1": ["Scarpe running per maratona"], "h2": ["Ammortizzazione", "Peso"]},
        "paragraphs": [
            "Le scarpe running per la maratona devono unire ammortizzazione e peso ridotto. " * 20,
            "Il peso delle scarpe running incide sulla fatica in maratona. " * 10,
        ],
        "has_https": True,
        "structured_data_present": True,
        "social_tags": {"og:title": "x", "og:description": "y", "og:image": "z"},
        "twitter_card": {"twitter:card": "summary"},
        "canonical": "https://example.com/scarpe-running",
        "html_lang": "it",
        "favicon": "/favicon.ico",
        "links_internal": 30,
        "links_external": 5,
    }
    page.update(overrides)
    return page


def test_keyword_coverage_is_measured_not_constant():
    focused = compute_simple_scores(_page())["keyword_coverage"]
    unfocused = compute_simple_scores(
        _page(title="Home", meta_description="", headings={"h1": ["Benvenuti"], "h2": []})
    )["keyword_coverage"]
    assert focused > unfocused
    assert focused != 40 or unfocused != 40  # the old hard-coded value
    assert compute_simple_scores(_page(paragraphs=[]))["keyword_coverage"] is None


def test_authority_signals_reflect_the_page():
    rich = compute_simple_scores(_page())["authority"]
    bare = compute_simple_scores(
        _page(has_https=False, structured_data_present=False, social_tags={}, twitter_card={},
              canonical=None, html_lang=None, favicon=None, links_internal=0, links_external=0)
    )["authority"]
    assert rich == 100 and bare == 0


def test_technical_zero_is_a_real_score_not_missing():
    scores = compute_simple_scores(
        _page(canonical=None, robots_txt_found=False, sitemap_found=False, https=False)
    )
    assert scores["technical"] == 0


def test_authority_engine_never_invents_fallback_values():
    result = run_authority_engine({"paragraphs": []}, {"paragraphs": []})
    assert result["your_authority"] is None and result["competitor_authority"] is None


def test_rank_competitor_picks_the_stronger_page():
    weak = _page(title="Home", structured_data_present=False, social_tags={}, paragraphs=["poco testo"])
    ranking = rank_competitor(weak, _page())
    assert ranking["winner"] == "competitor"
