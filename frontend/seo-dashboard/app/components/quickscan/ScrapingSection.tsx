"use client";

import { useState } from "react";

interface ScrapeData {
  url?: string;
  title?: string;
  meta_description?: string;
  headings?: Record<string, string[]>;
  images?: Array<{ alt?: string; src?: string; has_alt?: boolean }>;
  paragraphs?: string[];
  canonical?: string | null;
  canonical_url?: string | null;
  robots_txt_found?: boolean | null;
  robots_found?: boolean | null;
  sitemap_found?: boolean | null;
  https?: boolean | null;
  performance_score?: number | null;
  perf_score?: number | null;
  structured_data_present?: boolean | null;
  structured?: boolean | null;
  html_lang?: string | null;
  robots?: string | null;
  keywords?: string | null;
  favicon?: string | null;
  meta_viewport?: boolean | null;
  word_count?: number;
  text_ratio?: number;
  links?: Array<{ href: string; text: string; is_external: boolean }>;
  twitter_card?: Record<string, string>;
  social_tags?: Record<string, string | null>;
  compression?: boolean;
  images_count?: number;
  missing_alt_count?: number;
  links_internal?: number;
  links_external?: number;
  tech_stack?: string;
  scripts_count?: number;
  page_size_kb?: number;
  has_https?: boolean;
  text_sample?: string;
}

interface Props {
  data: ScrapeData;
  technical?: Record<string, any> | null;
  performance?: Record<string, any> | null;
}

