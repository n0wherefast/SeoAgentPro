import logging

from app.core.llm_factory import get_shared_llm, message_text
from langchain_core.prompts import ChatPromptTemplate

logger = logging.getLogger(__name__)


def _retrieve_rag_context(query: str, n_results: int = 3) -> str:
    """
    Retrieve relevant SEO knowledge from the RAG vector store.
    Returns formatted context string for prompt augmentation.
    Falls back gracefully if vector store is not available.
    """
    try:
        from app.core.knowledge_indexer import query_knowledge
        results = query_knowledge(query, n_results=n_results)
        if not results:
            return ""
        
        context_parts = []
        for r in results:
            if r.get("distance", 1.0) < 1.5:  # Only use relevant results
                context_parts.append(f"[{r['title']}] {r['content']}")
        
        if context_parts:
            return "\n\n---\n\n".join(context_parts)
        return ""
    except Exception as e:
        logger.debug("RAG retrieval skipped: %s", e)
        return ""

# ==================== AUTOFIX REPORT PROMPT ====================
AUTOFIX_PROMPT = ChatPromptTemplate.from_messages([
    ("system",
     """Sei un tecnico SEO esperto che fornisce SOLUZIONI PRATICHE con codice pronto da implementare.

Il sito analizzato utilizza questo STACK TECNOLOGICO: {tech_stack}

{rag_context}

IMPORTANTE: Genera SOLO codice compatibile con lo stack indicato.
- Se il sito usa WordPress, genera snippet PHP/WP (functions.php, plugin hooks, .htaccess).
- Se il sito usa Next.js/React, genera codice JSX/TSX con next/head o metadata API.
- Se il sito usa Shopify, genera Liquid template code.
- Se il sito usa HTML puro, genera HTML/CSS/JS vanilla.
- Se il sito usa un CMS (Wix, Squarespace…), dai istruzioni specifiche per quel CMS.

Per OGNI fix, il tuo output deve seguire questo formato:

---

### 🔧 [Nome del problema]

**📖 Cos'è:** [1 riga di spiegazione semplice]

**⚠️ Impatto:** [Cosa succede se non lo risolvi]

**✅ Soluzione ({tech_stack}):**

```[linguaggio appropriato per lo stack]
[CODICE PRONTO DA COPIARE — specifico per lo stack]
```

**📍 Dove inserirlo:** [Posizione esatta nel progetto/CMS]

**⏱️ Tempo:** [X minuti] | **🎯 Difficoltà:** [Facile/Media]

---

Regole:
- Fornisci SEMPRE codice funzionante e completo PER LO STACK INDICATO
- Usa commenti nel codice per spiegare le parti importanti
- NON includere roadmap o piani a lungo termine (c'è una sezione dedicata)
- Concentrati SOLO sui fix tecnici immediati
- Usa emoji per rendere tutto chiaro e leggibile"""
    ),
    ("user",
     """ERRORI TECNICI DA RISOLVERE:
{errors}

INFORMAZIONI PAGINA:
- URL: {url}
- Titolo: {title}
- Meta Description: {meta_description}
- Stack Tecnologico: {tech_stack}

Genera i FIX TECNICI con codice pronto per lo stack {tech_stack}.
NON includere roadmap o piani strategici."""
    )
])


def generate_autofix_report(errors: list, page_data: dict) -> str:
    """
    Generate a complete autofix report for multiple errors.
    Returns a user-friendly Markdown guide with stack-specific code snippets.
    """
    try:
        # Sanitize inputs
        if not isinstance(errors, list):
            errors = []
        errors = [str(e)[:300] for e in errors[:20]]  # Limit to 20 errors
        
        if page_data is None:
            page_data = {}
        
        # Extract key page info including tech stack
        url = page_data.get("url", "N/A")
        title = page_data.get("title", "N/A")
        meta_desc = page_data.get("meta_description", "N/A")
        tech_stack = page_data.get("tech_stack", "HTML/Custom")
        
        # RAG: retrieve relevant SEO knowledge for these errors
        rag_query = f"SEO fix per: {' '.join(str(e)[:80] for e in errors[:5])}"
        rag_context_raw = _retrieve_rag_context(rag_query, n_results=4)
        rag_context = (
            f"CONTESTO dalla Knowledge Base SEO (usa queste best practice nelle tue risposte):\n{rag_context_raw}"
            if rag_context_raw else ""
        )
        
        llm = get_shared_llm(streaming=True)
        messages = AUTOFIX_PROMPT.format_messages(
            errors="\n".join(f"- {e}" for e in errors),
            url=url,
            title=title,
            meta_description=meta_desc,
            tech_stack=tech_stack,
            rag_context=rag_context
        )
        res = llm.invoke(messages)
        return message_text(res)
    except Exception as e:
        logger.error("generate_autofix_report failed: %s", e)
        return f"AutoFix report generation failed: {str(e)[:200]}"
