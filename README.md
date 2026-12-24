<div align="center">

# 🚀 SEO-Agent

### AI-Powered SEO Audit Platform

**Analisi tecnica · Competitor Intelligence · Report AI · RAG Chat · Real-time Streaming**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o--mini-412991?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com)
[![Anthropic](https://img.shields.io/badge/Anthropic-Claude-CC785C?style=for-the-badge&logo=anthropic&logoColor=white)](https://anthropic.com)
[![Mistral](https://img.shields.io/badge/Mistral-Devstral-5A67D8?style=for-the-badge)](https://mistral.ai)
[![Ollama](https://img.shields.io/badge/Ollama-Llama_3.3-000000?style=for-the-badge)](https://ollama.com)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-RAG-FF6F61?style=for-the-badge)](https://www.trychroma.com)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<br/>

<img src="https://img.shields.io/badge/version-1.0.0-blue?style=flat-square" alt="version" />
<img src="https://img.shields.io/badge/status-active--development-brightgreen?style=flat-square" alt="status" />

</div>

---

## 📖 Panoramica

**SEO-Agent** è una piattaforma open-source full-stack per l'audit SEO professionale, potenziata dall'intelligenza artificiale. Combina scraping web avanzato, 22+ regole di analisi SEO, competitor intelligence e generazione di report AI in un'unica dashboard moderna e interattiva.

Supporta **4 provider LLM** intercambiabili a runtime: **OpenAI** (GPT-4o), **Anthropic** (Claude), **Mistral/Devstral** e **Ollama** (Llama 3.3, modelli locali). Basta selezionare il provider dal selettore nella dashboard.

Progettata per **agenzie SEO**, **freelancer**, **developer** e **marketer**, SEO-Agent trasforma ore di audit manuale in scansioni automatiche in tempo reale con fix tecnici pronti all'uso.

### ✨ Caratteristiche Principali

| Feature | Descrizione |
|---------|-------------|
| ⚡ **Quick Scan** | Analisi SEO rapida (~5s) con score, problemi on-page e metriche tecniche |
| 🔍 **Audit completo** | Tutto il Quick Scan più sitemap, keyword target, fix e contenuti AI, competitor (indicato o trovato in automatico), report con roadmap ed export PDF |
| 📊 **Real-time Streaming** | SSE (Server-Sent Events) per risultati progressivi in tempo reale |
| 🏆 **Competitor Intelligence** | Ranking, radar chart, keyword gap/overlap e clustering automatico |
| 🛠️ **AI Fix Generation** | Fix tecnici con codice pronto, schema markup JSON-LD e content expansion |
| 📋 **Report Professionali** | Export PDF e Markdown con roadmap strategica personalizzata |
| 🧬 **RAG (Retrieval-Augmented Generation)** | Knowledge base SEO + storico scansioni indicizzati in ChromaDB per risposte contestuali |
| 💬 **AI Chat** | Chat interattiva con streaming, memoria conversazionale e contesto multi-livello |
| 🧠 **Multi-LLM** | Supporto OpenAI, Anthropic (Claude), Mistral (Devstral), Ollama (Llama) con switch a runtime |

---

## 🎯 Modalità di Scansione

| | ⚡ Quick | 🔍 Audit completo |
|---|---|---|
| Durata indicativa | ~10 s | 1-4 min |
| Scraping (requests → Playwright per pagine JS) | ✅ | ✅ |
| Regole on-page, sicurezza e check tecnici | ✅ | ✅ |
| Performance (PageSpeed) e segnali di fiducia | ✅ | ✅ |
| Sitemap e keyword target | | ✅ |
| AI: fix strutturati con codice, schema JSON-LD, contenuti | | ✅ |
| Competitor: URL indicato, oppure trovato con Tavily/Serper; ranking, radar, keyword gap, strategia AI | | ✅ |
| Report AI finale con roadmap + export PDF | | ✅ |
| Salvataggio per la AI Chat (RAG) | ✅ | ✅ |

Entrambe le modalità usano **la stessa analisi** ([seo_audit.py](backend/app/modules/seo_audit.py)) e **lo stesso motore di punteggio** ([seo_rules.py](backend/app/modules/seo_rules.py)): ogni categoria parte da 100 e perde le penalità dei suoi problemi, le categorie senza problemi valgono 100 e il punteggio finale è la media pesata. Lo stesso sito ottiene quindi lo stesso score in ogni modalità. Le soglie (title 30-60, description 120-160, almeno 300 parole) sono in [seo_detection_unified.py](backend/app/modules/seo_detection_unified.py) e, per la dashboard, in [seoRules.ts](frontend/seo-dashboard/lib/seoRules.ts).

---

## 🧩 Architettura

```
SEO-Agent/
├── backend/                        # 🐍 FastAPI Backend
│   ├── app/
│   │   ├── main.py                 # Entry point + CORS + routers + startup indexing
│   │   ├── core/                   # LLM Factory, RAG, sicurezza
│   │   │   ├── llm_factory.py      # Multi-provider LLM factory (OpenAI/Anthropic/Mistral/Ollama)
│   │   │   ├── vector_store.py     # ChromaDB singleton + OpenAI Embeddings
│   │   │   ├── knowledge_indexer.py# SEO Knowledge Base indexer + query (34 documenti)
│   │   │   ├── security.py         # API key opzionale per gli endpoint admin
│   │   │   └── async_helpers.py    # Thread pool per keyword extraction
│   │   ├── modules/                # Business logic
│   │   │   ├── scraper.py          # Smart scraping (requests → Playwright) con cache 5 min
│   │   │   ├── seo_detection_unified.py  # Regole on-page (dati estratti dall'HTML)
│   │   │   ├── seo_rules.py        # Motore di punteggio unico per tutte le modalità
│   │   │   ├── seo_technical.py    # Check di rete (robots, sitemap, HTTPS, status, header)
│   │   │   ├── seo_audit.py        # Pipeline unica dei problemi (on-page + sicurezza + tecnica)
│   │   │   ├── graph_tools.py      # SEO extraction, competitor discovery, fix AI strutturati
│   │   │   ├── ai_report_agent.py  # Report finale dell'audit con roadmap
│   │   │   ├── ai_knowledge.py     # Contesto RAG dalla knowledge base SEO
│   │   │   ├── scan_store.py       # Persiste scansioni in ChromaDB per RAG
│   │   │   ├── chat_agent.py       # AI Chat con RAG multi-collection + memory
│   │   │   ├── ai_schema_agent.py  # JSON-LD schema generation
│   │   │   ├── ai_content_expander.py  # AI content optimization
│   │   │   ├── ai_strategy_agent.py# Strategia competitiva AI
│   │   │   ├── authority_engine.py # Authority scoring
│   │   │   └── competitor/         # Competitor module (ranking, radar, keywords, clustering)
│   │   ├── utils/                  # validators + safe_http (anti-SSRF) + helper SSE
│   │   └── routes/                 # API endpoints
│   │       ├── scan.py             # Quick scan
│   │       ├── scan_full.py        # Audit completo (SSE)
│   │       └── chat.py             # AI Chat SSE endpoint
│   ├── chroma_data/                # ChromaDB persistent storage (auto-created)
│   └── requirements.txt
│
├── frontend/seo-dashboard/         # ⚛️ Next.js 16 Frontend
│   ├── app/
│   │   ├── layout.tsx              # Root layout con Sidebar + Header
│   │   ├── page.tsx                # Home dashboard
│   │   ├── quick-scan/             # Quick scan page (SSE streaming)
│   │   ├── full-scan/              # Audit completo (schede Panoramica/Problemi/Fix AI/Competitor/Report)
│   │   ├── knowledge-seo/          # SEO knowledge base / glossario
│   │   ├── chat/                   # AI Chat page (full-screen)
│   │   ├── components/             # Shared components
│   │   │   ├── ChatPanel.tsx       # Chat UI con streaming, markdown, suggestions
│   │   │   ├── LLMSelector.tsx     # Dropdown per switch LLM provider/model a runtime
│   │   │   ├── ai/                 # Sitemap e sezioni AI (schema, contenuti)
│   │   │   ├── audit/              # Fix AI, report, PDF, competitor individuati
│   │   │   └── competitor/         # Competitor charts (Ranking, Radar, Keywords, Strategy)
│   │   └── types/                  # TypeScript type definitions
│   └── lib/api.ts                  # API client + SSE event handlers
│
└── README.md
```

### Flusso Dati (con RAG)

```
[Browser] → [Next.js Frontend] → SSE EventSource → [FastAPI Backend]
                                                         │
                    ┌──────────────────────────────────────┤
                    ▼                                      ▼
             [Smart Scraper]                       [AI Agents (Multi-LLM)]
             requests                              OpenAI / Anthropic /
             → Playwright                          Mistral / Ollama
                    │                          ┌───────────┤───────────┐
                    ▼                          ▼           ▼           ▼
             [SEO Detection]            [Fix Gen]    [Report Gen]  [Chat Agent]
             22+ rules engine           RAG-enhanced  [Roadmap]    RAG + Memory
                    │                    (multi-LLM)  [Strategy]   (multi-LLM)
                    ▼                          │           │           │
             [Scoring Engine]                  └─────┬─────┘     ┌────┘
             weighted by category                    │           │
                    │                          ┌─────▼───────────▼─────┐
                    │                          │   ChromaDB Vector DB   │
                    │                          │  ┌──────────────────┐  │
                    │                          │  │ seo_knowledge    │  │
                    │                          │  │ (34 documenti)   │  │
                    │                          │  ├──────────────────┤  │
                    │                          │  │ scan_results     │  │
                    │                          │  │ (storico scans)  │  │
                    │                          │  └──────────────────┘  │
                    │                          └───────────────────────┘
                    │                                      │
                    └──────────────┬───────────────────────┘
                                   ▼
                        [SSE Stream → Real-time UI]
```

---

## ⚡ Quick Start

### Prerequisiti

- **Python** 3.11+ (testato con 3.13)
- **Node.js** 20+
- Facoltativo: **OpenAI API Key** (o Anthropic / Mistral / Ollama locale) per le funzioni AI. Senza chiavi l'app parte comunque: le scansioni funzionano e le sezioni AI mostrano che il provider non è configurato.

### Windows (PowerShell)

```powershell
.\setup.ps1    # una volta: venv, dipendenze, Playwright Chromium, npm install, crea backend\.env
.\start.ps1    # avvia backend (porta 8000) e frontend (porta 3000) in due finestre
```

Poi aggiungi le tue chiavi in `backend\.env` (vedi [backend/.env.example](backend/.env.example)).

### Manuale (qualsiasi OS)

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
python -m playwright install chromium
cp .env.example .env               # poi inserisci le API key
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Frontend (secondo terminale)
cd frontend/seo-dashboard
npm install
cp .env.example .env.local         # NEXT_PUBLIC_API_BASE=http://127.0.0.1:8000/api
npm run dev
```

Apri **[http://localhost:3000](http://localhost:3000)**. Documentazione API interattiva: **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)**.

### Variabili d'ambiente principali

| Variabile | Uso |
|---|---|
| `LLM_PROVIDER`, `LLM_MODEL` | Provider iniziale (`anthropic`, `openai`, `google`, `omniroute`, `mistral`, `ollama`) e modello. Si cambiano anche dalla pagina **Impostazioni** |
| `OPENAI_API_KEY` | LLM OpenAI ed embedding per RAG/Chat (preferiti se presenti) |
| `EMBEDDING_PROVIDER` | `auto` (default), `openai`, `google`, `local` |
| `LLM_MAX_TOKENS` | Limite di output per **tutti** i provider (default 4096; i modelli "reasoning" ricevono un budget maggiore) |
| `AI_CACHE_TTL_HOURS` | Le risposte AI per lo stesso prompt e modello vengono riutilizzate per N ore (default 24, `0` = disattiva) |
| `APP_DATA_DIR` | Cartella dati utente (impostazioni, cache AI, cronologia chat, database vettoriale). Default come sopra, fuori dal progetto |
| `CHROMA_PERSIST_DIR` | Posizione del database ChromaDB (default `<cartella dati utente>/chroma_data`; un vecchio `backend/chroma_data` viene spostato lì in automatico) |
| `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `OMNIROUTE_API_KEY`, `MISTRAL_API_KEY`, `OLLAMA_BASE_URL` | Altri provider (alternativa alla pagina Impostazioni) |
| `LLM_SETTINGS_PATH` | File dove la pagina Impostazioni salva le chiavi. Default fuori dal progetto: `%LOCALAPPDATA%\SeoAgentPro\llm_settings.json` (Windows), `~/Library/Application Support/SeoAgentPro` (macOS), `~/.config/seo-agent-pro` (Linux) |
| `TAVILY_API_KEY`, `SERPER_API_KEY` | Ricerca automatica dei competitor nell'audit completo |
| `PAGESPEED_API_KEY` | Google PageSpeed (si può anche inserire in Impostazioni → Servizi; senza chiave la quota condivisa è quasi sempre esaurita) |
| `ADMIN_API_KEY` | Se impostata, impostazioni AI e upload PDF richiedono l'header `X-API-Key`. Se non impostata, sono consentiti **solo dal computer del backend** (localhost) |
| `RATE_LIMIT_PER_MINUTE`, `CORS_ORIGINS` | Limite richieste per IP, origini frontend ammesse |

### Impostazioni AI (provider e API key)

Dalla pagina **Impostazioni** (`/settings`) puoi scegliere il provider AI e inserire la tua API key senza toccare file `.env`.
Preset inclusi: **Claude (Anthropic)**, **OpenAI**, **Google Gemini**, **OmniRoute** (gateway OpenAI-compatibile, default `http://localhost:20128/v1`), più Mistral e Ollama.
Ogni scheda offre: salvataggio chiave, modello (anche personalizzato), test della connessione, caricamento dei modelli (OmniRoute) e attivazione.

- Le chiavi sono salvate sul computer del backend, **fuori dalla cartella del progetto** (così non finiscono in git né in OneDrive/Dropbox), in chiaro e mai rimandate al browser. Un vecchio `backend/data/llm_settings.json` viene spostato lì automaticamente. Una chiave salvata ha priorità su quella in `.env`.
- Tieni il `.env` con le chiavi fuori da cartelle sincronizzate, oppure usa solo la pagina Impostazioni.
- La configurazione è **condivisa** da tutti gli utenti dell'istanza. Senza `ADMIN_API_KEY` si modifica solo da localhost (le richieste via reverse proxy contano come remote): per gestirla da un altro dispositivo imposta `ADMIN_API_KEY`.
- **RAG/Chat funzionano con ogni provider.** Gli embedding sono indipendenti dal provider di chat: OpenAI se c'è una chiave OpenAI, altrimenti Google, altrimenti un embedder **locale offline** (senza chiavi né rete, più lessicale che semantico). Si può forzare con `EMBEDDING_PROVIDER=openai|google|local`. Ogni embedder usa collezioni Chroma separate: cambiandolo, scansioni e PDF indicizzati con il precedente non sono più consultabili (la knowledge base SEO si reindicizza da sola).
- Il provider `lmstudio` è stato rimosso: usa OmniRoute (o qualsiasi endpoint OpenAI-compatibile).

### Dati locali, cache e sicurezza

- **Cache AI:** rifare la scansione della stessa pagina con lo stesso modello non ripaga gli stessi report (vedi `AI_CACHE_TTL_HOURS`).
- **Database vettoriale (scansioni, PDF, knowledge base):** fuori dal progetto, nella cartella dati utente, così i testi indicizzati non finiscono in OneDrive né vicino a git.
- **Cronologia AI Chat:** salvata in SQLite (`seo_agent.db` nella cartella dati utente), sopravvive ai riavvii; le conversazioni inattive da oltre 30 giorni vengono eliminate.
- **Istanza singola:** scansioni, PDF caricati e configurazione sono condivisi da chi usa la stessa istanza. Non è un'app multi-utente.
- **Contenuti dei siti analizzati:** vengono passati all'AI come dati non fidati (avviso anti prompt-injection nei prompt, contesto RAG delimitato). È una mitigazione, non una garanzia: rileggi sempre i report.
- **Richieste in uscita:** solo verso indirizzi pubblici, controllando anche l'IP effettivamente connesso (protezione da DNS rebinding); download limitati (HTML 5 MB, sitemap 10 MB) e sitemap lette con `defusedxml`.

### Test e controlli

```bash
cd backend && python -m pytest tests          # 105 test: sicurezza, impostazioni LLM, cache AI, chat, stream, punteggio, ranking
cd frontend/seo-dashboard && npm run lint && npm run typecheck && npm run build
```

La CI GitHub Actions (`.github/workflows/ci.yml`) esegue gli stessi controlli a ogni push e pull request, più `npm audit` e `pip-audit`.

---

## 🔌 API Endpoints

| Endpoint | Metodo | Tipo | Descrizione |
|----------|--------|------|-------------|
| `/api/health` | GET | JSON | Health check del server (include stato RAG e LLM provider attivo) |
| `/api/llm/config` | GET | JSON | Provider/modello attivo e preset (le chiavi non vengono mai restituite, solo `••••ultime4`) |
| `/api/llm/config` | POST | JSON | Imposta il provider attivo (admin: `X-API-Key` se `ADMIN_API_KEY` è impostata, altrimenti solo localhost) |
| `/api/llm/providers/{id}` | PUT | JSON | Salva API key, base URL e modello di un provider (admin) |
| `/api/llm/providers/{id}/test` | POST | JSON | Prova la connessione con un prompt minimo (admin) |
| `/api/llm/providers/{id}/models` | POST | JSON | Elenca i modelli del provider (OpenAI-compatibili, es. OmniRoute) (admin) |
| `/api/quick-scan?url=...` | GET | SSE Stream | Scansione rapida con streaming |
| `/api/scan-full/stream?url=...&competitor_url=...&keywords=...&auto_competitors=0-5` | GET | SSE Stream | Audit completo; senza `competitor_url`, `auto_competitors` cerca i competitor in automatico |
| `/api/llm/services/pagespeed` | PUT | JSON | Salva o rimuove la chiave PageSpeed |
| `/api/chat` | POST | SSE Stream | **AI Chat con RAG** — streaming token-by-token |
| `/api/chat/history?conversation_id=...` | GET | JSON | Cronologia conversazione |
| `/api/chat/clear` | POST | JSON | Cancella cronologia conversazione |
| `/api/chat/scans` | GET | JSON | Scansioni recenti salvate per la chat |
| `/api/chat/upload-pdf` | POST | JSON | Indicizza un PDF per la chat (richiede `X-API-Key` se configurata) |
| `/api/chat/documents` | GET | JSON | PDF caricati |

---

## 🛠️ Stack Tecnologico

### Backend
| Tecnologia | Ruolo |
|-----------|-------|
| **FastAPI** | Web framework + SSE streaming |
| **LangChain** + **Multi-LLM** | AI agents, fix generation, report (OpenAI/Anthropic/Mistral/Ollama) |
| **ChromaDB** | Vector database persistente per RAG |
| **OpenAI Embeddings** | text-embedding-3-small per retrieval |
| **BeautifulSoup** + **lxml** | HTML parsing e scraping |
| **Playwright** | Browser-based scraping (JS rendering) |
| **scikit-learn** | TF-IDF keyword clustering |
| **Tavily Search** | Competitor discovery |

### Frontend
| Tecnologia | Ruolo |
|-----------|-------|
| **Next.js 16** (App Router) | Framework React con SSR |
| **React 19** | UI library |
| **TypeScript 5** | Type safety |
| **Tailwind CSS 4** | Styling utility-first |
| **Recharts** | Grafici (radar, bar, progress) |
| **react-markdown** | Rendering report Markdown |
| **html2pdf.js** | Export PDF client-side |

---

## 📊 Cosa Analizza SEO-Agent

### 22+ Regole SEO Implementate

| Categoria | Checks |
|-----------|--------|
| **Meta & Title** | Title (missing/short/long), Meta description (missing/short/long), Meta robots |
| **Content** | H1 (missing/multiple/mismatch), Heading hierarchy, Content length, Keyword density |
| **Technical** | HTTPS, Canonical, Robots.txt, Sitemap.xml, Viewport, Lang attribute |
| **Images** | ALT text missing |
| **Social** | Open Graph tags, Twitter Card |
| **Links** | Internal links count (www e sottodominio principale considerati interni) |
| **Performance** | PageSpeed score + Core Web Vitals, Page size, Compression (gzip/br) |
| **Security** | API key exposure, Mixed content, Security headers |
| **Schema** | JSON-LD structured data |

### AI-Powered Reports

| Report | Contenuto |
|--------|-----------|
| 🔧 **AutoFix** | Fix tecnici con codice pronto da implementare |
| 🏷️ **Schema Markup** | JSON-LD generato + guida implementazione |
| 📝 **Content Expansion** | Contenuto SEO-optimized con keyword integration |
| 📋 **Roadmap** | Piano d'azione con priorità e timeline |
| ⚔️ **Strategy** | Strategia competitiva con action plan |
| 📊 **Full Report** | Audit Markdown completo generato da LLM |

---

## 🗺️ Roadmap

- [x] Quick Scan con SSE streaming
- [x] Audit completo con competitor (manuale o automatico), keywords, fix AI, report e PDF
- [x] PDF export client-side
- [x] SEO Knowledge Base
- [x] **RAG Phase 1**: Knowledge Base indicizzata in ChromaDB + context augmentation su AI fixes
- [x] **RAG Phase 2**: Storico scansioni in ChromaDB + AI Chat con retrieval multi-collection
- [x] **AI Chat**: Chat interattiva con streaming, memoria conversazionale e suggerimenti
- [x] **Multi-LLM Provider**: Supporto OpenAI, Anthropic (Claude), Mistral (Devstral), Ollama (Llama) con switch a runtime dalla dashboard
- [ ] Dashboard storica con trend scansioni
- [ ] Multi-page crawl (intero sito)
- [ ] Scan scheduling (cron)
- [ ] User accounts e autenticazione
- [ ] API versioning (v1)
- [ ] Integrazione Google Search Console
- [ ] Docker containerizzazione
- [ ] Multi-lingua (i18n)
- [ ] PWA per accesso mobile

---

## � RAG Architecture (Retrieval-Augmented Generation)

SEO-Agent utilizza un sistema RAG a due livelli per potenziare la qualità delle risposte AI:

### Phase 1 — Knowledge Base RAG
- **34 documenti SEO** indicizzati in ChromaDB (fondamenti, tecnica, contenuti, performance, sicurezza, strategie avanzate, strumenti)
- **Indicizzazione automatica** all'avvio del server 
- **Context augmentation** sui prompt di AI AutoFix e Fix Suggestions
- **Embeddings**: OpenAI `text-embedding-3-small` 

### Phase 2 — Scan History RAG + AI Chat
- **Ogni scansione** viene persistita in ChromaDB con sezioni granulari (overview, errors, technical, performance, authority, autofix, roadmap)
- **AI Chat** con retrieval multi-collection: interroga sia la knowledge base che lo storico scansioni
- **3 livelli di contesto**: dati scan corrente → knowledge base → storico scansioni
- **Memoria conversazionale** per follow-up coerenti (ultime 20 interazioni)
- **Streaming token-by-token** per esperienza chat in tempo reale

### Come funziona

```
[User Question] → [Embed Query] → [ChromaDB Query]
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
            [seo_knowledge]     [scan_results]     [conversation]
            34 documenti        storico scans       memoria chat
                    │                   │                   │
                    └───────────────────┼───────────────────┘
                                        ▼
                              [Augmented Prompt]
                                        ▼
                              [GPT-4o-mini + RAG]
                                        ▼
                              [Streaming Response]
```

---

## �🤝 Contribuire

I contributi sono benvenuti! Ecco come partecipare:

1. **Fork** il repository
2. Crea un **branch** per la feature (`git checkout -b feature/nuova-feature`)
3. **Committa** le modifiche (`git commit -m 'Add: nuova feature'`)
4. **Pusha** il branch (`git push origin feature/nuova-feature`)
5. Apri una **Pull Request**


---

##  Strumenti utilizzati 

- [FastAPI](https://fastapi.tiangolo.com) — Web framework Python ad alte prestazioni
- [Next.js](https://nextjs.org) — Framework React per la produzione
- [LangChain](https://langchain.com) — Framework per applicazioni LLM
- [OpenAI](https://openai.com) — Modelli GPT per generazione intelligente
- [Tailwind CSS](https://tailwindcss.com) — Framework CSS utility-first
- [Recharts](https://recharts.org) — Libreria grafici React

---







