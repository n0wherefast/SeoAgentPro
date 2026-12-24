"""AI text generation helper, answer cache, chat persistence and AI-step streaming."""

import json

import pytest
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from app.core import llm_factory, llm_settings, storage

FAKE_KEY = "sk-test-1234567890abcdef"


class CountingLLM:
    def __init__(self, reply="risposta"):
        self.calls = []
        self.reply = reply

    def invoke(self, messages):
        self.calls.append(messages)
        return AIMessage(content=self.reply)


@pytest.fixture()
def fake_llm(monkeypatch):
    llm = CountingLLM()
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    monkeypatch.setattr(llm_factory, "get_shared_llm", lambda streaming=False: llm)
    return llm


def test_invoke_text_caches_identical_prompts(fake_llm):
    prompt = [SystemMessage(content="sys"), HumanMessage(content="pagina A")]
    assert llm_factory.invoke_text(prompt) == "risposta"
    assert llm_factory.invoke_text(prompt) == "risposta"
    assert len(fake_llm.calls) == 1  # second call served from cache
    llm_factory.invoke_text([SystemMessage(content="sys"), HumanMessage(content="pagina B")])
    assert len(fake_llm.calls) == 2


def test_cache_is_per_model_and_can_be_disabled(fake_llm, monkeypatch):
    prompt = "ciao"
    llm_factory.invoke_text(prompt)
    llm_settings.set_active("openai", "gpt-4o")
    llm_factory.invoke_text(prompt)
    assert len(fake_llm.calls) == 2  # different model → no stale answer
    monkeypatch.setenv("AI_CACHE_TTL_HOURS", "0")
    llm_factory.invoke_text(prompt)
    llm_factory.invoke_text(prompt)
    assert len(fake_llm.calls) == 4


def test_empty_answers_are_not_cached(fake_llm):
    fake_llm.reply = ""
    llm_factory.invoke_text("x")
    llm_factory.invoke_text("x")
    assert len(fake_llm.calls) == 2


def test_untrusted_notice_is_added_to_the_system_prompt(fake_llm):
    llm_factory.invoke_text([SystemMessage(content="Sei un esperto SEO."), HumanMessage(content="dati")])
    system = fake_llm.calls[0][0]
    assert isinstance(system, SystemMessage)
    assert system.content.startswith("Sei un esperto SEO.") and "SICUREZZA" in system.content
    llm_factory.invoke_text("solo testo")
    assert isinstance(fake_llm.calls[1][0], SystemMessage)


def test_invoke_text_errors_never_contain_the_key(monkeypatch):
    llm_settings.save_provider("openai", api_key=FAKE_KEY)

    class Broken:
        def invoke(self, messages):
            raise ValueError(f"401 invalid key {FAKE_KEY}")

    monkeypatch.setattr(llm_factory, "get_shared_llm", lambda streaming=False: Broken())
    with pytest.raises(RuntimeError) as exc:
        llm_factory.invoke_text("x")
    assert FAKE_KEY not in str(exc.value)


def test_every_provider_gets_an_output_cap(monkeypatch):
    monkeypatch.setenv("LLM_MAX_TOKENS", "1000")
    llm_settings.save_provider("openai", api_key=FAKE_KEY)
    assert llm_factory.build_llm_for("openai", "gpt-4o-mini").max_tokens == 1000
    assert llm_factory.build_llm_for("openai", "gpt-5").max_tokens == 16384  # reasoning budget
    llm_settings.save_provider("google", api_key=FAKE_KEY)
    assert llm_factory.build_llm_for("google").extra_body == {"max_tokens": 1000}
    llm_settings.save_provider("anthropic", api_key=FAKE_KEY)
    assert llm_factory.build_llm_for("anthropic").max_tokens == 1000
    assert llm_factory.build_llm_for("ollama", "llama3").num_predict == 1000


def test_chat_history_persists_and_is_bounded():
    storage.chat_append("c1", "user", "uno", keep_last=3)
    storage.chat_append("c1", "assistant", "due", keep_last=3)
    storage.chat_append("c1", "user", "tre", keep_last=3)
    storage.chat_append("c1", "assistant", "quattro", keep_last=3)
    storage.chat_append("c2", "user", "altra", keep_last=3)
    assert [m["content"] for m in storage.chat_history("c1", 10)] == ["due", "tre", "quattro"]
    assert [m["content"] for m in storage.chat_history("c1", 2)] == ["tre", "quattro"]
    storage.chat_clear("c1")
    assert storage.chat_history("c1", 10) == []
    assert storage.chat_history("c2", 10)[0]["content"] == "altra"
    assert storage.chat_prune(-1) == 1  # everything is "older" than the future


