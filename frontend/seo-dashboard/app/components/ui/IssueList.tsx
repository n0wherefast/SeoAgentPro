"use client";

import { useState, type ReactNode } from "react";
import { FiAlertCircle, FiAlertTriangle, FiChevronDown, FiInfo } from "react-icons/fi";
import { Badge, cn } from "./index";
import { difficultyInfo, severityLabel, severityRank, severityTone, toneText, type Tone } from "./tones";

export interface Issue {
  id?: string;
  title: string;
  description?: ReactNode;
  severity?: string;
  fix?: ReactNode;
  code?: string;
  penalty?: number;
  difficulty?: string;
  /** Extra badges after severity / difficulty. */
  meta?: ReactNode;
}

const SEVERITY_ICON: Record<Tone, typeof FiInfo> = {
  danger: FiAlertCircle,
  warning: FiAlertTriangle,
  info: FiInfo,
  neutral: FiInfo,
  success: FiInfo,
  accent: FiInfo,
};

/** Expandable, severity-sorted list of problems with fix and code snippet. */
export function IssueList({ issues, sort = true }: { issues: Issue[]; sort?: boolean }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const list = sort ? [...issues].sort((a, b) => severityRank(a.severity) - severityRank(b.severity)) : issues;

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
      {list.map((issue, i) => {
        const tone = severityTone(issue.severity);
        const Icon = SEVERITY_ICON[tone];
        const diff = difficultyInfo(issue.difficulty);
        const expandable = Boolean(issue.fix || issue.code);
        const isOpen = open.has(i);
        return (
          <li key={issue.id ?? i}>
            <button
              type="button"
              onClick={() => expandable && toggle(i)}
              aria-expanded={expandable ? isOpen : undefined}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-3 text-left",
                expandable ? "transition-colors hover:bg-raised/40" : "cursor-default"
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", toneText[tone])} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium text-ink">{issue.title}</span>
                  {issue.severity && <Badge tone={tone}>{severityLabel(issue.severity)}</Badge>}
                  {diff && <Badge tone="neutral">{diff.label}</Badge>}
                  {typeof issue.penalty === "number" && issue.penalty > 0 && (
                    <Badge tone="neutral">−{issue.penalty} pt</Badge>
                  )}
                  {issue.meta}
                </div>
                {issue.description && <p className="mt-1 text-sm text-ink-muted">{issue.description}</p>}
              </div>
              {expandable && (
                <FiChevronDown className={cn("mt-0.5 h-4 w-4 shrink-0 text-ink-subtle transition-transform", isOpen && "rotate-180")} />
              )}
            </button>
            {expandable && isOpen && (
              <div className="space-y-3 pb-4 pl-11 pr-4">
                {issue.fix && (
                  <div className="rounded-lg border border-line bg-raised/40 px-3 py-2.5">
                    <p className="mb-1 text-xs font-medium text-accent">Come risolvere</p>
                    <div className="text-sm text-ink-muted">{issue.fix}</div>
                  </div>
                )}
                {issue.code && (
                  <pre className="overflow-x-auto rounded-lg border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-ink">
                    {issue.code}
                  </pre>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
