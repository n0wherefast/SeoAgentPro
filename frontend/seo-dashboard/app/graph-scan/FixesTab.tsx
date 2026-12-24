import { FiCode } from "react-icons/fi";
import { Badge, Card, EmptyState } from "../components/ui";

export function FixesTab({ data }: { data: any }) {
  const fixes: any[] = Array.isArray(data?.fixes) ? data.fixes : [];

  return (
    <Card title="Fix generati dall'AI" description="Spiegazione e codice pronto da applicare" icon={FiCode} actions={<Badge>{fixes.length}</Badge>}>
      {fixes.length > 0 ? (
        <ol className="space-y-3">
          {fixes.map((fix, idx) => (
            <li key={idx} className="overflow-hidden rounded-lg border border-line">
              <div className="flex items-start gap-3 px-4 py-3">
                <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-md border border-line-strong px-1 text-[11px] tabular-nums text-ink-muted">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-ink">{fix.issue_id}</span>
                    <Badge tone="accent">AI</Badge>
                  </div>
                  {fix.explanation && <p className="mt-1 text-sm text-ink-muted">{fix.explanation}</p>}
                </div>
              </div>
              {fix.code_snippet && (
                <pre className="overflow-x-auto border-t border-line bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">{fix.code_snippet}</pre>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState icon={FiCode} title="Nessun fix generato">
          L&apos;AI non ha prodotto correzioni per questa scansione.
        </EmptyState>
      )}
    </Card>
  );
}
