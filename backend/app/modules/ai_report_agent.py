"""
Final audit report (Markdown) of the full audit: executive summary, on-page,
technical, links/social, issues, competitors and a prioritised roadmap.

It replaces the two overlapping generators of the old scans (the advanced-audit
report and the separate full-scan roadmap): one LLM call, one document.
"""

import json
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from langchain_core.messages import HumanMessage, SystemMessage

from app.core.llm_factory import invoke_text
from app.modules.ai_knowledge import retrieve_seo_knowledge

logger = logging.getLogger(__name__)

MAX_ISSUES_IN_PROMPT = 30
MAX_FIXES_IN_PROMPT = 20

SYSTEM_PROMPT = """Sei un Senior SEO Auditor esperto in Technical SEO e Content Analysis.
Analizza i dati forniti e genera un report DETTAGLIATO in Markdown seguendo rigorosamente questa struttura.
Usa elenchi puntati e tabelle per mantenere alta la leggibilità. Usa SOLO i dati forniti: se un dato manca scrivi "N/D", non inventarlo.

# SEO Audit Report: [title]
**Data audit:** [data] | **Tech stack:** [tech stack] | **Peso pagina:** [page_size_kb] KB | **HTTPS:** [Sì/No]

## Executive Summary
- **Punteggio SEO:** **[score]/100**
- **Performance (PageSpeed mobile):** [performance]/100 oppure "N/D"
- **Segnali di fiducia:** [trust]/100
- **Problemi critici:** [numero problemi con severity error]
- **Fix pronti:** [numero fix]

(Paragrafo di 3 righe sullo stato generale della pagina.)

---

## Analisi On-Page e Contenuto

| Elemento | Stato | Dettagli / Valore |
| :--- | :--- | :--- |
| **Meta Title** | [✅/⚠️/❌] | [lunghezza caratteri; ottimale 30-60] |
| **Meta Description** | [✅/⚠️/❌] | [presenza e lunghezza; ottimale 120-160] |
| **H1** | [✅/⚠️/❌] | [contenuto H1 o "Mancante"] |
| **Parole** | ℹ️ | [word_count] parole (rapporto testo [text_ratio]%) |
| **Immagini** | [✅/⚠️] | Totali: [images_count] · senza ALT: [missing_alt_count] |
| **Lingua HTML** | ℹ️ | [html_lang] |

**Struttura heading:** [analisi gerarchia H1-H6]

---

## Performance e Tecnica
- **Performance:** [score PageSpeed e metriche principali, oppure il motivo per cui non è disponibile]
- **Mobile:** viewport [meta_viewport]
- **Compressione:** [compression]
- **Script caricati:** [scripts_count]
- **Dati strutturati:** [structured_data_present]
- **Sicurezza:** HTTPS [has_https]; chiavi esposte: [esito controllo]

---

## Link e Social
- **Link interni:** [links_internal] · **Link esterni:** [links_external]
- **Twitter Card:** [Sì/No] · **Open Graph:** [Sì/No]

---

## Problemi rilevati e soluzioni

| Priorità | Problema | Soluzione tecnica |
| :--- | :--- | :--- |
| 🔴 Alta | [problema] | `[codice o azione]` |
| 🟡 Media | [problema] | `[codice o azione]` |
| 🟢 Bassa | [problema] | `[codice o azione]` |

---

## Competitor
[Se ci sono dati di confronto: punti di forza e debolezza rispetto al competitor, metrica per metrica.
Se ci sono solo competitor individuati: elencali con una riga ciascuno. Se non ci sono dati: "Nessun competitor analizzato."]

---

## Roadmap
Azioni ordinate per impatto, dalla più urgente. Includi 5-8 azioni.

| Priorità | Azione | Impatto atteso | Tempo stimato |
| :--- | :--- | :--- | :--- |
| 🔴 Alta | [azione concreta] | [effetto su ranking/CTR/UX] | [es. 1 ora] |
| 🟡 Media | [azione concreta] | [effetto] | [tempo] |
| 🟢 Bassa | [azione concreta] | [effetto] | [tempo] |
"""


def _ranking_summary(ranking: Optional[Dict[str, Any]]) -> str:
    if not ranking:
        return "N/D"
    mine, comp = ranking.get("my_scores") or {}, ranking.get("comp_scores") or {}
    rows = [f"- {k}: tu {mine.get(k)} · competitor {comp.get(k)}" for k in sorted(set(mine) | set(comp))]
    return "\n".join(rows) or "N/D"


