"use client";

import type { ReactNode } from "react";
import { FiCheck, FiTarget, FiX } from "react-icons/fi";
import { Badge, CollapsibleCard, EmptyState, Meter, cn, type Tone } from "./ui";

type KeywordPresence = {
  keyword: string;
  in_title: boolean;
  in_meta_description: boolean;
  in_h1: boolean;
  in_h2: boolean;
  in_content: boolean;
  in_url: boolean;
  in_alt_text: boolean;
  content_count: number;
  optimization_score: number; // 0-100
  status: "optimized" | "needs_work" | "missing";
};

type KeywordAnalysis = {
  keywords: KeywordPresence[];
  total_keywords: number;
  keywords_found: number;
  coverage_percent: number;
  summary: string;
};

const STATUS: Record<KeywordPresence["status"], { label: string; tone: Tone }> = {
  optimized: { label: "Ottimizzata", tone: "success" },
  needs_work: { label: "Da migliorare", tone: "warning" },
  missing: { label: "Assente", tone: "danger" },
};

/** The backend decides the status (optimized ≥ 60, needs_work ≥ 30): bar and badge use it, never their own thresholds. */
function keywordStatus(k: KeywordPresence): { label: string; tone: Tone } {
  const status = STATUS[k.status] ?? STATUS.missing;
  // "missing" also covers weak matches (score 1-29): call it absent only when nothing was found
  if (k.status === "missing" && k.optimization_score > 0) return { label: "Debole", tone: "danger" };
  return status;
}

function Presence({ ok, children }: { ok: boolean; children?: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1", ok ? "text-emerald-400" : "text-ink-subtle")}>
      {ok ? <FiCheck className="h-3.5 w-3.5" aria-label="Presente" /> : <FiX className="h-3.5 w-3.5" aria-label="Assente" />}
      {children}
    </span>
  );
}

export function TargetKeywordAnalysis({ analysis }: { analysis: KeywordAnalysis }) {
  const hasKeywords = analysis && Array.isArray(analysis.keywords) && analysis.keywords.length > 0;

  return (
    <CollapsibleCard
      title="Keyword target"
      description="Dove compaiono le keyword indicate nella pagina"
      icon={FiTarget}
      meta={hasKeywords ? <Badge tone="neutral">Copertura {analysis.coverage_percent}%</Badge> : undefined}
    >
      {!hasKeywords ? (
        <EmptyState title="Nessuna keyword target">Inserisci alcune keyword nel form per vedere dove compaiono.</EmptyState>
      ) : (
        <>
          {analysis.summary && <p className="mb-4 text-sm text-ink-muted">{analysis.summary}</p>}
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead className="bg-raised/60 text-xs text-ink-muted">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Keyword</th>
                  {["Title", "Meta", "H1", "H2", "Contenuto", "URL", "ALT"].map((h) => (
                    <th key={h} className="px-3 py-2 text-left font-medium">
                      {h}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-left font-medium">Punteggio</th>
                  <th className="px-3 py-2 text-left font-medium">Stato</th>
                </tr>
              </thead>
              <tbody>
                {analysis.keywords.slice(0, 50).map((k) => {
                  const status = keywordStatus(k);
                  return (
                    <tr key={k.keyword} className="border-t border-line">
                      <td className="px-3 py-2 font-medium text-ink">{k.keyword}</td>
                      <td className="px-3 py-2"><Presence ok={k.in_title} /></td>
                      <td className="px-3 py-2"><Presence ok={k.in_meta_description} /></td>
                      <td className="px-3 py-2"><Presence ok={k.in_h1} /></td>
                      <td className="px-3 py-2"><Presence ok={k.in_h2} /></td>
                      <td className="px-3 py-2">
                        <Presence ok={k.in_content}>{k.in_content && <span className="text-xs tabular-nums">{k.content_count}</span>}</Presence>
                      </td>
                      <td className="px-3 py-2"><Presence ok={k.in_url} /></td>
                      <td className="px-3 py-2"><Presence ok={k.in_alt_text} /></td>
                      <td className="px-3 py-2">
                        <div className="flex w-24 items-center gap-2">
                          <span className="w-7 text-right text-xs tabular-nums text-ink">{k.optimization_score}</span>
                          <Meter value={k.optimization_score} tone={status.tone} />
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {analysis.keywords.length > 50 && (
            <p className="mt-2 text-xs text-ink-subtle">Mostrate le prime 50 keyword su {analysis.total_keywords}</p>
          )}
        </>
      )}
    </CollapsibleCard>
  );
}
