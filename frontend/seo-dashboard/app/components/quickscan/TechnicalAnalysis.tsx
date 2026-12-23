"use client";

import { useState } from "react";

interface TechnicalFlags {
  has_https?: boolean;
  has_robots_txt?: boolean;
  has_sitemap?: boolean;
  has_canonical?: boolean;
  has_viewport?: boolean;
  has_favicon?: boolean;
  has_opengraph?: boolean;
  has_twitter_card?: boolean;
  has_schema?: boolean;
  has_compression?: boolean;
  security_headers?: Record<string, boolean>;
  [key: string]: any;
}

interface TechnicalError {
  id: string;
  severity: "error" | "warning" | "notice" | "info";
  description: string;
  suggested_fix: string;
  penalty: number;
  difficulty: string;
  snippet_code?: string;
}

interface ImageData {
  alt?: string;
  src?: string;
}

interface Props {
  technicalFlags?: TechnicalFlags;
  errors?: TechnicalError[];
  images?: ImageData[];
}

export function TechnicalAnalysis({ technicalFlags, errors, images }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [expandedProblems, setExpandedProblems] = useState<Set<number>>(new Set());
  const [expandedChecks, setExpandedChecks] = useState<Set<string>>(new Set());
  const [showAllChecks, setShowAllChecks] = useState(false);
  const [showImages, setShowImages] = useState(false);

  // DEBUG LOG: mostra i technicalFlags ricevuti per investigare discrepanze (rimuovere in produzione)

  // Normalizza errors
  const errorList: TechnicalError[] = Array.isArray(errors) 
    ? errors 
    : (errors as any)?.errors 
      ? (errors as any).errors 
      : [];

  // Se non ci sono dati, non mostrare nulla
  if (!technicalFlags && errorList.length === 0 && (!images || images.length === 0)) return null;

  // Statistiche immagini
  const imageCount = images?.length || 0;
  const imagesWithAlt = images?.filter(img => img.alt && img.alt.trim()).length || 0;
  const imagesMissingAlt = imageCount - imagesWithAlt;
  const altPercentage = imageCount > 0 ? Math.round((imagesWithAlt / imageCount) * 100) : 100;

  const toggleProblem = (idx: number) => {
    const newSet = new Set(expandedProblems);
    if (newSet.has(idx)) {
      newSet.delete(idx);
    } else {
      newSet.add(idx);
    }
    setExpandedProblems(newSet);
  };

  const toggleCheck = (key: string) => {
    const newSet = new Set(expandedChecks);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setExpandedChecks(newSet);
  };

  // Configurazioni da controllare con suggerimenti
  const configChecks = [
    { 
      key: "has_https", 
      label: "HTTPS", 
      icon: "🔒", 
      critical: true,
      tip: "Installa un certificato SSL sul tuo server. Molti hosting offrono certificati gratuiti con Let's Encrypt. Contatta il tuo provider o usa Cloudflare per HTTPS gratuito."
    },
    { 
      key: "has_robots_txt", 
      label: "Robots.txt", 
      icon: "🤖", 
      critical: true,
      tip: "Crea un file robots.txt nella root del sito. Esempio base:\nUser-agent: *\nAllow: /\nSitemap: https://tuosito.com/sitemap.xml"
    },
    { 
      key: "has_sitemap", 
      label: "Sitemap", 
      icon: "🗺️", 
      critical: true,
      tip: "Genera una sitemap XML con tutti gli URL del sito. Usa plugin come Yoast SEO (WordPress) o generatori online. Poi inviala a Google Search Console."
    },
    { 
      key: "has_canonical", 
      label: "Canonical", 
      icon: "🔗", 
      critical: true,
      tip: "Aggiungi il tag canonical nell'<head> di ogni pagina:\n<link rel=\"canonical\" href=\"https://tuosito.com/pagina\" />\nEvita contenuti duplicati indicando l'URL preferito."
    },
    { 
      key: "has_viewport", 
      label: "Viewport", 
      icon: "📱", 
      critical: false,
      tip: "Aggiungi il meta viewport nell'<head>:\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\nEssenziale per la visualizzazione su mobile."
    },
    { 
      key: "has_favicon", 
      label: "Favicon", 
      icon: "⭐", 
      critical: false,
      tip: "Crea un'icona 32x32 pixel (formato .ico o .png) e aggiungila:\n<link rel=\"icon\" href=\"/favicon.ico\" />\nUsa generatori online per creare tutte le dimensioni."
    },
    { 
      key: "has_opengraph", 
      label: "Open Graph", 
      icon: "📘", 
      critical: false,
      tip: "Aggiungi i meta tag Open Graph per condivisioni social:\n<meta property=\"og:title\" content=\"Titolo\" />\n<meta property=\"og:description\" content=\"Descrizione\" />\n<meta property=\"og:image\" content=\"url-immagine\" />"
    },
    { 
      key: "has_twitter_card", 
      label: "Twitter Card", 
      icon: "🐦", 
      critical: false,
      tip: "Aggiungi i meta tag Twitter Card:\n<meta name=\"twitter:card\" content=\"summary_large_image\" />\n<meta name=\"twitter:title\" content=\"Titolo\" />\n<meta name=\"twitter:image\" content=\"url-immagine\" />"
    },
    { 
      key: "has_schema", 
      label: "Schema.org", 
      icon: "📊", 
      critical: false,
      tip: "Implementa dati strutturati JSON-LD per rich snippets. Usa il generatore di Google o plugin. Schema comuni: Organization, LocalBusiness, Article, Product."
    },
    { 
      key: "has_compression", 
      label: "Compressione", 
      icon: "📦", 
      critical: false,
      tip: "Abilita la compressione GZIP/Brotli sul server. In Apache: mod_deflate. In Nginx: gzip on. Riduce il peso delle pagine del 70-90%."
    },
  ];

  // Normalizza tutti i flag possibili in modo coerente
  const normalizedFlags: Record<string, any> = {
    has_https: typeof technicalFlags?.https !== "undefined" ? technicalFlags.https : (typeof technicalFlags?.has_https !== "undefined" ? technicalFlags.has_https : undefined),
    has_robots_txt: typeof technicalFlags?.robots_txt_found !== "undefined" ? technicalFlags.robots_txt_found : (typeof technicalFlags?.has_robots_txt !== "undefined" ? technicalFlags.has_robots_txt : undefined),
    has_sitemap: typeof technicalFlags?.sitemap_found !== "undefined" ? technicalFlags.sitemap_found : (typeof technicalFlags?.has_sitemap !== "undefined" ? technicalFlags.has_sitemap : undefined),
    has_canonical: typeof technicalFlags?.canonical_ok !== "undefined" ? technicalFlags.canonical_ok : (typeof technicalFlags?.canonical !== "undefined" ? Boolean(technicalFlags.canonical) : undefined),
    has_viewport: typeof technicalFlags?.meta_viewport !== "undefined" ? technicalFlags.meta_viewport : (typeof technicalFlags?.has_viewport !== "undefined" ? technicalFlags.has_viewport : undefined),
    has_favicon: typeof technicalFlags?.has_favicon !== "undefined" ? technicalFlags.has_favicon : (typeof technicalFlags?.favicon !== "undefined" ? technicalFlags.favicon : undefined),
    has_opengraph: typeof technicalFlags?.open_graph_present !== "undefined" ? technicalFlags.open_graph_present : (typeof technicalFlags?.has_opengraph !== "undefined" ? technicalFlags.has_opengraph : undefined),
    has_twitter_card: typeof technicalFlags?.twitter_card_present !== "undefined" ? technicalFlags.twitter_card_present : (typeof technicalFlags?.has_twitter_card !== "undefined" ? technicalFlags.has_twitter_card : undefined),
    has_schema: typeof technicalFlags?.structured_data_present !== "undefined" ? technicalFlags.structured_data_present : (typeof technicalFlags?.has_schema !== "undefined" ? technicalFlags.has_schema : undefined),
    has_compression: typeof technicalFlags?.has_compression !== "undefined" ? technicalFlags.has_compression : (typeof technicalFlags?.compression !== "undefined" ? technicalFlags.compression : undefined),
    // Aggiungi qui altri flag se il backend ne aggiunge di nuovi
    security_headers: technicalFlags?.security_headers ?? {},
  };

  const passedChecks = normalizedFlags 
    ? configChecks.filter(c => normalizedFlags[c.key] === true).length 
    : 0;
  // Count only explicit failures (false), do not treat undefined as failure
  const failedChecks = normalizedFlags 
    ? configChecks.filter(c => normalizedFlags[c.key] === false).length 
    : 0;
  const criticalFailed = normalizedFlags
    ? configChecks.filter(c => c.critical && normalizedFlags[c.key] === false).length
    : 0;

  // Calcola statistiche errori
  const criticalErrors = errorList.filter(e => e.severity === "error").length;
  const warningErrors = errorList.filter(e => e.severity === "warning").length;
  const totalPenalty = errorList.reduce((sum, e) => sum + (e.penalty || 0), 0);

  // Ordina errori per severità
  const severityOrder: Record<string, number> = { error: 0, warning: 1, notice: 2, info: 2 };
  const sortedErrors = [...errorList].sort(
    (a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
  );

  // Dividi checks in critici e opzionali
  const criticalChecks = configChecks.filter(c => c.critical);
  const optionalChecks = configChecks.filter(c => !c.critical);

  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case "error":
        return {
          icon: "🔴",
          label: "Critico",
          border: "border-red-500/50",
          bg: "bg-red-500/10",
          badge: "bg-red-500/20 text-red-400",
          text: "text-red-400"
        };
      case "warning":
        return {
          icon: "⚠️",
          label: "Attenzione",
          border: "border-amber-500/50",
          bg: "bg-amber-500/10",
          badge: "bg-amber-500/20 text-amber-400",
          text: "text-amber-400"
        };
      default:
        return {
          icon: "ℹ️",
          label: "Info",
          border: "border-blue-500/50",
          bg: "bg-blue-500/10",
          badge: "bg-blue-500/20 text-blue-400",
          text: "text-blue-400"
        };
    }
  };

  const getDifficultyConfig = (difficulty: string) => {
    const lower = difficulty?.toLowerCase() || "";
    if (lower.includes("facile") || lower.includes("easy")) {
      return { label: "🟢 Facile", color: "text-emerald-400 bg-emerald-500/20" };
    }
    if (lower.includes("medio") || lower.includes("medium")) {
      return { label: "🟡 Medio", color: "text-amber-400 bg-amber-500/20" };
    }
    if (lower.includes("difficile") || lower.includes("hard")) {
      return { label: "🔴 Difficile", color: "text-red-400 bg-red-500/20" };
    }
    return { label: difficulty, color: "text-slate-400 bg-slate-500/20" };
  };

  // Score complessivo
  const totalChecks = configChecks.length;
  const healthScore = technicalFlags 
    ? Math.round((passedChecks / totalChecks) * 100) 
    : 0;

  return (
    <section className="rounded-2xl border border-cyan-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-cyan-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg">
            <span className="text-3xl">🔧</span>
          </div>
          <div className="text-left">
            <h3 className="text-xl font-bold text-cyan-400">Analisi Tecnica</h3>
            <p className="text-sm text-slate-500">Configurazione server, SEO tecnico e problemi</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Status badges */}
          {failedChecks > 0 && (
            <span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400">
              {failedChecks} da configurare
            </span>
          )}
          {criticalErrors > 0 && (
            <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400">
              {criticalErrors} errori
            </span>
          )}
          {failedChecks === 0 && criticalErrors === 0 && (
            <span className="px-3 py-1 rounded-full text-sm font-bold bg-emerald-500/20 text-emerald-400">
              OK
            </span>
          )}
          <div className={`w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-6">
          
          {/* Info banner che spiega cosa controlla */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 flex items-start gap-3">
            <span className="text-xl">ℹ️</span>
            <div>
              <p className="text-sm text-cyan-200">
                Questa sezione verifica la <strong className="text-cyan-300">configurazione tecnica</strong>:
                HTTPS, robots.txt, sitemap, canonical, compressione. Include anche la <strong className="text-cyan-300">lista delle immagini</strong> trovate nella pagina.
              </p>
            </div>
          </div>

          {/* Summary Stats - Configurazione */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">📋 Configurazione Server ({configChecks.length} elementi analizzati)</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className={`rounded-xl p-3 text-center border ${passedChecks > 0 ? "bg-emerald-500/10 border-emerald-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                <p className={`text-2xl font-bold ${passedChecks > 0 ? "text-emerald-400" : "text-slate-500"}`}>{passedChecks}/{configChecks.length}</p>
                <p className="text-xs text-slate-400">✅ Configurati correttamente</p>
              </div>
              <div className={`rounded-xl p-3 text-center border ${failedChecks > 0 ? "bg-red-500/10 border-red-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                <p className={`text-2xl font-bold ${failedChecks > 0 ? "text-red-400" : "text-slate-500"}`}>{failedChecks}/{configChecks.length}</p>
                <p className="text-xs text-slate-400">❌ Da configurare</p>
              </div>
              <div className={`rounded-xl p-3 text-center border ${healthScore >= 80 ? "bg-emerald-500/10 border-emerald-500/30" : healthScore >= 50 ? "bg-amber-500/10 border-amber-500/30" : "bg-red-500/10 border-red-500/30"}`}>
                <p className={`text-2xl font-bold ${healthScore >= 80 ? "text-emerald-400" : healthScore >= 50 ? "text-amber-400" : "text-red-400"}`}>{healthScore}%</p>
                <p className="text-xs text-slate-400">📊 Completezza config.</p>
              </div>
            </div>
          </div>

          {/* Summary Stats - Problemi SEO */}
          {(criticalErrors > 0 || warningErrors > 0 || totalPenalty > 0) && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">⚠️ Problemi SEO rilevati</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className={`rounded-xl p-3 text-center border ${criticalErrors > 0 ? "bg-red-500/10 border-red-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                  <p className={`text-2xl font-bold ${criticalErrors > 0 ? "text-red-400" : "text-slate-500"}`}>{criticalErrors}</p>
                  <p className="text-xs text-slate-400">🔴 Errori critici</p>
                </div>
                <div className={`rounded-xl p-3 text-center border ${warningErrors > 0 ? "bg-amber-500/10 border-amber-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                  <p className={`text-2xl font-bold ${warningErrors > 0 ? "text-amber-400" : "text-slate-500"}`}>{warningErrors}</p>
                  <p className="text-xs text-slate-400">⚠️ Avvisi</p>
                </div>
                <div className={`rounded-xl p-3 text-center border ${totalPenalty > 30 ? "bg-red-500/10 border-red-500/30" : totalPenalty > 15 ? "bg-amber-500/10 border-amber-500/30" : "bg-emerald-500/10 border-emerald-500/30"}`}>
                  <p className={`text-2xl font-bold ${totalPenalty > 30 ? "text-red-400" : totalPenalty > 15 ? "text-amber-400" : "text-emerald-400"}`}>
                    {totalPenalty > 30 ? "Alto" : totalPenalty > 15 ? "Medio" : "Basso"}
                  </p>
                  <p className="text-xs text-slate-400">📉 Impatto SEO</p>
                </div>
              </div>
            </div>
          )}


          

          {/* Quick Checks - Configurazioni Critiche */}
          <div className="space-y-4">
            {/* Checks Critici */}
            <div>
              <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                <span>🎯</span> Configurazioni Essenziali
                <span className="text-xs text-slate-500">(clicca per dettagli)</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {criticalChecks.map((check) => {
                  const value = normalizedFlags[check.key];
                  const isPassed = value === true;
                  const isExpanded = expandedChecks.has(check.key);
                  return (
                    <div key={check.key} className="space-y-0">
                      <button 
                        onClick={() => toggleCheck(check.key)}
                        className={`w-full flex items-center gap-2 p-3 rounded-lg border transition-all hover:bg-white/5 ${
                          isPassed 
                            ? "bg-emerald-500/10 border-emerald-500/30" 
                            : "bg-red-500/10 border-red-500/30"
                        } ${isExpanded ? "rounded-b-none" : ""}`}
                      >
                        <span className="text-lg">{check.icon}</span>
                        <span className="text-sm font-medium text-slate-200 flex-1 text-left">{check.label}</span>
                        <span className={`text-lg ${isPassed ? "text-emerald-400" : "text-red-400"}`}>
                          {isPassed ? "✓" : "✗"}
                        </span>
                        <span className={`text-xs transition-transform ${isExpanded ? "rotate-180" : ""}`}>▼</span>
                      </button>
                      {isExpanded && (
                        <div className={`p-3 rounded-b-lg border border-t-0 ${
                          isPassed 
                            ? "bg-emerald-500/5 border-emerald-500/30" 
                            : "bg-red-500/5 border-red-500/30"
                        }`}>
                          <p className="text-xs font-semibold mb-1 flex items-center gap-1 ${isPassed ? 'text-emerald-400' : 'text-amber-400'}">
                            💡 {isPassed ? "Stato attuale" : "Come risolvere"}
                          </p>
                          <p className="text-xs text-slate-400 whitespace-pre-line">
                            {isPassed 
                              ? `✅ ${check.label} è configurato correttamente.` 
                              : check.tip}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                  })}
                </div>
              </div>

            {/* Checks Opzionali - Collassabili */}
            <div>
              <button 
                onClick={() => setShowAllChecks(!showAllChecks)}
                className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2 hover:text-slate-300 transition-colors"
              >
                <span>📋</span> Altre Configurazioni
                <span className={`transition-transform ${showAllChecks ? "rotate-180" : ""}`}>▼</span>
              </button>
              
              {showAllChecks && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {optionalChecks.map((check) => {
                    const value = normalizedFlags[check.key];
                    const isPassed = value === true;
                    const isExpanded = expandedChecks.has(check.key);
                    return (
                      <div key={check.key} className="space-y-0">
                        <button 
                          onClick={() => toggleCheck(check.key)}
                          className={`w-full flex items-center gap-2 p-2.5 rounded-lg border transition-all hover:bg-white/5 ${
                            isPassed 
                              ? "bg-emerald-500/5 border-emerald-500/20" 
                              : "bg-amber-500/5 border-amber-500/20"
                          } ${isExpanded ? "rounded-b-none" : ""}`}
                        >
                          <span className="text-base">{check.icon}</span>
                          <span className="text-sm text-slate-300 flex-1 text-left">{check.label}</span>
                          <span className={`text-base ${isPassed ? "text-emerald-400" : "text-amber-400"}`}>
                            {isPassed ? "✓" : "–"}
                          </span>
                          <span className={`text-xs transition-transform ${isExpanded ? "rotate-180" : ""}`}>▼</span>
                        </button>
                        {isExpanded && (
                          <div className={`p-3 rounded-b-lg border border-t-0 ${
                            isPassed 
                              ? "bg-emerald-500/5 border-emerald-500/20" 
                              : "bg-amber-500/5 border-amber-500/20"
                          }`}>
                            <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                              💡 {isPassed ? "Stato attuale" : "Come aggiungere"}
                            </p>
                            <p className="text-xs text-slate-400 whitespace-pre-line">
                              {isPassed 
                                ? `✅ ${check.label} è configurato correttamente.` 
                                : check.tip}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Divider se ci sono errori */}
          {sortedErrors.length > 0 && (
            <div className="border-t border-slate-700/50 pt-4">
              <h4 className="text-sm font-semibold text-slate-400 mb-4 flex items-center gap-2">
                <span>🛠️</span> Problemi da Risolvere
                <span className="text-xs bg-slate-700 px-2 py-0.5 rounded-full">{sortedErrors.length}</span>
              </h4>
            </div>
          )}

          {/* Problems List */}
          {sortedErrors.length > 0 && (
            <div className="space-y-3">
              {sortedErrors.map((error, idx) => {
                const config = getSeverityConfig(error.severity);
                const diffConfig = getDifficultyConfig(error.difficulty);
                const isExpanded = expandedProblems.has(idx);

                return (
                  <div 
                    key={idx}
                    className={`rounded-xl border ${config.border} ${config.bg} overflow-hidden transition-all duration-200`}
                  >
                    {/* Problem Header */}
                    <button
                      onClick={() => toggleProblem(idx)}
                      className="w-full p-4 text-left hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <span className="text-2xl mt-0.5">{config.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <h4 className="font-bold text-white">{error.id}</h4>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.badge}`}>
                              {config.label}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${diffConfig.color}`}>
                              {diffConfig.label}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700/50 text-slate-300">
                              -{error.penalty} pts
                            </span>
                          </div>
                          <p className="text-sm text-slate-300">{error.description}</p>
                        </div>
                        <div className={`w-6 h-6 rounded-full bg-slate-800/50 flex items-center justify-center transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}>
                          <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </button>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-0 ml-12 space-y-3">
                        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                          <p className="text-xs font-semibold text-emerald-400 mb-1">💡 Come risolvere:</p>
                          <p className="text-sm text-slate-300">{error.suggested_fix}</p>
                        </div>

                        {error.snippet_code && (
                          <div className="rounded-lg bg-slate-900 border border-slate-700 p-3">
                            <p className="text-xs font-semibold text-slate-400 mb-2">📋 Codice:</p>
                            <pre className="text-xs text-slate-300 overflow-x-auto font-mono">
                              {error.snippet_code}
                            </pre>
                          </div>
                        )}

                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>Impatto: <strong className={config.text}>{error.penalty} punti</strong></span>
                          <span>•</span>
                          <span>Difficoltà: <strong>{error.difficulty}</strong></span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Alert se ci sono problemi critici */}
          {(criticalErrors > 0 || criticalFailed > 0) && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4">
              <div className="flex items-start gap-3">
                <span className="text-2xl">🚨</span>
                <div>
                  <p className="font-semibold text-red-400">Azione Richiesta</p>
                  <p className="text-sm text-slate-400 mt-1">
                    {criticalFailed > 0 && (
                      <span>Hai <strong className="text-red-400">{criticalFailed} configurazioni essenziali</strong> mancanti. </span>
                    )}
                    {criticalErrors > 0 && (
                      <span>Ci sono <strong className="text-red-400">{criticalErrors} errori critici</strong> da risolvere. </span>
                    )}
                    Questi problemi possono impedire l&apos;indicizzazione del sito.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Sezione Immagini */}
          {images && images.length > 0 && (
            <div className="space-y-3">
              <button 
                onClick={() => setShowImages(!showImages)}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">🖼️</span>
                  <span className="font-semibold text-slate-200">Immagini</span>
                  <span className="text-xs bg-slate-700 px-2 py-0.5 rounded-full">{imageCount}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    altPercentage >= 80 
                      ? "bg-emerald-500/20 text-emerald-400" 
                      : altPercentage >= 50 
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-red-500/20 text-red-400"
                  }`}>
                    {imagesWithAlt}/{imageCount} con Alt ({altPercentage}%)
                  </span>
                  <span className={`transition-transform ${showImages ? "rotate-180" : ""}`}>▼</span>
                </div>
              </button>

              {showImages && (
                <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4 space-y-4">
                  {/* Tabella immagini */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-2 px-2 text-slate-400 font-medium">Stato</th>
                          <th className="text-left py-2 px-2 text-slate-400 font-medium">Anteprima</th>
                          <th className="text-left py-2 px-2 text-slate-400 font-medium">File</th>
                          <th className="text-left py-2 px-2 text-slate-400 font-medium">Alt Text</th>
                        </tr>
                      </thead>
                      <tbody>
                        {images.slice(0, 12).map((img, idx) => {
                          const fileName = img.src 
                            ? img.src.split('/').pop()?.split('?')[0] || img.src.slice(-40)
                            : `Immagine ${idx + 1}`;
                          const hasAlt = img.alt && img.alt.trim().length > 0;
                          
                          return (
                            <tr 
                              key={idx} 
                              className={`border-b border-slate-700/50 ${
                                hasAlt ? "bg-emerald-500/5" : "bg-red-500/5"
                              }`}
                            >
                              <td className="py-2 px-2">
                                <span className="text-base">{hasAlt ? "✅" : "❌"}</span>
                              </td>
                              <td className="py-2 px-2">
                                {img.src ? (
                                  <div className="w-12 h-12 rounded border border-slate-600 overflow-hidden bg-slate-800 flex items-center justify-center">
                                    <img 
                                      src={img.src} 
                                      alt={img.alt || "Preview"} 
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                        (e.target as HTMLImageElement).parentElement!.innerHTML = '<span class="text-slate-500 text-xs">🖼️</span>';
                                      }}
                                    />
                                  </div>
                                ) : (
                                  <div className="w-12 h-12 rounded border border-slate-600 bg-slate-800 flex items-center justify-center">
                                    <span className="text-slate-500 text-lg">🖼️</span>
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-2">
                                <div className="flex flex-col">
                                  <p className="text-slate-300 truncate max-w-[180px] font-medium" title={fileName}>
                                    {fileName}
                                  </p>
                                  <p className="text-slate-500 truncate max-w-[180px] text-[10px]" title={img.src || ""}>
                                    {img.src ? img.src.slice(0, 50) + (img.src.length > 50 ? "..." : "") : "URL non disponibile"}
                                  </p>
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                {hasAlt ? (
                                  <p className="text-emerald-400 truncate max-w-[200px]" title={img.alt}>
                                    {img.alt}
                                  </p>
                                ) : (
                                  <p className="text-red-400 font-medium">
                                    ⚠️ Alt mancante
                                  </p>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {images.length > 12 && (
                    <p className="text-xs text-slate-500 text-center">
                      +{images.length - 12} altre immagini non mostrate
                    </p>
                  )}

                  {/* Lista immagini senza Alt */}
                  {imagesMissingAlt > 0 && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                      <p className="text-sm font-semibold text-red-400 mb-2">
                        ❌ Immagini senza Alt ({imagesMissingAlt})
                      </p>
                      <ul className="space-y-1 max-h-32 overflow-y-auto">
                        {images
                          .filter(img => !img.alt || img.alt.trim().length === 0)
                          .slice(0, 10)
                          .map((img, idx) => {
                            const fileName = img.src 
                              ? img.src.split('/').pop()?.split('?')[0] || img.src.slice(-50)
                              : `Immagine sconosciuta`;
                            return (
                              <li key={idx} className="text-xs text-red-300 flex items-center gap-2">
                                <span>•</span>
                                <span className="truncate" title={img.src || ""}>{fileName}</span>
                              </li>
                            );
                          })}
                        {imagesMissingAlt > 10 && (
                          <li className="text-xs text-red-400 italic">
                            +{imagesMissingAlt - 10} altre...
                          </li>
                        )}
                      </ul>
                      <p className="text-xs text-amber-400 mt-3 bg-amber-500/10 p-2 rounded">
                        💡 Aggiungi un attributo <code className="bg-slate-800 px-1 rounded">alt=&quot;descrizione&quot;</code> a queste immagini per migliorare accessibilità e SEO
                      </p>
                    </div>
                  )}

                  {altPercentage === 100 && (
                    <p className="text-xs text-emerald-400 bg-emerald-500/10 p-2 rounded">
                      ✅ Ottimo! Tutte le immagini hanno l&apos;attributo Alt
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Success message se tutto ok */}
          {passedChecks === totalChecks && sortedErrors.length === 0 && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4">
              <div className="flex items-start gap-3">
                <span className="text-2xl">🎉</span>
                <div>
                  <p className="font-semibold text-emerald-400">Ottimo Lavoro!</p>
                  <p className="text-sm text-slate-400 mt-1">
                    Tutte le configurazioni tecniche sono corrette e non ci sono problemi da risolvere.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