def generate_audit_report(
    *,
    url: str,
    scraped: Dict[str, Any],
    issues: List[Dict[str, Any]],
    fixes: List[Dict[str, Any]],
    seo_score: Dict[str, Any],
    technical: Dict[str, Any],
    performance: Optional[Dict[str, Any]] = None,
    authority: Optional[Dict[str, Any]] = None,
    competitors: Optional[List[Dict[str, Any]]] = None,
    ranking: Optional[Dict[str, Any]] = None,
    competitor_url: Optional[str] = None,
) -> str:
    """Return the Markdown report. Raises on LLM failure (the caller turns it into a message)."""
    data = scraped or {}
    performance = performance or {}
    headings = data.get("headings") if isinstance(data.get("headings"), dict) else {}
    leaks = [i for i in issues if i.get("id") == "security_leak"]
    top_issues = sorted(issues, key=lambda i: -(i.get("penalty") or 0))[:MAX_ISSUES_IN_PROMPT]

    perf_line = (
        f"{performance['performance_score']}/100 · metriche: {json.dumps(performance.get('metrics', {}), ensure_ascii=False)}"
        if isinstance(performance.get("performance_score"), (int, float))
        else f"N/D ({performance.get('error') or 'PageSpeed non disponibile'})"
    )

    context = f"""
# 1. DATI PRINCIPALI
URL: {url}
TITLE: {data.get('title')}
TECH_STACK: {data.get('tech_stack', 'N/D')}
SEO_SCORE: {seo_score.get('score')}/100
SCORE_BY_CATEGORY: {json.dumps(seo_score.get('category_breakdown', {}), ensure_ascii=False)}
PERFORMANCE: {perf_line}
TRUST_SIGNALS: {(authority or {}).get('your_authority', 'N/D')}/100
ISSUES_COUNT: {len(issues)} (critici: {sum(1 for i in issues if i.get('severity') == 'error')})
FIX_COUNT: {len(fixes)}

# 2. TECNICA E SICUREZZA
- HTTPS: {technical.get('technical_flags', {}).get('https', data.get('has_https'))}
- Chiavi segrete esposte: {len(leaks)}
- Compressione: {data.get('compression')}
- Peso pagina: {data.get('page_size_kb')} KB
- Script: {data.get('scripts_count')}
- robots.txt: {technical.get('technical_flags', {}).get('robots_txt_found')} · sitemap: {technical.get('technical_flags', {}).get('sitemap_found')}

# 3. META
- Title: {data.get('title')} (lunghezza {len(data.get('title') or '')})
- Meta description: {data.get('meta_description')} (lunghezza {len(data.get('meta_description') or '')})
- Robots: {data.get('robots')} · Canonical: {data.get('canonical')}
- Lingua: {data.get('html_lang')} · Viewport: {data.get('meta_viewport')} · Favicon: {bool(data.get('favicon'))}

# 4. CONTENUTO E STRUTTURA
- Parole: {data.get('word_count')} · Rapporto testo/HTML: {data.get('text_ratio')}%
- H1: {len(headings.get('h1', []))}
- Heading: {json.dumps(headings, ensure_ascii=False)[:1500]}
- Dati strutturati: {data.get('structured_data_present')}
- Immagini: {data.get('images_count')} · senza ALT: {data.get('missing_alt_count')}

# 5. LINK E SOCIAL
- Link interni: {data.get('links_internal')} · esterni: {data.get('links_external')}
- Twitter card: {json.dumps(data.get('twitter_card', {}), ensure_ascii=False)[:400]}
- Open Graph: {json.dumps(data.get('social_tags', {}), ensure_ascii=False)[:400]}

# 6. PROBLEMI RILEVATI (ordinati per impatto)
{json.dumps(top_issues, ensure_ascii=False, indent=1)}

# 7. FIX PROPOSTI
{json.dumps(fixes[:MAX_FIXES_IN_PROMPT], ensure_ascii=False, indent=1)[:8000]}

# 8. COMPETITOR
Competitor confrontato: {competitor_url or 'nessuno'}
Confronto per metrica:
{_ranking_summary(ranking)}
Competitor individuati: {json.dumps(competitors or [], ensure_ascii=False)[:2000]}
"""

    knowledge = retrieve_seo_knowledge(
        "priorità audit SEO: " + " ".join(str(i.get("description", ""))[:60] for i in top_issues[:5]), n_results=3
    )
    system = SYSTEM_PROMPT + (
        "\n<note_interne>\nBest practice dalla knowledge base: usale per scegliere priorità e soluzioni, "
        "ma NON copiarle né citarle nel report. Il report finisce con la tabella Roadmap.\n"
        f"{knowledge}\n</note_interne>\n"
        if knowledge else ""
    )
    today = datetime.now().strftime("%d/%m/%Y")
    return invoke_text([SystemMessage(content=system), HumanMessage(content=f"Data: {today}\nDati:\n{context}")])
