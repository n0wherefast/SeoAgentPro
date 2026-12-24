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
  onpage_errors: 18,
  technical: 22,
  target_keyword_analysis: 25,
  sitemap_analysis: 30,
  performance: 45,
  authority: 52,
  seo_score: 58,
  competitors: 62,
  competitor_error: 62,
  ranking: 68,
  radar: 70,
  keyword_analysis: 73,
  ai_strategy: 76,
  // The AI modules run in parallel and arrive in any order (see AI_STEPS below)
  fixes: 80,
  ai_schema: 80,
  ai_expanded_content: 80,
  report: 96,
  done: 100,
};

const AI_STEPS = ["fixes", "ai_schema", "ai_expanded_content"];

/**
 * Next percentage for an incoming scan event. Never goes backwards (events such as the
 * parallel AI modules arrive in any order); each AI module advances the bar by 4 points.
 */
export function advanceProgress(prev: { percentage: number } | null, step: string): number {
  const current = prev?.percentage ?? 0;
  if (AI_STEPS.includes(step)) return Math.min(90, Math.max(current, 76) + 4);
  return Math.max(current, stepMap[step] ?? 0);
}

/** What the scan is doing after each event (the event names what has just finished). */
const STEP_MESSAGES: Record<string, string> = {
  start: "Download della pagina",
  scrape: "Controlli on-page, sicurezza e tecnici",
  onpage_errors: "Controlli tecnici",
  technical: "Analisi della sitemap",
  target_keyword_analysis: "Analisi della sitemap",
  sitemap_analysis: "Misurazione performance con PageSpeed (fino a 90 s)",
  performance: "Segnali di fiducia",
  authority: "Calcolo del punteggio",
  seo_score: "Analisi AI e competitor in corso (1–3 minuti)",
  competitors: "Confronto con il competitor",
  competitor_error: "Generazione fix e contenuti AI",
  ranking: "Confronto con il competitor",
  radar: "Analisi delle keyword",
  keyword_analysis: "Strategia AI contro il competitor",
  ai_strategy: "Generazione fix e contenuti AI",
  fixes: "Generazione contenuti AI",
  ai_schema: "Generazione contenuti AI",
  ai_expanded_content: "Generazione contenuti AI",
  report: "Salvataggio per la chat",
  done: "Scansione completata",
};

/** The quick scan stops after the score: only the save for the chat is left. */
const QUICK_MESSAGES: Record<string, string> = { seo_score: "Salvataggio per la chat" };

export function ScanProgress({ progress, mode = "full" }: { progress: ScanProgress | null; mode?: "quick" | "full" }) {
  if (!progress) return null;

  const isDone = progress.step === "done";
  const percentage = isDone ? 100 : progress.percentage || stepMap[progress.step] || 0;
  const allAiDone = AI_STEPS.includes(progress.step) && percentage >= 88;
  const message =
    (mode === "quick" && QUICK_MESSAGES[progress.step]) ||
    (allAiDone ? "Compilazione del report finale con roadmap" : STEP_MESSAGES[progress.step]) ||
    progress.message;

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