def test_chat_stream_saves_history_and_marks_context_untrusted(monkeypatch):
    import asyncio
    from app.modules import chat_agent

    seen = {}

    class StreamLLM:
        async def astream(self, messages):
            seen["messages"] = messages
            for token in ("Ci", "ao"):
                yield AIMessage(content=token)

    monkeypatch.setattr(chat_agent, "get_shared_llm", lambda streaming=False: StreamLLM())
    monkeypatch.setattr(chat_agent, "_build_rag_context", lambda *a, **k: "<retrieved_context>\nX\n</retrieved_context>")

    async def run():
        return [t async for t in chat_agent.chat_stream("domanda", conversation_id="conv")]

    assert asyncio.run(run()) == ["Ci", "ao"]
    assert "SICUREZZA" in seen["messages"][0].content
    assert [m["content"] for m in chat_agent.get_conversation_history("conv")] == ["domanda", "Ciao"]


def _full_scan_events(monkeypatch, query: str, competitors=None):
    from fastapi.testclient import TestClient
    import app.routes.scan_full as scan_full
    import app.modules.ai_schema_agent as schema
    import app.modules.ai_content_expander as expander
    import app.modules.ai_report_agent as report
    import app.modules.ai_strategy_agent as strategy
    import app.modules.graph_tools as tools
    from app.main import app

    page = {"url": "https://example.com", "title": "T", "paragraphs": ["testo"], "headings": {}}
    issue = {"id": "missing_h1", "category": "content", "severity": "error", "penalty": 18, "description": "H1 mancante"}
    monkeypatch.setattr(scan_full, "validate_url", lambda u: u)
    monkeypatch.setattr(scan_full, "smart_scrape_url", lambda u: dict(page, url=u))
    monkeypatch.setattr(scan_full, "analyze_page", lambda s, h, u: ([issue], {"technical_errors": [], "technical_flags": {}}))
    monkeypatch.setattr(scan_full, "run_technical_checks", lambda s, u: {"technical_errors": [], "technical_flags": {}})
    monkeypatch.setattr(scan_full, "run_performance_engine", lambda u: {"performance_score": 90})

    async def no_keywords(*a, **k):
        return {"keyword_gap": [], "keyword_overlap": [], "clusters": {}}

    def boom(*a, **k):
        raise RuntimeError("provider down")

    seen = {}
    monkeypatch.setattr(scan_full, "_keyword_comparison", no_keywords)
    monkeypatch.setattr(tools, "generate_fixes_pure", lambda issues, *a: [{"issue_id": i["id"], "explanation": "ok"} for i in issues])
    monkeypatch.setattr(tools, "analyze_competitors_pure", lambda *a: list(competitors or []))
    monkeypatch.setattr(schema, "generate_schema", boom)
    monkeypatch.setattr(expander, "expand_content", lambda s, k: "expand ok")
    monkeypatch.setattr(strategy, "generate_strategy", lambda d: "strategy ok")
    monkeypatch.setattr(report, "generate_audit_report", lambda **k: seen.update(k) or "report ok")
    monkeypatch.setattr("app.modules.scan_store.store_scan_result", lambda **k: None)

    body = TestClient(app, client=("127.0.0.1", 50000)).get(f"/api/scan-full/stream?{query}").text
    events = {}
    for block in body.strip().split("\n\n"):
        lines = dict(line.split(": ", 1) for line in block.splitlines() if ": " in line)
        events[lines.get("event")] = json.loads(lines.get("data", "{}"))
    return events, seen


def test_full_scan_streams_ai_steps_and_survives_a_failing_one(monkeypatch):
    events, seen = _full_scan_events(monkeypatch, "url=https://example.com")
    for name in ("fixes", "ai_schema", "ai_expanded_content", "report", "done"):
        assert name in events, name
    assert "ai_autofix" not in events and "ai_roadmap" not in events  # merged into fixes + report
    assert "non riuscita" in events["ai_schema"]["content"]
    assert events["fixes"] == [{"issue_id": "missing_h1", "explanation": "ok"}]
    assert events["report"]["content"] == "report ok"
    assert seen["fixes"] == events["fixes"] and seen["ranking"] is None


def test_full_scan_finds_and_compares_a_competitor_automatically(monkeypatch):
    found = [{"name": "Rivale", "url": "https://rivale.example", "snippet": "", "source": "tavily"}]
    events, seen = _full_scan_events(monkeypatch, "url=https://example.com&auto_competitors=3", competitors=found)
    assert events["competitors"][0]["compared"] is True
    assert events["ranking"]["competitor_url"] == "https://rivale.example"
    assert events["ai_strategy"]["content"] == "strategy ok"
    assert seen["competitor_url"] == "https://rivale.example"


def test_full_scan_explains_when_no_competitor_is_found(monkeypatch):
    events, _ = _full_scan_events(monkeypatch, "url=https://example.com&auto_competitors=3", competitors=[])
    assert "TAVILY_API_KEY" in events["competitor_error"]["message"]
    assert "ranking" not in events and "done" in events
