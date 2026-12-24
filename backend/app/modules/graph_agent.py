"""
Advanced audit orchestrator (graph-scan).

One workflow, exposed as a generator of SSE messages (run_audit_stream).
run_audit() consumes the same generator and returns the final state, so the
streaming and non-streaming endpoints can never drift apart.

Steps: fetch → on-page + security + technical → sitemap → performance → authority → score
→ competitors → AI fixes → AI report → store in RAG.
"""

import json
import logging
from datetime import datetime
from typing import Any, Dict, Iterator

from app.core.llm_factory import invoke_text
from app.modules.competitor.lighthouse_client import run_performance_engine
from app.modules.authority_engine import run_authority_engine
from app.modules.graph_tools import analyze_competitors_pure, generate_fixes_pure
from app.modules.scraper import smart_scrape_url
from app.modules.seo_audit import analyze_page
from app.modules.seo_rules import compute_seo_score
from app.modules.seo_technical import analyze_sitemap
from app.utils.sse import sse

logger = logging.getLogger(__name__)


class GraphAuditOrchestrator:
    """Sequential SEO audit workflow with streamed progress."""

    def __init__(self):
        self.state: Dict[str, Any] = {}

    def _log(self, step: str, message: str, tool: str = "", status: str = "running") -> str:
        entry = {"step": step, "message": message, "tool": tool, "status": status}
        self.state.setdefault("logs", []).append(entry)
        return sse("log", entry)

    def run_audit(self, url: str, competitor_count: int = 3, focus: str = "general") -> Dict[str, Any]:
        """Run the whole audit without streaming and return the final state."""
        for _ in self.run_audit_stream(url=url, competitor_count=competitor_count, focus=focus):
            pass
        if self.state.get("fatal_error"):
            raise RuntimeError(self.state["fatal_error"])
        return self.state

    def run_audit_stream(self, url: str, competitor_count: int = 3, focus: str = "general") -> Iterator[str]:
        """Generator yielding SSE messages: log events, intermediate data and a final `done`."""
        self.state = {
            "url": url,
            "focus": focus,
            "competitor_count": competitor_count,
            "html_content": "",
            "seo_data": {},
            "issues": [],
            "fixes": [],
            "competitors": [],
            "seo_score": 0,
            "seo_score_details": {},
            "final_report_md": "",
            "logs": [],
        }

        try:
            # 1) FETCH + EXTRACT
            yield self._log("fetch", f"Fetching {url}", "smart_scrape_url")
            scraped = smart_scrape_url(url)
            if scraped.get("error"):
                self.state["fatal_error"] = scraped["error"]
                yield self._log("fetch", scraped["error"], "smart_scrape_url", status="error")
                yield sse("scan_error", {"message": scraped["error"]})
                return
            html = scraped.pop("html_content", "")
            self.state["html_content"] = html
            self.state["seo_data"] = scraped
            yield self._log("fetch", "Fetch completato", "smart_scrape_url", status="done")
            yield sse("scrape", scraped)

            # 2) ANALYZE: on-page + security + technical
            yield self._log("analyze", "Analisi issues, sicurezza e check tecnici", "analyze_page")
            onpage_issues, technical = analyze_page(scraped, html, url)
            issues = technical["technical_errors"] + onpage_issues
            flags = technical["technical_flags"]
            scraped["sitemap_url"] = flags.get("sitemap_url")
            self.state["issues"] = issues
            self.state["technical"] = technical
            yield sse("technical", technical)
            yield sse("onpage_errors", issues)
            yield self._log("analyze", f"Trovati {len(issues)} problemi", "analyze_page", status="done")

            # 3) SITEMAP
            if flags.get("sitemap_url"):
                try:
                    sitemap_analysis = analyze_sitemap(flags["sitemap_url"])
                    self.state["sitemap_analysis"] = sitemap_analysis
                    yield sse("sitemap_analysis", sitemap_analysis)
                    yield self._log("sitemap", f"Sitemap analizzata: {flags['sitemap_url']}", "analyze_sitemap", status="done")
                except Exception as e:
                    yield self._log("sitemap", f"Errore sitemap analysis: {e}", "analyze_sitemap", status="error")

            # 4) PERFORMANCE
            yield self._log("performance", "Analisi performance (PageSpeed)", "run_performance_engine")
            performance = run_performance_engine(url)
            self.state["performance"] = performance
            yield sse("performance", performance)
            if performance.get("performance_score") is None:
                yield self._log("performance", performance.get("error") or "Performance non disponibile", "run_performance_engine", status="error")
            else:
                yield self._log("performance", "Performance completata", "run_performance_engine", status="done")

            # 4b) AUTHORITY (trust signals, same engine as quick and full scan)
            authority = run_authority_engine(scraped, None)
            self.state["authority"] = authority
            yield sse("authority", authority)

            # 5) SCORE (same engine as quick and full scan)
            score_details = compute_seo_score(issues, performance_score=performance.get("performance_score"))
            self.state["seo_score"] = score_details["score"]
            self.state["seo_score_details"] = score_details
            yield sse("seo_score", score_details)
            yield self._log("score", f"SEO score {score_details['score']}/100", "compute_seo_score", status="done")

            # 6) COMPETITORS
            yield self._log("competitors", "Analisi competitor", "analyze_competitors_pure")
            title = scraped.get("title") or ""
            keyword = " ".join(title.split()[:3]) if title else "homepage"
            competitors = analyze_competitors_pure(keyword, url, limit=competitor_count, seo_data=scraped) if competitor_count else []
            self.state["competitors"] = competitors
            yield sse("competitors", competitors)
            yield self._log("competitors", f"Trovati {len(competitors)} competitor", "analyze_competitors_pure", status="done")

            # 7) FIXES
            yield self._log("fixes", "Generazione fix AI", "generate_fixes_pure")
            if issues:
                self.state["fixes"] = generate_fixes_pure(
                    issues,
                    user_url=url,
                    text_sample=scraped.get("text_sample", ""),
                    tech_stack=scraped.get("tech_stack", "HTML/Custom"),
                )
            yield sse("fixes", self.state["fixes"])
            yield self._log("fixes", f"Fix generati: {len(self.state['fixes'])}", "generate_fixes_pure", status="done")

            # 8) REPORT
            yield self._log("report", "Compilazione report", "llm")
            self._generate_report()
            report_content = self.state["final_report_md"]
            yield sse("report", {"content": report_content})
            yield self._log("report", "Report pronto", "llm", status="done")

            # 9) STORE IN RAG
            stored_scan_id = None
            try:
                from app.modules.scan_store import store_scan_result
                stored_scan_id = store_scan_result(
                    url=url,
                    scraped=scraped,
                    errors=issues,
                    seo_score=score_details,
                    technical=technical,
                    performance=performance,
                    authority=authority,
                    ai_autofix=json.dumps(self.state["fixes"], ensure_ascii=False)[:3000],
                    ai_roadmap=report_content[:3000] if report_content else None,
                )
                self.state["scan_id"] = stored_scan_id
                yield self._log("storage", f"Scan salvata per la chat: {stored_scan_id}", "scan_store", status="done")
            except Exception as e:
                logger.error("Failed to store graph scan in RAG: %s", e)

            done_payload = {
                "url": url,
                "seo_score": self.state["seo_score"],
                "seo_score_details": score_details,
                "seo_data": scraped,
                "issues": issues,
                "fixes": self.state["fixes"],
                "competitors": competitors,
                "report": report_content,
                "sitemap_analysis": self.state.get("sitemap_analysis"),
                "technical_data": technical,
                "performance_data": performance,
                "authority_data": authority,
            }
            if stored_scan_id:
                done_payload["scan_id"] = stored_scan_id
            yield sse("done", done_payload)

        except Exception as e:
            logger.error("Graph audit failed: %s", e, exc_info=True)
            self.state["fatal_error"] = str(e)
            yield self._log("stream", f"Errore: {e}", "run_audit_stream", status="error")
            yield sse("scan_error", {"message": str(e)})

    def _generate_report(self):
        """Generate final Markdown report using LLM."""
        
        data = self.state.get("seo_data", {})
        issues = self.state.get("issues", [])
        fixes = self.state.get("fixes", [])
        competitors = self.state.get("competitors", [])
        score = self.state.get("seo_score", 0)
        url = self.state.get("url")
        
        security_issues = [i for i in issues if i.get("id") == "security_leak"]
        api_key_status = f"❌ ATTENZIONE: Rilevate {len(security_issues)} chiavi esposte." if security_issues else "✅ Nessuna API Key esposta."
        headings_data = data.get('headings', {})
        h1_count = len(headings_data.get('h1', [])) if isinstance(headings_data, dict) else 0

        context_str = f"""
# ================================
# 📄 INPUT CONTEXT FOR SEO AUDIT
# ================================

# 1. CORE INFO & METRICS
URL: {url}
TECH_STACK: {data.get('tech_stack', 'N/A')}
SEO_SCORE: {score}/100
ISSUES_COUNT: {len(issues)}
FIX_PROPOSALS_COUNT: {len(fixes)}

# 2. SECURITY & PERFORMANCE
- HTTPS Active: {self.state.get('technical', {}).get('technical_flags', {}).get('https', data.get('has_https'))}
- API Security Check: {api_key_status}
- Compression: {data.get('compression')}
- Page Size: {data.get('page_size_kb')} KB
- Scripts Loaded: {data.get('scripts_count')}

# 3. ON-PAGE META DATA
- Title: {data.get('title')} (Len: {len(data.get('title') or '')})
- Meta Description: {data.get('meta_description')}
- Robots: {data.get('robots')}
- Canonical: {data.get('canonical')}
- Keywords Found: {data.get('keywords')}
- Favicon: {data.get('favicon')}
- HTML Lang: {data.get('html_lang')}
- Viewport: {data.get('meta_viewport')}

# 4. CONTENT & STRUCTURE
- Word Count: {data.get('word_count')}
- Text/HTML Ratio: {data.get('text_ratio')}%
- H1 Count: {h1_count}
- Headings Structure: {json.dumps(headings_data, ensure_ascii=False)}
- Paragraphs Sample: {json.dumps(data.get('paragraphs', [])[:3], ensure_ascii=False)} 
- Structured Data Present: {data.get('structured_data_present')}

# 5. IMAGES & MEDIA
- Total Images: {data.get('images_count')}
- Missing Alt: {data.get('missing_alt_count')}
- Images List (JSON, max 30): {json.dumps(data.get('images', [])[:30], ensure_ascii=False)}

# 6. LINKS PROFILE
- Internal Links Count: {data.get('links_internal')}
- External Links Count: {data.get('links_external')}
- Links Data (JSON, max 40): {json.dumps(data.get('links', [])[:40], ensure_ascii=False)}

# 7. SOCIAL GRAPH
- Twitter Card: {json.dumps(data.get('twitter_card', {}), ensure_ascii=False)}
- Open Graph / Social Tags: {json.dumps(data.get('social_tags', {}), ensure_ascii=False)}

# ================================
# 🚨 ANALYSIS RESULTS (Generated by Auditor)
# ================================

Detected Issues:
{json.dumps(issues, ensure_ascii=False, indent=2)}

Proposed Fixes (Code/Action):
{json.dumps(fixes, ensure_ascii=False, indent=2)}

Competitors Analysis:
{json.dumps(competitors, ensure_ascii=False, indent=2)}
"""

        system_msg = """Sei un Senior SEO Auditor esperto in Technical SEO e Content Analysis. 
Analizza i dati forniti e genera un report DETTAGLIATO in Markdown seguendo rigorosamente questa struttura.
Usa icone ed elenchi puntati per mantenere alta la leggibilità.

# 🚀 SEO Audit Report: {title}
**Data Audit:** [DATA ODIERNA]
**Tech Stack:** [Tech Stack rilevato] | **Page Size:** [page_size_kb] KB | **HTTPS:** [Sì/No]

## 🧠 Executive Summary
- **SEO Score Stimato:** **[Score]/100**
- **Stato Scansione:** Robots: [robots] | Canonical: [canonical]
- **Problemi Critici:** [COUNT]
- **Fix Rapidi:** [COUNT]

(Scrivi un breve paragrafo riassuntivo di 3 righe sullo stato generale della pagina)

---

## 🔍 Analisi On-Page & Contenuto
Valutazione della qualità dei contenuti e dei meta tag.

| Elemento | Stato | Dettagli / Valore |
| :--- | :--- | :--- |
| **Meta Title** | [✅/⚠️/❌] | [Lunghezza caratteri] |
| **Meta Desc** | [✅/⚠️/❌] | [Presenza e Lunghezza] |
| **H1 Tag** | [✅/⚠️/❌] | [Contenuto H1 o "Mancante"] |
| **Word Count** | ℹ️ | [word_count] parole (Text Ratio: [text_ratio]%) |
| **Immagini** | [✅/⚠️] | Totali: [images_count] | Senza ALT: [missing_alt_count] |
| **Lingua HTML** | ℹ️ | [html_lang] |

**Analisi Headings:**
[Analisi gerarchia H2-H6 basata su 'headings']

---

## ⚙️ Performance & Tecnica
Analisi dei fattori tecnici che influenzano ranking e UX.

- **Mobile Friendly:** Viewport [meta_viewport]
- **Compressione:** [compression]
- **Script Caricati:** [scripts_count] scripts
- **Dati Strutturati:** [structured_data_present] (Schema.org)
- **Sicurezza:** HTTPS [has_https]

---

## 🔗 Link Profile & Social
Panoramica della connettività e della presenza social.

- **Internal Links:** [links_internal]
- **External Links:** [links_external]
- **Social Cards:** 
  - Twitter: [Sì/No] (Card type: [twitter_card type])
  - Open Graph: [Sì/No] (Tags rilevati)

---

## 🚨 Problemi Rilevati & Soluzioni
Elenca i problemi specifici trovati nei dati (es. ALT mancanti, title troppo lungo, ratio testo basso).

| Priorità | Problema | Soluzione Tecnica |
| :--- | :--- | :--- |
| 🔴 Alta | [Problema] | `[Codice/Soluzione]` |
| 🟡 Media | [Problema] | `[Codice/Soluzione]` |

---

## ⚔️ Competitor & Keyword Analysis
Analisi basata sulle keywords rilevate: [keywords]
- [Lista Competitor potenziali]

---

## 🛠️ Action Plan Finale
I 3 passaggi chiave da implementare subito.
1. [Azione 1]
2. [Azione 2]
3. [Azione 3]
"""

        
        from langchain_core.messages import SystemMessage, HumanMessage
        current_date = datetime.now().strftime("%d/%m/%Y")
        
        try:
            self.state["final_report_md"] = invoke_text([
                SystemMessage(content=system_msg),
                HumanMessage(content=f"Data: {current_date}\nDati:\n{context_str}")
            ])
        except Exception as e:
            self.state["final_report_md"] = f"# Report Error\n{str(e)}"
