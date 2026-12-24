"use client";

import { useState } from "react";
import { FiCheck, FiChevronDown, FiMinus, FiServer, FiX } from "react-icons/fi";
import { Alert, Badge, CollapsibleCard, SectionLabel, StatTile, cn, scoreTone } from "../ui";
import { IssueList } from "../ui/IssueList";
import { ImageAltSection } from "./ImageAltSection";
import { impactLevel } from "./OnPageProblems";
import {
  CONFIG_CHECKS as configChecks,
  type ConfigCheck,
  type ImageData,
  type TechnicalError,
  type TechnicalFlags,
} from "./technicalChecks";

interface Props {
  technicalFlags?: TechnicalFlags;
  errors?: TechnicalError[];
  images?: ImageData[];
}

/** First defined value among the backend's alternative flag names. */
function pick(flags: TechnicalFlags | undefined, ...keys: string[]): boolean | undefined {
  if (!flags) return undefined;
  for (const k of keys) {
    if (typeof flags[k] !== "undefined") return k === "canonical" ? Boolean(flags[k]) : flags[k];
  }
  return undefined;
}

function CheckRow({ check, value, open, onToggle }: { check: ConfigCheck; value: boolean | undefined; open: boolean; onToggle: () => void }) {
  const passed = value === true;
  const failed = value === false;
  const Icon = check.icon;
  const StatusIcon = passed ? FiCheck : failed ? FiX : FiMinus;
  const statusClass = passed ? "text-emerald-400" : failed ? (check.critical ? "text-rose-400" : "text-amber-400") : "text-ink-subtle";
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-raised/30">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-raised/60"
      >
        <Icon className="h-4 w-4 shrink-0 text-ink-subtle" />
        <span className="flex-1 text-sm text-ink">{check.label}</span>
        <StatusIcon className={cn("h-4 w-4", statusClass)} aria-label={passed ? "Configurato" : failed ? "Mancante" : "Non verificato"} />
        <FiChevronDown className={cn("h-3.5 w-3.5 text-ink-subtle transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-line px-3 py-2.5">
          <p className="mb-1 text-xs font-medium text-ink-muted">{passed ? "Stato attuale" : "Come risolvere"}</p>
          <p className="whitespace-pre-line text-xs leading-relaxed text-ink-muted">
            {passed ? `${check.label} è configurato correttamente.` : check.tip}
          </p>
        </div>
      )}
    </div>
  );
}

