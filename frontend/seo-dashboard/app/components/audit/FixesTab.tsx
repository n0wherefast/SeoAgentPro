import { FiCode } from "react-icons/fi";
import { Badge, Card, EmptyState, severityLabel, severityTone } from "../ui";

type Fix = { issue_id?: string; explanation?: string; code_snippet?: string };
type Issue = { id?: string; description?: string; severity?: string };

/** Structured AI fixes (one per issue, with code adapted to the detected stack). */
export function FixesTab({ fixes, issues }: { fixes: Fix[]; issues: Issue[] }) {
  const byId = new Map(issues.filter((i) => i.id).map((i) => [i.id as string, i]));
  const failed = fixes.length === 1 && (fixes[0].issue_id === "ai_error" || fixes[0].issue_id === "ai_parse_error");

  return (
    <Card
      title="Fix generati dall'AI"
      description="Una correzione per problema, con codice adattato allo stack del sito"
      icon={FiCode}
      actions={!failed ? <Badge>{fixes.length}</Badge> : undefined}
    >
      {fixes.length > 0 && !failed ? (
        <ol className="space-y-3">
          {fixes.map((fix, idx) => {
            const issue = fix.issue_id ? byId.get(fix.issue_id) : undefined;
            return (
              <li key={idx} className="overflow-hidden rounded-lg border border-line">
                <div className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-md border border-line-strong px-1 text-[11px] tabular-nums text-ink-muted">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink">{issue?.description || fix.issue_id || "Correzione"}</span>
                      {issue?.severity && <Badge tone={severityTone(issue.severity)}>{severityLabel(issue.severity)}</Badge>}
                    </div>
                    {fix.explanation && <p className="mt-1 text-sm text-ink-muted">{fix.explanation}</p>}
                  </div>
                </div>
                {fix.code_snippet && (
                  <pre className="overflow-x-auto border-t border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">{fix.code_snippet}</pre>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState icon={FiCode} title={failed ? "Fix non generati" : "Nessun fix generato"}>
          {failed ? fixes[0].explanation : "Non ci sono problemi da correggere, oppure l'AI non ha prodotto correzioni."}
        </EmptyState>
      )}
    </Card>
  );
}
