"use client";

import { useState } from "react";

interface SeoError {
  id: string;
  severity: "error" | "warning" | "notice" | "info";
  description: string;
  suggested_fix: string;
  penalty: number;
  difficulty: string;
  snippet_code?: string;
}

interface Props {
  errors: SeoError[];
}

const SEVERITY_ORDER: Record<string, number> = { error: 0, warning: 1, notice: 2, info: 2 };

export function OnPageProblems({ errors }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  // Normalizza errors: potrebbe essere un array o un oggetto con array
  const errorList: SeoError[] = Array.isArray(errors) 
    ? errors 
    : (errors as any)?.errors 
      ? (errors as any).errors 
      : [];

  const mergedErrors = errorList;

  const criticalCount = mergedErrors.filter(e => e.severity === "error").length;
  const warningCount = mergedErrors.filter(e => e.severity === "warning").length;
  const totalPenalty = mergedErrors.reduce((sum, e) => sum + (e.penalty || 0), 0);

  const toggleItem = (idx: number) => {
    const newSet = new Set(expandedItems);
    if (newSet.has(idx)) {
      newSet.delete(idx);
    } else {
      newSet.add(idx);
    }
    setExpandedItems(newSet);
  };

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

  const hasErrors = mergedErrors && mergedErrors.length > 0;

  // Ordina per severità
  const sortedErrors = [...mergedErrors].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3)
  );

  return (
    <section className={`rounded-2xl border ${hasErrors ? "border-amber-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-amber-950/20" : "border-emerald-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-emerald-950/20"} overflow-hidden shadow-xl`}>
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl ${hasErrors ? "bg-linear-to-br from-amber-500 to-orange-600" : "bg-linear-to-br from-emerald-500 to-green-600"} flex items-center justify-center shadow-lg`}>
            <span className="text-3xl">{hasErrors ? "📝" : "✅"}</span>
          </div>
          <div className="text-left">
            <h3 className={`text-xl font-bold ${hasErrors ? "text-amber-400" : "text-emerald-400"}`}>Problemi On-Page</h3>
            <p className="text-sm text-slate-500">Errori su title, meta, headings e contenuti</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Status Badge */}
          {hasErrors ? (
            <>
              {criticalCount > 0 && (
                <span className="px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400">
                  {criticalCount} critici
                </span>
              )}
              {warningCount > 0 && (
                <span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400">
                  {warningCount} warning
                </span>
              )}
            </>
          ) : (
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
          {/* Info banner */}
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 flex items-start gap-3">
            <span className="text-xl">ℹ️</span>
            <div>
              <p className="text-sm text-blue-200">
                Questa sezione mostra i <strong className="text-blue-300">problemi SEO on-page</strong> rilevati:
                title troppo lungo/corto, meta description mancante, H1 multipli o mancanti, immagini senza ALT, etc.
              </p>
            </div>
          </div>

          {hasErrors ? (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-3 text-center">
                  <p className="text-2xl font-bold text-white">{mergedErrors.length}</p>
                  <p className="text-xs text-slate-400">Totale problemi</p>
                </div>
                <div className={`rounded-xl p-3 text-center border ${criticalCount > 0 ? "bg-red-500/10 border-red-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                  <p className={`text-2xl font-bold ${criticalCount > 0 ? "text-red-400" : "text-slate-500"}`}>{criticalCount}</p>
                  <p className="text-xs text-slate-400">🔴 Critici</p>
                </div>
                <div className={`rounded-xl p-3 text-center border ${warningCount > 0 ? "bg-amber-500/10 border-amber-500/30" : "bg-slate-800/50 border-slate-700/50"}`}>
                  <p className={`text-2xl font-bold ${warningCount > 0 ? "text-amber-400" : "text-slate-500"}`}>{warningCount}</p>
                  <p className="text-xs text-slate-400">⚠️ Avvisi</p>
                </div>
                <div className={`rounded-xl p-3 text-center border ${totalPenalty > 30 ? "bg-red-500/10 border-red-500/30" : totalPenalty > 15 ? "bg-amber-500/10 border-amber-500/30" : "bg-emerald-500/10 border-emerald-500/30"}`}>
                  <p className={`text-2xl font-bold ${totalPenalty > 30 ? "text-red-400" : totalPenalty > 15 ? "text-amber-400" : "text-emerald-400"}`}>
                    {totalPenalty > 30 ? "Alto" : totalPenalty > 15 ? "Medio" : "Basso"}
                  </p>
                  <p className="text-xs text-slate-400">📉 Impatto SEO</p>
                </div>
              </div>

              {/* Problems List */}
              <div className="space-y-3">
                {sortedErrors.map((error, idx) => {
                  const config = getSeverityConfig(error.severity);
                  const diffConfig = getDifficultyConfig(error.difficulty);
                  const isExpanded = expandedItems.has(idx);

                  return (
                    <div 
                      key={idx}
                      className={`rounded-xl border ${config.border} ${config.bg} overflow-hidden transition-all duration-200`}
                    >
                      {/* Problem Header */}
                      <button
                        onClick={() => toggleItem(idx)}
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
            </>
          ) : (
            <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <span className="text-3xl">🎉</span>
              <div>
                <p className="font-semibold text-emerald-400">Nessun problema on-page rilevato!</p>
                <p className="text-sm text-slate-400 mt-1">
                  Non sono stati trovati errori su title, meta description, headings o immagini senza ALT. Ottimo lavoro!
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
