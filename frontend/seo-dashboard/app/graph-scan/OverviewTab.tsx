"use client";

import { useState } from "react";
import { FiBarChart2, FiCheck, FiCopy, FiDownload, FiExternalLink, FiMap, FiUsers } from "react-icons/fi";
import { linkCounts, pageWordCount } from "@/lib/seoRules";
import { ScoreCards } from "../components/ScoreCards";
import { PerfMetrics } from "../components/quickscan/PerfMetrics";
import { Alert, Badge, Button, Card, SectionLabel, StatTile, type Tone } from "../components/ui";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function OverviewTab({ data }: { data: any }) {
  const [copied, setCopied] = useState(false);
  if (!data) return null;

  const seo = data.seo_data ?? {};
  const { internal, external } = linkCounts(seo);
  const metrics = data.performance_data?.metrics;
  const sitemap = data.sitemap_analysis;
  const competitors: any[] = Array.isArray(data.competitors) ? data.competitors : [];
  const links: any[] = Array.isArray(seo.links) ? seo.links : [];

  const stats: Array<{ label: string; value: string | number; tone?: Tone }> = [
    { label: "Parole", value: pageWordCount(seo) },
    { label: "Lunghezza title", value: seo.title?.length ? `${seo.title.length} car.` : "–" },
    { label: "Tag H1", value: seo.headings?.h1?.length ?? 0, tone: (seo.headings?.h1?.length ?? 0) === 1 ? "neutral" : "warning" },
    { label: "Tag H2", value: seo.headings?.h2?.length ?? 0 },
    { label: "Tag H3", value: seo.headings?.h3?.length ?? 0 },
    { label: "Immagini", value: seo.images_count ?? 0 },
    { label: "Senza ALT", value: seo.missing_alt_count ?? 0, tone: (seo.missing_alt_count ?? 0) > 0 ? "warning" : "neutral" },
    { label: "Link interni", value: internal },
    { label: "Link esterni", value: external },
    { label: "Script", value: seo.scripts_count ?? 0 },
    { label: "Peso pagina", value: seo.page_size_kb ? `${Math.round(seo.page_size_kb)} KB` : "–" },
    { label: "Rapporto testo", value: seo.text_ratio ? `${Math.round(seo.text_ratio)}%` : "–" },
  ];

  const tags: string[] = [];
  if (seo.has_https) tags.push("HTTPS");
  if (seo.html_lang) tags.push(`Lingua: ${seo.html_lang}`);
  if (seo.tech_stack) tags.push(`Stack: ${seo.tech_stack}`);
  if (seo.favicon) tags.push("Favicon");
  if (seo.social_tags && Object.keys(seo.social_tags).length > 0) tags.push("Open Graph");
  if (seo.robots) tags.push(`robots: ${seo.robots}`);
  if (seo.keywords) tags.push(`keywords: ${seo.keywords}`);

  const copySitemap = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sitemap, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="space-y-4">
      <ScoreCards
        data={{
          seo_score: data.seo_score_details ?? data.seo_score,
          performance: data.performance_data,
          authority: data.authority_data,
        }}
      />
      {data.url && <p className="truncate font-mono text-xs text-ink-subtle">{data.url}</p>}

      {metrics && Object.keys(metrics).length > 0 && <PerfMetrics metrics={metrics} />}

      <Card title="Statistiche della pagina" icon={FiBarChart2}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          {stats.map((s) => (
            <StatTile key={s.label} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-line bg-raised/40 p-4">
            <p className="mb-1.5 text-xs font-medium text-ink-muted">Title tag</p>
            <p className="text-sm text-ink">{seo.title || <span className="text-rose-300">Assente</span>}</p>
          </div>
          <div className="rounded-lg border border-line bg-raised/40 p-4">
            <p className="mb-1.5 text-xs font-medium text-ink-muted">Meta description</p>
            <p className="text-sm text-ink">{seo.meta_description || <span className="text-rose-300">Assente</span>}</p>
          </div>
          {seo.canonical && (
            <div className="rounded-lg border border-line bg-raised/40 p-4 md:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-ink-muted">URL canonical</p>
              <p className="break-all font-mono text-sm text-ink">{seo.canonical}</p>
            </div>
          )}
        </div>

        {tags.length > 0 && (
          <div className="mt-6">
            <SectionLabel>Metadati e configurazione</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <Badge key={t} className="max-w-full truncate">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {links.length > 0 && (
          <details className="mt-6 rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Link estratti ({links.length})</summary>
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-raised/60 text-ink-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">URL</th>
                    <th className="px-3 py-2 font-medium">Testo</th>
                    <th className="px-3 py-2 font-medium">Tipo</th>
                  </tr>
                </thead>
                <tbody>
                  {links.slice(0, 20).map((link, idx) => (
                    <tr key={idx} className="border-t border-line">
                      <td className="break-all px-3 py-2 font-mono text-ink-muted">
                        <a href={link.href || link.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                          {link.href || link.url}
                        </a>
                      </td>
                      <td className="px-3 py-2 text-ink">{link.text || <span className="italic text-ink-subtle">senza testo</span>}</td>
                      <td className="px-3 py-2">
                        <Badge tone={link.is_external ? "info" : "neutral"}>{link.is_external ? "Esterno" : "Interno"}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {links.length > 20 && <p className="border-t border-line px-3 py-2 text-xs text-ink-subtle">Mostrati 20 link su {links.length}</p>}
            </div>
          </details>
        )}

        {seo.text_sample && (
          <details className="mt-3 rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Estratto del testo</summary>
            <div className="max-h-60 overflow-y-auto whitespace-pre-line border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted">
              {seo.text_sample}
            </div>
          </details>
        )}
      </Card>

      {competitors.length > 0 && (
        <Card title="Competitor individuati" description="Trovati automaticamente in base al tema del sito" icon={FiUsers} actions={<Badge>{competitors.length}</Badge>}>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
            {competitors.map((comp, idx) => (
              <li key={idx} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
                <div className="min-w-0 sm:w-64 sm:shrink-0">
                  <p className="truncate text-sm font-medium text-ink">{comp.name}</p>
                  <a
                    href={comp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1 truncate font-mono text-xs text-ink-muted hover:text-accent"
                  >
                    <span className="truncate">{comp.url}</span>
                    <FiExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                <p className="flex-1 text-sm text-ink-muted">{comp.snippet || "Nessuna descrizione disponibile"}</p>
                {comp.source && <Badge className="self-start">{comp.source}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {sitemap ? (
        <Card
          title="Sitemap"
          icon={FiMap}
          actions={
            <>
              <Button size="sm" variant="ghost" icon={copied ? FiCheck : FiCopy} onClick={copySitemap}>
                {copied ? "Copiato" : "Copia JSON"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={FiDownload}
                onClick={() => download("sitemap_analysis.json", JSON.stringify(sitemap, null, 2), "application/json")}
              >
                JSON
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={FiDownload}
                onClick={() => download("sitemap_urls.csv", ["url"].concat(sitemap.urls || []).join("\n"), "text/csv")}
              >
                CSV
              </Button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="URL totali" value={sitemap.total_urls ?? 0} />
            <StatTile label="Validi" value={sitemap.urls?.length ?? 0} tone="success" />
            <StatTile label="Non validi" value={sitemap.invalid?.length ?? 0} tone={sitemap.invalid?.length ? "warning" : "neutral"} />
            <StatTile label="Errori" value={sitemap.errors?.length ?? 0} tone={sitemap.errors?.length ? "danger" : "neutral"} />
          </div>
          {sitemap.urls?.length > 0 ? (
            <details className="mt-4 rounded-lg border border-line">
              <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Mostra URL ({sitemap.urls.length})</summary>
              <ul className="max-h-56 space-y-1 overflow-y-auto border-t border-line px-4 py-3 font-mono text-xs text-ink-muted">
                {sitemap.urls.slice(0, 200).map((u: string, i: number) => (
                  <li key={i} className="break-all">
                    {u}
                  </li>
                ))}
                {sitemap.urls.length > 200 && <li className="text-ink-subtle">…e altri</li>}
              </ul>
            </details>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">Nessun URL estratto dalla sitemap.</p>
          )}
        </Card>
      ) : (
        <Alert tone="warning" title="Nessuna sitemap trovata">
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>
              Verifica che il sito abbia un file <span className="font-mono">/sitemap.xml</span> nella root.
            </li>
            <li>Se usi un CMS, generala dal plugin o dal servizio (WordPress, Shopify…).</li>
            <li>Poi esegui di nuovo l&apos;audit.</li>
          </ul>
        </Alert>
      )}
    </div>
  );
}
