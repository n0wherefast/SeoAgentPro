"use client";

import { FiList } from "react-icons/fi";
import { Alert, Badge, CollapsibleCard, StatTile } from "../ui";
import { IssueList } from "../ui/IssueList";
import type { TechnicalError } from "./technicalChecks";

interface Props {
  errors: TechnicalError[];
}

/** "Alto / Medio / Basso" SEO impact from the summed penalty points. */
export function impactLevel(totalPenalty: number) {
  if (totalPenalty > 30) return { label: "Alto", tone: "danger" as const };
  if (totalPenalty > 15) return { label: "Medio", tone: "warning" as const };
  return { label: "Basso", tone: "success" as const };
}

export function OnPageProblems({ errors }: Props) {
  // The backend may send either a list or an object wrapping it
  const errorList: TechnicalError[] = Array.isArray(errors) ? errors : (errors as any)?.errors ?? [];

  const criticalCount = errorList.filter((e) => e.severity === "error").length;
  const warningCount = errorList.filter((e) => e.severity === "warning").length;
  const impact = impactLevel(errorList.reduce((sum, e) => sum + (e.penalty || 0), 0));
  const hasErrors = errorList.length > 0;

  return (
    <CollapsibleCard
      title="Problemi on-page"
      description="Title, meta description, heading, immagini e contenuti"
      icon={FiList}
      meta={
        hasErrors ? (
          <>
            {criticalCount > 0 && <Badge tone="danger">{criticalCount === 1 ? "1 critico" : `${criticalCount} critici`}</Badge>}
            {warningCount > 0 && <Badge tone="warning">{warningCount === 1 ? "1 avviso" : `${warningCount} avvisi`}</Badge>}
          </>
        ) : (
          <Badge tone="success">Nessun problema</Badge>
        )
      }
    >
      {hasErrors ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Problemi totali" value={errorList.length} />
            <StatTile label="Critici" value={criticalCount} tone={criticalCount ? "danger" : "neutral"} />
            <StatTile label="Avvisi" value={warningCount} tone={warningCount ? "warning" : "neutral"} />
            <StatTile label="Impatto SEO" value={impact.label} tone={impact.tone} />
          </div>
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
      ) : (
        <Alert tone="success" title="Nessun problema on-page rilevato">
          Nessun errore su title, meta description, heading o attributi ALT delle immagini.
        </Alert>
      )}
    </CollapsibleCard>
  );
}
