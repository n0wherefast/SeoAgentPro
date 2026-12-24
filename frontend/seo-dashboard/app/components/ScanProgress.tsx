"use client";

import { FiCheckCircle, FiLoader } from "react-icons/fi";

interface ScanProgress {
  step: string;
  message: string;
  percentage: number;
}

const stepMap: Record<string, number> = {
  start: 5,
  scrape: 10,
  onpage_errors: 20,
  technical: 25,
  target_keyword_analysis: 30,
  sitemap_analysis: 40,
  performance: 55,
  authority: 70,
  seo_score: 80,
  // The four AI reports are generated in parallel and arrive in any order:
  // their percentage is derived from how many have arrived (see AI_STEPS below).
  ai_autofix: 84,
  ai_schema: 87,
  ai_expanded_content: 90,
  ai_roadmap: 93,
  ranking: 95,
  radar: 96,
  keyword_analysis: 97,
  ai_strategy: 98,
  done: 100,
};

const AI_STEPS = ["ai_autofix", "ai_schema", "ai_expanded_content", "ai_roadmap"];

/**
 * Next percentage for an incoming scan event. Never goes backwards (events such as the
 * parallel AI reports arrive in any order); each AI report advances the bar by 3 points.
 */
export function advanceProgress(prev: { percentage: number } | null, step: string): number {
  const current = prev?.percentage ?? 0;
  if (AI_STEPS.includes(step)) return Math.min(92, Math.max(current, 80) + 3);
  return Math.max(current, stepMap[step] ?? 0);
}

const STEP_MESSAGES: Record<string, string> = {
  start: "Avvio scansione",
  scrape: "Estrazione contenuti",
  technical: "Analisi tecnica",
  target_keyword_analysis: "Analisi keyword target",
  sitemap_analysis: "Analisi sitemap",
  onpage_errors: "Controllo errori on-page",
  performance: "Valutazione performance",
  authority: "Segnali di fiducia",
  seo_score: "Generazione report AI (può richiedere 1–2 minuti)",
  ai_autofix: "Generazione correzioni",
  ai_schema: "Generazione schema markup",
  ai_expanded_content: "Espansione contenuti",
  ai_roadmap: "Generazione roadmap",
  ranking: "Confronto ranking",
  radar: "Creazione radar",
  keyword_analysis: "Analisi keyword",
  ai_strategy: "Generazione strategia AI",
  done: "Scansione completata",
};

export function ScanProgress({ progress }: { progress: ScanProgress | null }) {
  if (!progress) return null;

  const isDone = progress.step === "done";
  const percentage = isDone ? 100 : progress.percentage || stepMap[progress.step] || 0;
  const message = STEP_MESSAGES[progress.step] || progress.message;

  return (
    <div className="mt-4 rounded-xl border border-line bg-surface px-5 py-4" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {isDone ? (
            <FiCheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <FiLoader className="h-4 w-4 shrink-0 animate-spin text-accent" />
          )}
          <span className="truncate text-sm text-ink">{message}</span>
        </div>
        <span className="font-mono text-xs tabular-nums text-ink-muted">{percentage}%</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
