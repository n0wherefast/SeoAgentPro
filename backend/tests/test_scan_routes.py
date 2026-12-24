"""Scraper extraction and the streaming endpoints (Quick Scan, AI Chat) end to end."""

import json

import pytest
from bs4 import BeautifulSoup
from fastapi.testclient import TestClient

HTML = """<!doctype html><html lang="it"><head>
<title>Scarpe running per maratona | Shop</title>
<meta name="description" content="Le migliori scarpe running per la maratona.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="https://shop.example/scarpe">
<meta property="og:title" content="Scarpe running">
<script type="application/ld+json">{"@type": "Product"}</script>
<script src="/_next/static/app.js"></script>
</head><body>
<h1>Scarpe running</h1><h2>Ammortizzazione</h2>
<p>Una scarpa da maratona deve essere leggera e ammortizzata.</p>
<img src="/a.jpg" alt="scarpa"><img src="/b.jpg">
<a href="/guida">Guida</a><a href="https://www.shop.example/taglie">Taglie</a><a href="https://altro.example">Altro</a>
</body></html>"""


def _events(body: str) -> dict:
    events = {}
    for block in body.strip().split("\n\n"):
        fields = dict(line.split(": ", 1) for line in block.splitlines() if ": " in line)
        if "event" in fields:
            events[fields["event"]] = json.loads(fields.get("data", "{}"))
    return events


def test_extraction_reads_the_main_seo_elements():
    from app.modules.graph_tools import extract_seo_elements_pure

    url = "https://shop.example/scarpe"
    data = extract_seo_elements_pure(HTML, url, BeautifulSoup(HTML, "lxml"))
    assert data["title"].startswith("Scarpe running")
    assert data["meta_description"].startswith("Le migliori")
    assert data["canonical"] == "https://shop.example/scarpe"
    assert data["html_lang"] == "it"
    assert data["headings"]["h1"] == ["Scarpe running"]
    assert data["images_count"] == 2 and data["missing_alt_count"] == 1
    assert data["links_external"] == 1  # www. counts as the same site
    assert data["structured_data_present"] is True
    assert "Next.js" in data["tech_stack"]
    assert data["social_tags"]["og:title"] == "Scarpe running"


@pytest.fixture()
def client():
    from app.main import app
    return TestClient(app, client=("127.0.0.1", 50000))


def test_quick_scan_streams_every_step_until_done(client, monkeypatch):
    import app.routes.scan as scan
    from app.modules.graph_tools import extract_seo_elements_pure

    url = "https://shop.example/scarpe"
    page = extract_seo_elements_pure(HTML, url, BeautifulSoup(HTML, "lxml"))
    monkeypatch.setattr(scan, "validate_url", lambda u: u)
    monkeypatch.setattr(scan, "smart_scrape_url", lambda u: dict(page))
    import app.modules.seo_audit as seo_audit
    monkeypatch.setattr(seo_audit, "run_technical_checks", lambda s, u: {"technical_errors": [], "technical_flags": {}})
    monkeypatch.setattr(scan, "run_performance_engine", lambda u: {"performance_score": 80})

    events = _events(client.get(f"/api/quick-scan?url={url}").text)
    for name in ("scrape", "onpage_errors", "technical", "performance", "authority", "seo_score", "done"):
        assert name in events, name
    assert 0 <= events["seo_score"]["score"] <= 100
    assert "html_content" not in events["scrape"]


def test_quick_scan_reports_scrape_errors(client, monkeypatch):
    import app.routes.scan as scan

    monkeypatch.setattr(scan, "validate_url", lambda u: u)
    monkeypatch.setattr(scan, "smart_scrape_url", lambda u: {"error": "Impossibile raggiungere il sito"})
    events = _events(client.get("/api/quick-scan?url=https://down.example").text)
    assert "scan_error" in events and "done" not in events


def test_chat_endpoint_streams_tokens_then_done(client, monkeypatch):
    import app.routes.chat as chat

    async def fake_stream(**kwargs):
        for token in ("Ciao", " mondo"):
            yield token

    monkeypatch.setattr(chat, "chat_stream", fake_stream)
    body = client.post("/api/chat", json={"message": "ciao"}).text
    payloads = [json.loads(line[6:]) for line in body.splitlines() if line.startswith("data: ")]
    assert [p.get("token") for p in payloads if "token" in p] == ["Ciao", " mondo"]
    assert payloads[-1] == {"done": True}


def test_chat_endpoint_rejects_empty_and_huge_messages(client):
    assert client.post("/api/chat", json={"message": "   "}).status_code == 400
    assert client.post("/api/chat", json={"message": "x" * 5001}).status_code in (400, 422)


def test_chat_history_endpoint_round_trip(client):
    from app.core import storage

    storage.chat_append("abc:1", "user", "domanda", keep_last=10)
    assert client.get("/api/chat/history?conversation_id=abc:1").json()["messages"][0]["content"] == "domanda"
    client.post("/api/chat/clear", json={"conversation_id": "abc:1"})
    assert client.get("/api/chat/history?conversation_id=abc:1").json()["messages"] == []