export function ScrapingSection({ data, technical, performance }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  // removed raw JSON toggle; we display only summarized backend info

  const getSeverityClass = (level: "good" | "warning" | "bad" | "neutral") => {
    switch (level) {
      case "good":
        return { bg: "bg-emerald-500/10", border: "border-emerald-500/30", text: "text-emerald-400" };
      case "warning":
        return { bg: "bg-amber-500/10", border: "border-amber-500/30", text: "text-amber-400" };
      case "bad":
        return { bg: "bg-red-500/10", border: "border-red-500/30", text: "text-red-400" };
      case "neutral":
        return { bg: "bg-slate-800/30", border: "border-slate-700/30", text: "text-slate-400" };
    }
    // fallback
    return { bg: "bg-slate-800/50", border: "border-slate-700/50", text: "text-slate-400" };
  };

  // Calcola statistiche
  const wordCount = data.paragraphs 
    ? data.paragraphs.join(" ").split(/\s+/).filter(w => w.length > 0).length 
    : 0;
  
  const titleLength = data.title?.length || 0;
  const descLength = data.meta_description?.length || 0;
  const isTitleOptimal = titleLength >= 30 && titleLength <= 60;
  const isDescOptimal = descLength >= 120 && descLength <= 160;

  const totalHeadings = data.headings 
    ? Object.values(data.headings).reduce((sum, arr) => sum + (arr?.length || 0), 0)
    : 0;
  const h1Count = data.headings?.h1?.length || 0;

  // Backend-provided optional fields (prefer `technical` and `performance` when available)
  const canonical = (technical && technical.canonical) ?? data.canonical ?? data.canonical_url ?? null;
  const robotsFound = (technical && technical.robots_txt_found) ?? data.robots_txt_found ?? data.robots_found ?? null;
  const sitemapFound = (technical && typeof technical.sitemap_found !== "undefined" ? technical.sitemap_found : (typeof data.sitemap_found !== "undefined" ? data.sitemap_found : null));
  const https = (technical && technical.https) ?? data.https ?? null;
  const perfScore = (performance && (performance.performance_score ?? performance.score)) ?? (data.performance_score ?? data.perf_score ?? null);
  const structured = (technical && typeof technical.structured_data_present !== "undefined" ? technical.structured_data_present : (typeof data.structured_data_present !== "undefined" ? data.structured_data_present : null));
  const htmlLang = typeof data.html_lang !== "undefined" ? data.html_lang : null;

  const canonicalSeverity = canonical ? "good" : "warning";
  const robotsSeverity = robotsFound ? "good" : "warning";
  const sitemapSeverity = sitemapFound === true ? "good" : sitemapFound === false ? "warning" : "neutral";
  const httpsSeverity = https ? "good" : "bad";
  const structuredSeverity = structured ? "good" : "warning";
  const langSeverity = htmlLang ? "good" : "warning";
  const perfSeverity = perfScore === null ? "warning" : perfScore >= 80 ? "good" : perfScore >= 50 ? "warning" : "bad";

  return (
    <section className="rounded-2xl border border-purple-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-purple-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg">
            <span className="text-3xl">🕷️</span>
          </div>
          <div className="text-left">
            <h3 className="text-xl font-bold text-purple-400">Dati Estratti dal Sito</h3>
            <p className="text-sm text-slate-500">Contenuti, struttura e risorse della pagina</p>
          </div>
        </div>
        <div className={`w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-6">
          {/* Meta Robots e Keywords */}
          <div className="flex flex-wrap gap-3 mb-2">
            {data.robots && (
              <span className="inline-block bg-slate-800 border border-slate-600 text-xs text-slate-300 px-3 py-1 rounded-full">robots: {data.robots}</span>
            )}
            {data.keywords && (
              <span className="inline-block bg-slate-800 border border-slate-600 text-xs text-slate-300 px-3 py-1 rounded-full">keywords: {data.keywords}</span>
            )}
            {data.tech_stack && (
              <span className="inline-block bg-blue-900 border border-blue-700 text-xs text-blue-300 px-3 py-1 rounded-full">Stack: {data.tech_stack}</span>
            )}
            {data.compression && (
              <span className="inline-block bg-green-900 border border-green-700 text-xs text-green-300 px-3 py-1 rounded-full">Compressione: attiva</span>
            )}
            {data.twitter_card && Object.keys(data.twitter_card).length > 0 && (
              <span className="inline-block bg-sky-900 border border-sky-700 text-xs text-sky-300 px-3 py-1 rounded-full">Twitter Card</span>
            )}
            {data.social_tags && Object.keys(data.social_tags).length > 0 && (
              <span className="inline-block bg-indigo-900 border border-indigo-700 text-xs text-indigo-300 px-3 py-1 rounded-full">Open Graph</span>
            )}
          </div>

          {/* Statistiche immagini, link, script, peso pagina */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-3 text-center">
              <p className="text-lg font-bold text-purple-300">{data.images_count ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1">Immagini</p>
              <p className="text-xs mt-1 text-amber-400">{(data.missing_alt_count ?? 0) > 0 ? `${data.missing_alt_count} senza ALT` : 'Tutte con ALT'}</p>
            </div>
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-3 text-center">
              <p className="text-lg font-bold text-cyan-300">{data.links_internal ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1">Link Interni</p>
            </div>
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-3 text-center">
              <p className="text-lg font-bold text-indigo-300">{data.links_external ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1">Link Esterni</p>
            </div>
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-3 text-center">
              <p className="text-lg font-bold text-pink-300">{data.scripts_count ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1">Script</p>
              <p className="text-xs mt-1 text-slate-500">{data.page_size_kb ? `${Math.round(data.page_size_kb)} KB` : '-'}</p>
            </div>
          </div>

          {/* Lista dettagliata dei link estratti */}
          {Array.isArray(data.links) && data.links.length > 0 && (
            <div className="mt-6">
              <h4 className="text-base font-bold text-cyan-300 mb-2">🔗 Link Estratti ({data.links.length})</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs border border-slate-700 bg-slate-900/60 rounded-xl">
                  <thead>
                    <tr className="bg-slate-800/80">
                      <th className="p-2 text-left text-slate-300 font-semibold">URL</th>
                      <th className="p-2 text-left text-slate-300 font-semibold">Testo</th>
                      <th className="p-2 text-left text-slate-300 font-semibold">Tipo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.links.slice(0, 30).map((l: any, i: number) => (
                      <tr key={i} className="border-b border-slate-800 last:border-b-0">
                        <td className="p-2 break-all text-cyan-300"><a href={l.href} target="_blank" rel="noopener noreferrer">{l.href}</a></td>
                        <td className="p-2 text-slate-200">{l.text || <span className="text-slate-500 italic">(senza testo)</span>}</td>
                        <td className="p-2 text-xs">
                          {l.is_external ? <span className="text-indigo-400">Ester.</span> : <span className="text-emerald-400">Interno</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.links.length > 30 && (
                  <div className="text-xs text-slate-400 mt-2">...solo i primi 30 link mostrati</div>
                )}
              </div>
            </div>
          )}

          {/* Estratto testo campione (collapsible) */}
          {data.text_sample && (
            <details className="mt-6">
              <summary className="cursor-pointer text-xs text-purple-300 underline">Mostra estratto testo campione</summary>
              <div className="bg-slate-900/60 border border-slate-700 rounded p-3 mt-2 text-xs text-slate-200 whitespace-pre-line max-h-60 overflow-y-auto">
                {data.text_sample}
              </div>
            </details>
          )}
          {/* Info Banner */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 flex items-start gap-4">
            <span className="text-2xl">📋</span>
            <div>
              <p className="text-sm text-purple-200 leading-relaxed">
                Questi sono i dati che i motori di ricerca &quot;vedono&quot; quando analizzano la tua pagina.
                <strong className="text-purple-300"> Titolo, descrizione e struttura dei contenuti</strong> influenzano direttamente il tuo posizionamento.
              </p>
            </div>
          </div>

          {/* Backend data */}
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
            {(() => {
              const c = getSeverityClass(canonicalSeverity as any);
              return (
                <div key="canonical" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{canonical ? "Presente" : "Assente"}</p>
                  <p className="text-xs text-slate-400 mt-1">Canonical</p>
                </div>
              );
            })()}

            {(() => {
              const c = getSeverityClass(robotsSeverity as any);
              return (
                <div key="robots" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{robotsFound ? "Sì" : "No"}</p>
                  <p className="text-xs text-slate-400 mt-1">Robots.txt</p>
                </div>
              );
            })()}

            {(() => {
              const c = getSeverityClass(sitemapSeverity as any);
              const label = sitemapFound === true ? "Sì" : (sitemapFound === false ? "No" : "-");
              return (
                <div key="sitemap" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{label}</p>
                  <p className="text-xs text-slate-400 mt-1">Sitemap</p>
                </div>
              );
            })()}

            {(() => {
              const c = getSeverityClass(httpsSeverity as any);
              return (
                <div key="https" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{https ? "HTTPS" : "HTTP"}</p>
                  <p className="text-xs text-slate-400 mt-1">Protocollo</p>
                </div>
              );
            })()}
          </div>

          <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-3">
            {(() => {
              const c = getSeverityClass(perfSeverity as any);
              return (
                <div key="perf" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{perfScore !== null ? `${perfScore}` : "-"}</p>
                  <p className="text-xs text-slate-400 mt-1">Performance</p>
                </div>
              );
            })()}

            {(() => {
              const c = getSeverityClass(structuredSeverity as any);
              return (
                <div key="structured" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{structured ? "Sì" : "No"}</p>
                  <p className="text-xs text-slate-400 mt-1">Structured Data</p>
                </div>
              );
            })()}

            {(() => {
              const c = getSeverityClass(langSeverity as any);
              return (
                <div key="lang" className={`rounded-xl p-3 text-center border ${c.bg} ${c.border}`}>
                  <p className={`text-sm font-semibold ${c.text}`}>{htmlLang ?? "-"}</p>
                  <p className="text-xs text-slate-400 mt-1">Lang</p>
                </div>
              );
            })()}
          </div>
          {/* Quick Stats Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4 text-center">
              <p className="text-3xl font-bold text-purple-400">{wordCount}</p>
              <p className="text-xs text-slate-400 mt-1">Parole</p>
              <p className={`text-xs mt-1 ${wordCount >= 300 ? "text-emerald-400" : "text-amber-400"}`}>
                {wordCount >= 300 ? "✅ Buono" : "⚠️ Poche"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4 text-center">
              <p className="text-3xl font-bold text-blue-400">{totalHeadings}</p>
              <p className="text-xs text-slate-400 mt-1">Headings</p>
              <p className={`text-xs mt-1 ${h1Count === 1 ? "text-emerald-400" : "text-amber-400"}`}>
                {h1Count === 1 ? "✅ H1 OK" : h1Count === 0 ? "❌ No H1" : "⚠️ Multi H1"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4 text-center">
              <p className="text-3xl font-bold text-emerald-400">{data.paragraphs?.length || 0}</p>
              <p className="text-xs text-slate-400 mt-1">Paragrafi</p>
              <p className="text-xs mt-1 text-slate-500">Blocchi testo</p>
            </div>
          </div>

          {/* URL e Title */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">🔗 URL</p>
              </div>
              <p className="text-sm text-slate-200 break-all font-mono bg-slate-900/50 p-2 rounded">{data.url || "—"}</p>
            </div>
            <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">📌 Title Tag</p>
                <span className={`text-xs px-2 py-0.5 rounded ${isTitleOptimal ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
                  {titleLength} caratteri
                </span>
              </div>
              <p className="text-sm text-slate-200">{data.title || <span className="text-red-400">❌ Mancante</span>}</p>
              {!isTitleOptimal && titleLength > 0 && (
                <p className="text-xs text-amber-400 mt-2">
                  💡 {titleLength < 30 ? "Troppo corto (min 30 caratteri)" : "Troppo lungo (max 60 caratteri)"}
                </p>
              )}
            </div>
          </div>

          {/* Meta Description */}
          <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">📝 Meta Description</p>
              {data.meta_description && (
                <span className={`text-xs px-2 py-0.5 rounded ${isDescOptimal ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
                  {descLength} caratteri
                </span>
              )}
            </div>
            {data.meta_description ? (
              <>
                <p className="text-sm text-slate-200 leading-relaxed">{data.meta_description}</p>
                {!isDescOptimal && (
                  <p className="text-xs text-amber-400 mt-2">
                    💡 {descLength < 120 ? "Troppo corta (min 120 caratteri)" : "Troppo lunga (max 160 caratteri)"}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-red-400">❌ Meta description mancante — Importante per il CTR nei risultati di ricerca!</p>
            )}
          </div>

          {/* Headings Structure */}
          {data.headings && totalHeadings > 0 && (
            <div className="rounded-xl bg-slate-800/30 border border-slate-700/50 p-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">🏗️ Struttura Headings</p>
              <div className="grid md:grid-cols-3 gap-3">
                {(["h1", "h2", "h3"] as const).map((tag) => {
                  const values = data.headings?.[tag] || [];
                  const tagColors: Record<string, string> = {
                    h1: "text-purple-400 bg-purple-500/10 border-purple-500/30",
                    h2: "text-blue-400 bg-blue-500/10 border-blue-500/30",
                    h3: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
                  };
                  return (
                    <div key={tag} className={`rounded-lg border p-3 ${tagColors[tag]}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold uppercase">{tag}</span>
                        <span className="text-xs bg-slate-900/50 px-2 py-0.5 rounded">{values.length}</span>
                      </div>
                      {values.length > 0 ? (
                        <ul className="space-y-1 text-xs text-slate-300">
                          {values.slice(0, 3).map((h, i) => (
                            <li key={i} className="truncate">• {h}</li>
                          ))}
                          {values.length > 3 && (
                            <li className="text-slate-500 italic">+{values.length - 3} altri...</li>
                          )}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">Nessun {tag.toUpperCase()}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
      {/* Summary Table for All Fields */}
      {isOpen && (
        <div className="mt-8">
          <h4 className="text-base font-bold text-purple-300 mb-2">🗂️ Riepilogo Completo Dati Estratti</h4>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs border border-slate-700 bg-slate-900/60 rounded-xl">
              <tbody>
                {Object.entries(data).map(([key, value]) => {
                  // Skip fields already shown in detail above + raw/internal fields
                  const skip = [
                    "headings", "paragraphs", "links", "images", "title", "meta_description", "url", "favicon", "robots", "keywords", "tech_stack", "compression", "twitter_card", "social_tags", "images_count", "missing_alt_count", "links_internal", "links_external", "scripts_count", "page_size_kb", "has_https", "text_sample",
                    "html_content", "raw_html", "body_html", "page_source", "scraper_used", "content"
                  ];
                  if (skip.includes(key)) return null;
                  let displayValue = value;
                  if (typeof value === "string" && value.length > 500) {
                    // Truncate very long strings (e.g. stray HTML fragments)
                    displayValue = value.slice(0, 500) + "…";
                  }
                  if (typeof value === "object" && value !== null) {
                    const jsonStr = JSON.stringify(value, null, 2);
                    displayValue = jsonStr.length > 500 ? jsonStr.slice(0, 500) + "…" : jsonStr;
                  }
                  if (typeof value === "boolean") {
                    displayValue = value ? "Sì" : "No";
                  }
                  if (value === null || typeof value === "undefined") {
                    displayValue = <span className="text-slate-500 italic">(n/d)</span>;
                  }
                  return (
                    <tr key={key} className="border-b border-slate-800 last:border-b-0">
                      <td className="p-2 font-semibold text-purple-200 whitespace-nowrap">{key}</td>
                      <td className="p-2 text-slate-200 break-all">{displayValue}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

