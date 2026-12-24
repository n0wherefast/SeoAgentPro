import { FiMap } from "react-icons/fi";
import { Alert, CollapsibleCard, StatTile } from "../ui";

interface SitemapAnalysisProps {
  data: any;
}

export function SitemapAnalysis({ data }: SitemapAnalysisProps) {
  if (!data) return null;
  const errors: string[] = data.errors ?? [];
  const invalid: any[] = data.invalid ?? [];
  const urls: string[] = data.urls ?? [];

  return (
    <CollapsibleCard title="Sitemap" description="Struttura e validità degli URL dichiarati" icon={FiMap} defaultOpen={false}>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Tipo" value={<span className="text-base">{data.is_index ? "Sitemap index" : "Sitemap"}</span>} />
        <StatTile label="URL totali" value={data.total_urls ?? 0} />
        <StatTile label="URL non validi" value={invalid.length} tone={invalid.length ? "warning" : "success"} />
      </div>

      {data.sitemap_url && (
        <p className="mt-4 text-xs text-ink-muted">
          Sorgente: <span className="break-all font-mono text-ink">{data.sitemap_url}</span>
        </p>
      )}

      {errors.length > 0 && (
        <Alert tone="danger" title="Errori" className="mt-4">
          <ul className="list-disc space-y-0.5 pl-4">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </Alert>
      )}

      {invalid.length > 0 && (
        <Alert tone="warning" title="URL non validi (campione)" className="mt-4">
          <ul className="space-y-0.5">
            {invalid.slice(0, 10).map((inv, i) => (
              <li key={i} className="break-all font-mono text-xs">
                {inv.url} {inv.status ? `(status ${inv.status})` : inv.error ? `(errore: ${inv.error})` : null}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {urls.length > 0 && (
        <details className="mt-4 rounded-lg border border-line">
          <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Mostra URL ({urls.length})</summary>
          <ul className="max-h-56 space-y-1 overflow-y-auto border-t border-line px-4 py-3 font-mono text-xs text-ink-muted">
            {urls.slice(0, 50).map((u, i) => (
              <li key={i} className="break-all">
                {u}
              </li>
            ))}
            {urls.length > 50 && <li className="text-ink-subtle">…e altri {urls.length - 50}</li>}
          </ul>
        </details>
      )}
    </CollapsibleCard>
  );
}
