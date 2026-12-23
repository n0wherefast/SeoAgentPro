export interface KnowledgeItem {
  title: string;
  description: string;
  details: string;
  icon: string;
  category: "fundamentals" | "technical" | "content" | "performance" | "security" | "advanced" | "tools";
}

export interface KnowledgeCategory {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export const CATEGORIES: KnowledgeCategory[] = [
  { id: "fundamentals", label: "Fondamenti SEO", icon: "📘", color: "emerald" },
  { id: "technical", label: "SEO Tecnica", icon: "⚙️", color: "cyan" },
  { id: "content", label: "Contenuti & On-Page", icon: "📝", color: "violet" },
  { id: "performance", label: "Performance & Core Web Vitals", icon: "⚡", color: "amber" },
  { id: "security", label: "Sicurezza", icon: "🔐", color: "rose" },
  { id: "advanced", label: "Strategie Avanzate", icon: "🎯", color: "indigo" },
  { id: "tools", label: "Strumenti & Metriche", icon: "🛠️", color: "slate" },
];

export const SEO_KNOWLEDGE: KnowledgeItem[] = [
  // ── FUNDAMENTALS ──
  {
    title: "SEO (Search Engine Optimization)",
    description: "Insieme di tecniche per aumentare visibilità e traffico organico dai motori di ricerca.",
    details: "La SEO comprende tre pilastri principali: Technical SEO (struttura e performance del sito), On-Page SEO (contenuti e ottimizzazione delle pagine) e Off-Page SEO (backlink e autorità esterna). Una strategia SEO efficace integra tutti e tre per massimizzare il posizionamento organico.",
    icon: "🔍",
    category: "fundamentals",
  },
  {
    title: "SERP (Search Engine Results Page)",
    description: "La pagina dei risultati restituiti da un motore di ricerca per una query.",
    details: "Le SERP moderne includono risultati organici, annunci a pagamento (PPC), featured snippet, knowledge panel, People Also Ask, local pack e image carousel. Comprendere la composizione della SERP per le proprie keyword è fondamentale per scegliere la strategia di ottimizzazione corretta.",
    icon: "📄",
    category: "fundamentals",
  },
  {
    title: "Keyword Research",
    description: "Processo di identificazione delle parole chiave che gli utenti cercano nel tuo settore.",
    details: "La keyword research analizza volume di ricerca, difficulty, intent (informazionale, navigazionale, transazionale, commerciale) e competitività. Strumenti come Ahrefs, SEMrush e Google Keyword Planner aiutano a trovare keyword a coda lunga (long-tail) con alto potenziale di conversione e bassa competizione.",
    icon: "🔑",
    category: "fundamentals",
  },
  {
    title: "Backlink & Link Building",
    description: "Link provenienti da altri siti che aumentano l'autorevolezza del tuo dominio.",
    details: "I backlink sono uno dei fattori di ranking più importanti. La qualità conta più della quantità: un link da un sito autorevole e pertinente vale più di centinaia di link da siti di bassa qualità. Strategie efficaci: guest posting, digital PR, broken link building, content linkabile (infografiche, studi, tool gratuiti).",
    icon: "🔗",
    category: "fundamentals",
  },
  {
    title: "Crawling & Indexing",
    description: "Come i motori di ricerca scoprono e catalogano le pagine del tuo sito.",
    details: "I crawler (Googlebot, Bingbot) seguono i link per scoprire pagine nuove. Dopo il crawling, il contenuto viene analizzato e inserito nell'indice. Problemi comuni: pagine orfane non linkate, crawl budget sprecato su URL irrilevanti, contenuti duplicati che confondono l'indice. Usa Google Search Console per monitorare lo stato di indicizzazione.",
    icon: "🕷️",
    category: "fundamentals",
  },

  // ── TECHNICAL ──
  {
    title: "Robots.txt",
    description: "File che comunica ai crawler quali sezioni del sito possono essere scansionate.",
    details: "Posizionato nella root del dominio (/robots.txt), utilizza direttive User-agent, Disallow, Allow e Sitemap. Errori comuni: bloccare accidentalmente risorse CSS/JS necessarie per il rendering, o bloccare intere sezioni con contenuto indicizzabile. Non è un meccanismo di sicurezza — le direttive sono advisory, non enforcement.",
    icon: "🤖",
    category: "technical",
  },
  {
    title: "Sitemap XML",
    description: "File che elenca le pagine del sito per aiutare i motori di ricerca a indicizzarle.",
    details: "La sitemap XML include URL, data di ultima modifica (lastmod), frequenza di cambio (changefreq) e priorità. Per siti grandi, si usano sitemap index che raggruppano più sitemap (max 50.000 URL o 50MB per file). Sitemap dinamiche generate dal CMS sono preferibili a quelle statiche. Sempre referenziata nel robots.txt.",
    icon: "🗺️",
    category: "technical",
  },
  {
    title: "Canonical Tag",
    description: "Tag che indica l'URL preferito di una pagina per evitare contenuto duplicato.",
    details: "Il tag <link rel=\"canonical\" href=\"...\"> va nell'<head> di ogni pagina. Risolve problemi di URL con parametri, varianti HTTP/HTTPS, www/non-www, e paginazione. Self-referencing canonical (che punta a se stesso) è una best practice. I motori di ricerca possono ignorare il canonical se lo ritengono errato.",
    icon: "🏷️",
    category: "technical",
  },
  {
    title: "Structured Data (Schema.org)",
    description: "Dati strutturati JSON-LD che aiutano i motori di ricerca a comprendere il contenuto.",
    details: "Lo schema markup abilita i rich snippet in SERP: stelle delle recensioni, prezzi, FAQ, breadcrumb, ricette, eventi. Il formato JSON-LD è preferito da Google rispetto a microdata o RDFa. Tipi comuni: Article, Product, FAQPage, Organization, BreadcrumbList, LocalBusiness. Valida con il Rich Results Test di Google.",
    icon: "📊",
    category: "technical",
  },
  {
    title: "Hreflang Tag",
    description: "Attributo che indica la lingua e il target geografico di una pagina.",
    details: "Essenziale per siti multilingua/multiregione. Implementabile via HTML <link>, HTTP header o sitemap. Ogni pagina deve avere un hreflang self-referencing e reciproco (A punta a B e B punta ad A). Il valore x-default indica la versione fallback. Errori di implementazione sono tra i più comuni nella SEO internazionale.",
    icon: "🌍",
    category: "technical",
  },
  {
    title: "Redirect 301 vs 302",
    description: "Redirect permanenti e temporanei e il loro impatto sul SEO.",
    details: "301 (permanente) trasferisce ~90-99% del link equity alla nuova URL. 302 (temporaneo) non trasferisce link equity e indica che l'URL originale tornerà attiva. Usa 301 per migrazioni, cambio dominio, consolidamento URL. Evita catene di redirect (A→B→C) e loop. I redirect lato server (.htaccess, nginx) sono preferibili a quelli JavaScript.",
    icon: "↪️",
    category: "technical",
  },

  // ── CONTENT & ON-PAGE ──
  {
    title: "Meta Title & Description",
    description: "Tag HTML fondamentali che descrivono la pagina in SERP e ai motori di ricerca.",
    details: "Il title tag (50-60 caratteri) è il fattore on-page più importante: deve includere la keyword target, essere unico per ogni pagina e invogliare il click. La meta description (150-160 caratteri) non è un fattore di ranking diretto ma influenza il CTR. Google può riscrivere la description se la ritiene non pertinente alla query.",
    icon: "🏷️",
    category: "content",
  },
  {
    title: "Heading Structure (H1-H6)",
    description: "Struttura gerarchica dei titoli per semantica e indicizzazione.",
    details: "L'H1 dovrebbe essere unico per pagina e contenere la keyword principale. Gli H2 suddividono i temi principali, H3 i sottotemi. Una struttura logica aiuta sia gli utenti (scansionabilità) sia i crawler (comprensione tematica). Non saltare livelli (es. da H2 a H4). L'H1 deve riflettere il topic principale della pagina, non necessariamente il title tag.",
    icon: "📑",
    category: "content",
  },
  {
    title: "Image Optimization & ALT Text",
    description: "Ottimizzazione delle immagini per performance e accessibilità SEO.",
    details: "L'attributo alt descrive l'immagine per screen reader e crawler. Usa formati moderni (WebP, AVIF) per ridurre il peso. Il lazy loading (loading=\"lazy\") migliora la performance. Dimensioni esplicite (width/height) prevengono il CLS. Il nome del file dovrebbe essere descrittivo (scarpe-running-nike.webp, non IMG_001.jpg).",
    icon: "🖼️",
    category: "content",
  },
  {
    title: "Internal Linking",
    description: "Strategia di collegamenti tra le pagine del tuo sito per distribuire autorità.",
    details: "I link interni distribuiscono PageRank, stabiliscono la gerarchia del sito e aiutano il crawling. Usa anchor text descrittivi (non 'clicca qui'). Le pagine pillar dovrebbero ricevere più link interni. La regola dei 3 click: ogni pagina dovrebbe essere raggiungibile in max 3 click dalla homepage. Monitora le pagine orfane (senza link interni).",
    icon: "🔀",
    category: "content",
  },
  {
    title: "E-E-A-T (Experience, Expertise, Authoritativeness, Trust)",
    description: "Framework di Google per valutare la qualità e affidabilità dei contenuti.",
    details: "Introdotto nelle Quality Rater Guidelines, E-E-A-T è particolarmente importante per contenuti YMYL (Your Money, Your Life: salute, finanza, legale). Dimostra esperienza diretta, mostra le credenziali degli autori, ottieni citazioni da fonti autorevoli e mantieni il sito sicuro (HTTPS). Non è un fattore di ranking diretto ma influenza la valutazione complessiva.",
    icon: "✅",
    category: "content",
  },
  {
    title: "Open Graph & Twitter Cards",
    description: "Meta tag che controllano l'aspetto dei link condivisi sui social network.",
    details: "I tag Open Graph (og:title, og:description, og:image, og:type) ottimizzano la preview su Facebook, LinkedIn e altri social. Le Twitter Cards (twitter:card, twitter:title, twitter:image) fanno lo stesso per Twitter/X. Un'immagine OG di 1200x630px è il formato consigliato. Questi tag non influenzano direttamente il ranking ma migliorano il CTR dai social.",
    icon: "📱",
    category: "content",
  },

  // ── PERFORMANCE ──
  {
    title: "Core Web Vitals",
    description: "Metriche chiave di esperienza utente usate come fattore di ranking da Google.",
    details: "Le tre metriche principali: LCP (Largest Contentful Paint, target < 2.5s), INP (Interaction to Next Paint, target < 200ms, ha sostituito FID nel 2024), CLS (Cumulative Layout Shift, target < 0.1). Misurabili con Lighthouse, PageSpeed Insights, Chrome UX Report. Dal 2021 sono un fattore di ranking confermato da Google.",
    icon: "📈",
    category: "performance",
  },
  {
    title: "LCP (Largest Contentful Paint)",
    description: "Tempo di rendering dell'elemento più grande visibile nella viewport.",
    details: "Misura la velocità percepita di caricamento. Target: < 2.5 secondi. Elementi che influenzano LCP: immagini hero, video, blocchi di testo grandi. Ottimizzazioni: preload delle risorse critiche, CDN per immagini, formati moderni (WebP/AVIF), server-side rendering, riduzione del TTFB, eliminazione di render-blocking resources.",
    icon: "⏱️",
    category: "performance",
  },
  {
    title: "CLS (Cumulative Layout Shift)",
    description: "Misura della stabilità visiva durante il caricamento.",
    details: "Target: < 0.1. Cause comuni: immagini senza dimensioni esplicite, ad/embed che si caricano in ritardo, font web che causano FOIT/FOUT, contenuto iniettato dinamicamente sopra il fold. Fix: specifica sempre width/height per media, usa font-display: swap, riserva spazio per elementi dinamici con min-height o aspect-ratio.",
    icon: "📐",
    category: "performance",
  },
  {
    title: "TTFB (Time To First Byte)",
    description: "Tempo impiegato dal server per rispondere alla richiesta iniziale.",
    details: "Target: < 800ms. Un TTFB alto indica problemi di server, database lento, o mancanza di caching. Ottimizzazioni: CDN (Cloudflare, Fastly), server caching (Redis, Varnish), database query optimization, HTTP/2 o HTTP/3, pre-rendering/ISR per siti statici. Google considera il TTFB come metrica complementare ai Core Web Vitals.",
    icon: "🏎️",
    category: "performance",
  },
  {
    title: "Compressione (Gzip / Brotli)",
    description: "Riduce il peso delle risorse trasferite dal server.",
    details: "Brotli offre ~15-20% di compressione in più rispetto a Gzip, ed è supportato da tutti i browser moderni. Comprimi HTML, CSS, JS, SVG e JSON. Non comprimere immagini (già compresse), font WOFF2 (già compressi internamente). Configura sul server web (nginx: brotli on; Apache: mod_brotli). Verifica con curl -H 'Accept-Encoding: br'.",
    icon: "📦",
    category: "performance",
  },

  // ── SECURITY ──
  {
    title: "HTTPS / SSL-TLS",
    description: "Crittografia del sito. Requisito obbligatorio per SEO e sicurezza.",
    details: "HTTPS è un fattore di ranking confermato da Google dal 2014. Tutti i siti dovrebbero usare HTTPS con certificato valido (Let's Encrypt è gratuito). Verifica: nessun mixed content (risorse HTTP su pagine HTTPS), redirect 301 da HTTP a HTTPS, HSTS header attivo. I browser moderni segnalano i siti HTTP come 'Non sicuro'.",
    icon: "🔒",
    category: "security",
  },
  {
    title: "Security Headers",
    description: "Intestazioni HTTP che migliorano la sicurezza del sito.",
    details: "Header essenziali: Content-Security-Policy (previene XSS), Strict-Transport-Security (forza HTTPS), X-Content-Type-Options: nosniff, X-Frame-Options (previene clickjacking), Referrer-Policy, Permissions-Policy. Testa i tuoi header su securityheaders.com. Implementa gradualmente partendo da report-only mode per CSP.",
    icon: "🛡️",
    category: "security",
  },
  {
    title: "Mixed Content",
    description: "Risorse HTTP caricate su pagine HTTPS che compromettono la sicurezza.",
    details: "Il mixed content si verifica quando una pagina HTTPS carica risorse (immagini, script, CSS, iframe) via HTTP. I browser bloccano il mixed content attivo (script, iframe) e segnalano quello passivo (immagini). Fix: aggiorna tutti gli URL a HTTPS, usa protocol-relative URL (//example.com) o URL relativi. Content-Security-Policy: upgrade-insecure-requests può aiutare nella transizione.",
    icon: "⚠️",
    category: "security",
  },

  // ── ADVANCED ──
  {
    title: "Competitor Analysis",
    description: "Analisi dei concorrenti per individuare gap di contenuto e strategie vincenti.",
    details: "Una competitor analysis completa include: keyword gap (keyword che il competitor ha e tu no), content gap (temi non coperti), backlink gap (siti che linkano il competitor ma non te), analisi SERP feature ownership, confronto di autorità di dominio. Usa i dati per definire priorità: colmare i gap più redditizi prima.",
    icon: "⚔️",
    category: "advanced",
  },
  {
    title: "Topic Clustering & Pillar Pages",
    description: "Strategia di organizzazione dei contenuti per massimizzare l'autorità tematica.",
    details: "Una pillar page copre un argomento ampio e linka a cluster di pagine specifiche (es. Pillar: 'SEO Guide' → Cluster: 'Keyword Research', 'Link Building', 'Technical SEO'). Ogni cluster page linka indietro alla pillar. Questo modello aiuta Google a capire la relazione tra contenuti e aumenta l'autorità topica complessiva del sito.",
    icon: "🏗️",
    category: "advanced",
  },
  {
    title: "SEO per JavaScript (SPA/CSR)",
    description: "Sfide e soluzioni SEO per siti basati su framework JavaScript.",
    details: "Google esegue JavaScript ma con ritardo (wave di indicizzazione). Problemi: contenuto non renderizzato, link dinamici non crawlabili, meta tag iniettati lato client. Soluzioni: Server-Side Rendering (SSR), Static Site Generation (SSG), Incremental Static Regeneration (ISR), dynamic rendering per bot. Framework come Next.js e Nuxt risolvono nativamente molti di questi problemi.",
    icon: "⚛️",
    category: "advanced",
  },
  {
    title: "SEO Internazionale",
    description: "Strategie per posizionare un sito in più paesi e lingue.",
    details: "Strutture URL: ccTLD (example.it), subdomain (it.example.com), subfolder (example.com/it/). Implementa hreflang correttamente, usa Google Search Console per il targeting geografico, crea contenuti localizzati (non solo tradotti), gestisci il duplicate content tra versioni linguistiche. La subfolder è generalmente il miglior compromesso costo/beneficio.",
    icon: "🌐",
    category: "advanced",
  },
  {
    title: "Log File Analysis",
    description: "Analisi dei log del server per capire come Googlebot interagisce con il sito.",
    details: "I log del server mostrano esattamente quali URL Googlebot crawla, con quale frequenza e quali status code riceve. Permette di identificare: crawl budget sprecato su pagine inutili, pagine importanti mai crawlate, errori 5xx che bloccano il crawling, pagine con redirect inutili. Tool: Screaming Frog Log Analyzer, Oncrawl.",
    icon: "📋",
    category: "advanced",
  },

  // ── TOOLS ──
  {
    title: "PageSpeed Insights / Lighthouse",
    description: "Strumenti per misurare performance e suggerire ottimizzazioni.",
    details: "Lighthouse (integrato in Chrome DevTools) misura Performance, Accessibility, Best Practices, SEO e PWA. PageSpeed Insights combina dati di laboratorio (Lighthouse) con dati reali (CrUX). Lo score 0-100 è calcolato pesando le metriche: LCP (25%), TBT (30%), CLS (25%), FCP (10%), Speed Index (10%). Punta a uno score > 90 per tutte le categorie.",
    icon: "🏎️",
    category: "tools",
  },
  {
    title: "Google Search Console",
    description: "Strumento gratuito di Google per monitorare la presenza del sito nei risultati di ricerca.",
    details: "Funzionalità chiave: report sulle performance (click, impressioni, CTR, posizione media per query), copertura dell'indice (errori, avvisi, pagine valide), ispezione URL, sitemap submission, Core Web Vitals report, link report (interni ed esterni), azioni manuali. Integra con Google Analytics per il quadro completo.",
    icon: "📊",
    category: "tools",
  },
  {
    title: "SEO Scoring & Audit",
    description: "Valutazione automatizzata della qualità SEO di una pagina.",
    details: "Un audit SEO sistematico verifica: meta tag (title, description, robots), struttura heading, immagini (alt, dimensioni, formato), link (interni, esterni, broken), performance (Core Web Vitals), sicurezza (HTTPS, headers), structured data, mobile-friendliness. SEO Agent Pro automatizza questo processo con scoring pesato per categoria e priorità.",
    icon: "✅",
    category: "tools",
  },
  {
    title: "AI Autofix & Code Generation",
    description: "Suggerimenti e fix generati da AI per correggere problemi SEO.",
    details: "I modelli LLM (GPT-4, Claude) possono generare snippet di codice specifici per lo stack tecnologico del sito: meta tag HTML, schema JSON-LD, configurazioni .htaccess, componenti React con next/head, funzioni PHP per WordPress. SEO Agent Pro rileva automaticamente lo stack (Next.js, WordPress, Shopify, ecc.) e genera codice compatibile.",
    icon: "🤖",
    category: "tools",
  },
];

export default SEO_KNOWLEDGE;