export function TechnicalAnalysis({ technicalFlags, errors, images }: Props) {
  const [expandedChecks, setExpandedChecks] = useState<Set<string>>(new Set());
  const [showAllChecks, setShowAllChecks] = useState(false);

  const errorList: TechnicalError[] = Array.isArray(errors) ? errors : (errors as any)?.errors ?? [];

  if (!technicalFlags && errorList.length === 0 && (!images || images.length === 0)) return null;

  const toggleCheck = (key: string) =>
    setExpandedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // The backend has used several names for the same flags over time
  const flags: Record<string, boolean | undefined> = {
    has_https: pick(technicalFlags, "https", "has_https"),
    has_robots_txt: pick(technicalFlags, "robots_txt_found", "has_robots_txt"),
    has_sitemap: pick(technicalFlags, "sitemap_found", "has_sitemap"),
    has_canonical: pick(technicalFlags, "canonical_ok", "canonical"),
    has_viewport: pick(technicalFlags, "meta_viewport", "has_viewport"),
    has_favicon: pick(technicalFlags, "has_favicon", "favicon"),
    has_opengraph: pick(technicalFlags, "open_graph_present", "has_opengraph"),
    has_twitter_card: pick(technicalFlags, "twitter_card_present", "has_twitter_card"),
    has_schema: pick(technicalFlags, "structured_data_present", "has_schema"),
    has_compression: pick(technicalFlags, "has_compression", "compression"),
  };

  const totalChecks = configChecks.length;
  const passedChecks = configChecks.filter((c) => flags[c.key] === true).length;
  // Only explicit failures count: undefined means "not checked"
  const failedChecks = configChecks.filter((c) => flags[c.key] === false).length;
  const criticalFailed = configChecks.filter((c) => c.critical && flags[c.key] === false).length;
  const healthScore = technicalFlags ? Math.round((passedChecks / totalChecks) * 100) : 0;

  const criticalErrors = errorList.filter((e) => e.severity === "error").length;
  const warningErrors = errorList.filter((e) => e.severity === "warning").length;
  const totalPenalty = errorList.reduce((sum, e) => sum + (e.penalty || 0), 0);
  const impact = impactLevel(totalPenalty);

  const criticalChecks = configChecks.filter((c) => c.critical);
  const optionalChecks = configChecks.filter((c) => !c.critical);

  return (
    <CollapsibleCard
      title="Analisi tecnica"
      description="Configurazione del server, SEO tecnico e immagini"
      icon={FiServer}
      meta={
        <>
          {failedChecks > 0 && <Badge tone="warning">{failedChecks} da configurare</Badge>}
          {criticalErrors > 0 && <Badge tone="danger">{criticalErrors === 1 ? "1 errore" : `${criticalErrors} errori`}</Badge>}
          {failedChecks === 0 && criticalErrors === 0 && <Badge tone="success">OK</Badge>}
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatTile label="Configurati" value={`${passedChecks}/${totalChecks}`} tone={passedChecks ? "success" : "neutral"} />
          <StatTile label="Da configurare" value={`${failedChecks}/${totalChecks}`} tone={failedChecks ? "danger" : "neutral"} />
          <StatTile label="Completezza" value={`${healthScore}%`} tone={scoreTone(healthScore)} />
          {(criticalErrors > 0 || warningErrors > 0 || totalPenalty > 0) && (
            <>
              <StatTile label="Errori critici" value={criticalErrors} tone={criticalErrors ? "danger" : "neutral"} />
              <StatTile label="Avvisi" value={warningErrors} tone={warningErrors ? "warning" : "neutral"} />
              <StatTile label="Impatto SEO" value={impact.label} tone={impact.tone} />
            </>
          )}
        </div>

        {(criticalErrors > 0 || criticalFailed > 0) && (
          <Alert tone="danger" title="Azione richiesta">
            {criticalFailed > 0 && <>{criticalFailed === 1 ? "Manca 1 configurazione essenziale. " : `Mancano ${criticalFailed} configurazioni essenziali. `}</>}
            {criticalErrors > 0 && <>{criticalErrors === 1 ? "C'è 1 errore critico da risolvere. " : `Ci sono ${criticalErrors} errori critici da risolvere. `}</>}
            Questi problemi possono impedire l&apos;indicizzazione del sito.
          </Alert>
        )}

        <div>
          <SectionLabel>Configurazioni essenziali</SectionLabel>
          <div className="grid gap-2 md:grid-cols-2">
            {criticalChecks.map((check) => (
              <CheckRow
                key={check.key}
                check={check}
                value={flags[check.key]}
                open={expandedChecks.has(check.key)}
                onToggle={() => toggleCheck(check.key)}
              />
            ))}
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowAllChecks((v) => !v)}
            aria-expanded={showAllChecks}
            className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-subtle transition-colors hover:text-ink-muted"
          >
            Altre configurazioni ({optionalChecks.length})
            <FiChevronDown className={cn("h-3.5 w-3.5 transition-transform", showAllChecks && "rotate-180")} />
          </button>
          {showAllChecks && (
            <div className="grid gap-2 md:grid-cols-2">
              {optionalChecks.map((check) => (
                <CheckRow
                  key={check.key}
                  check={check}
                  value={flags[check.key]}
                  open={expandedChecks.has(check.key)}
                  onToggle={() => toggleCheck(check.key)}
                />
              ))}
            </div>
          )}
        </div>

        {errorList.length > 0 && (
          <div>
            <SectionLabel>Problemi da risolvere ({errorList.length})</SectionLabel>
            <IssueList
              issues={errorList.map((e) => ({
                id: e.id,
                title: e.id,
                description: e.description,
                severity: e.severity,
                fix: e.suggested_fix,
                code: e.snippet_code,
                penalty: e.penalty,
                difficulty: e.difficulty,
              }))}
            />
          </div>
        )}

        <ImageAltSection images={images} />

        {passedChecks === totalChecks && errorList.length === 0 && (
          <Alert tone="success" title="Configurazione completa">
            Tutte le configurazioni tecniche sono corrette e non ci sono problemi da risolvere.
          </Alert>
        )}
      </div>
    </CollapsibleCard>
  );
}
