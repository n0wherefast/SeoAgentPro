"use client";

import type { ReactNode } from "react";
import { FiFileText } from "react-icons/fi";
import { SEO_RULES, pageWordCount } from "@/lib/seoRules";
import { Badge, CollapsibleCard, Dot, SectionLabel, StatTile, cn, scoreTone, type Tone } from "../ui";

interface ScrapeData {
  url?: string;
  title?: string;
  meta_description?: string;
  headings?: Record<string, string[]>;
  images?: Array<{ alt?: string; src?: string; has_alt?: boolean }>;
  paragraphs?: string[];
  canonical?: string | null;
  canonical_url?: string | null;
  robots_txt_found?: boolean | null;
  robots_found?: boolean | null;
  sitemap_found?: boolean | null;
  https?: boolean | null;
  performance_score?: number | null;
  perf_score?: number | null;
  structured_data_present?: boolean | null;
  structured?: boolean | null;
  html_lang?: string | null;
  robots?: string | null;
  keywords?: string | null;
  favicon?: string | null;
  meta_viewport?: boolean | null;
  word_count?: number;
  text_ratio?: number;
  links?: Array<{ href: string; text: string; is_external: boolean }>;
  twitter_card?: Record<string, string>;
  social_tags?: Record<string, string | null>;
  compression?: boolean;
  images_count?: number;
  missing_alt_count?: number;
  links_internal?: number;
  links_external?: number;
  tech_stack?: string;
  scripts_count?: number;
  page_size_kb?: number;
  has_https?: boolean;
  text_sample?: string;
}

interface Props {
  data: ScrapeData;
  technical?: Record<string, any> | null;
  performance?: Record<string, any> | null;
}

type Level = "good" | "warning" | "bad" | "neutral";
const LEVEL_TONE: Record<Level, Tone> = { good: "success", warning: "warning", bad: "danger", neutral: "neutral" };

/** Fields already shown in detail above, plus raw/internal fields. */
const SUMMARY_SKIP = new Set([
  "headings", "paragraphs", "links", "images", "title", "meta_description", "url", "favicon", "robots", "keywords",
  "tech_stack", "compression", "twitter_card", "social_tags", "images_count", "missing_alt_count", "links_internal",
  "links_external", "scripts_count", "page_size_kb", "has_https", "text_sample",
  "html_content", "raw_html", "body_html", "page_source", "scraper_used", "content",
]);

function CheckTile({ label, value, level }: { label: string; value: ReactNode; level: Level }) {
  const tone = LEVEL_TONE[level];
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-raised/40 px-3 py-2.5">
      <span className="text-xs text-ink-muted">{label}</span>
      <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
        <Dot tone={tone} />
        {value}
      </span>
    </div>
  );
}

function MetaBlock({ label, length, ok, children }: { label: string; length?: number; ok?: boolean; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-raised/40 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        {typeof length === "number" && length > 0 && <Badge tone={ok ? "success" : "warning"}>{length} caratteri</Badge>}
      </div>
      {children}
    </div>
  );
}

function formatSummaryValue(value: unknown): ReactNode {
  if (value === null || typeof value === "undefined") return <span className="italic text-ink-subtle">n/d</span>;
  if (typeof value === "boolean") return value ? "Sì" : "No";
  if (typeof value === "object") {
    const json = JSON.stringify(value, null, 2);
    return json.length > 500 ? json.slice(0, 500) + "…" : json;
  }
  const str = String(value);
  return str.length > 500 ? str.slice(0, 500) + "…" : str;
}

export function ScrapingSection({ data, technical, performance }: Props) {
  const wordCount = pageWordCount(data);
  const { titleMin, titleMax, descriptionMin, descriptionMax, minWords } = SEO_RULES;

  const titleLength = data.title?.length || 0;
  const descLength = data.meta_description?.length || 0;
  const isTitleOptimal = titleLength >= titleMin && titleLength <= titleMax;
  const isDescOptimal = descLength >= descriptionMin && descLength <= descriptionMax;

  const totalHeadings = data.headings ? Object.values(data.headings).reduce((sum, arr) => sum + (arr?.length || 0), 0) : 0;
  const h1Count = data.headings?.h1?.length || 0;

  // Prefer the dedicated technical / performance payloads when available
  const canonical = technical?.canonical ?? data.canonical ?? data.canonical_url ?? null;
  const robotsFound = technical?.robots_txt_found ?? data.robots_txt_found ?? data.robots_found ?? null;
  const sitemapFound =
    technical && typeof technical.sitemap_found !== "undefined" ? technical.sitemap_found : data.sitemap_found ?? null;
  const https = technical?.https ?? data.https ?? null;
  const perfScore: number | null = performance?.performance_score ?? performance?.score ?? data.performance_score ?? data.perf_score ?? null;
  const structured =
    technical && typeof technical.structured_data_present !== "undefined"
      ? technical.structured_data_present
      : data.structured_data_present ?? null;
  const htmlLang = data.html_lang ?? null;

  const perfLevel: Level = perfScore === null ? "warning" : scoreTone(perfScore) === "success" ? "good" : scoreTone(perfScore) === "warning" ? "warning" : "bad";
  const missingAlt = data.missing_alt_count ?? 0;

  const tags: Array<{ label: string; tone: Tone }> = [];
  if (data.tech_stack) tags.push({ label: `Stack: ${data.tech_stack}`, tone: "info" });
  if (data.compression) tags.push({ label: "Compressione attiva", tone: "success" });
  if (data.social_tags && Object.keys(data.social_tags).length > 0) tags.push({ label: "Open Graph", tone: "neutral" });
  if (data.twitter_card && Object.keys(data.twitter_card).length > 0) tags.push({ label: "Twitter Card", tone: "neutral" });
  if (data.robots) tags.push({ label: `robots: ${data.robots}`, tone: "neutral" });
  if (data.keywords) tags.push({ label: `keywords: ${data.keywords}`, tone: "neutral" });

  const summaryRows = Object.entries(data).filter(([key]) => !SUMMARY_SKIP.has(key));

  return (
    <CollapsibleCard
      title="Dati estratti dalla pagina"
      description="Ciò che i motori di ricerca leggono: metadati, struttura, contenuti e risorse"
      icon={FiFileText}
    >
      <div className="space-y-6">
        {/* Metadata */}
        <div className="grid gap-3 md:grid-cols-2">
          <MetaBlock label="URL">
            <p className="break-all font-mono text-sm text-ink">{data.url || "–"}</p>
          </MetaBlock>
          <MetaBlock label="Title tag" length={titleLength} ok={isTitleOptimal}>
            {data.title ? <p className="text-sm text-ink">{data.title}</p> : <p className="text-sm text-rose-300">Mancante</p>}
            {!isTitleOptimal && titleLength > 0 && (
              <p className="mt-2 text-xs text-amber-300">
                {titleLength < titleMin ? `Troppo corto: almeno ${titleMin} caratteri` : `Troppo lungo: massimo ${titleMax} caratteri`}
              </p>
            )}
          </MetaBlock>
        </div>
        <MetaBlock label="Meta description" length={descLength} ok={isDescOptimal}>
          {data.meta_description ? (
            <>
              <p className="text-sm leading-relaxed text-ink">{data.meta_description}</p>
              {!isDescOptimal && (
                <p className="mt-2 text-xs text-amber-300">
                  {descLength < descriptionMin ? `Troppo corta: almeno ${descriptionMin} caratteri` : `Troppo lunga: massimo ${descriptionMax} caratteri`}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-rose-300">Mancante: è importante per il CTR nei risultati di ricerca.</p>
          )}
        </MetaBlock>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Badge key={t.label} tone={t.tone} className="max-w-full truncate">
                {t.label}
              </Badge>
            ))}
          </div>
        )}

        {/* Content and resources */}
        <div>
          <SectionLabel>Contenuti e risorse</SectionLabel>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Parole" value={wordCount} tone={wordCount >= minWords ? "neutral" : "warning"} hint={wordCount >= minWords ? "Quantità adeguata" : "Contenuto scarso"} />
            <StatTile
              label="Heading"
              value={totalHeadings}
              hint={h1Count === 1 ? "Un solo H1" : h1Count === 0 ? "Nessun H1" : `${h1Count} H1`}
              tone={h1Count === 1 ? "neutral" : "warning"}
            />
            <StatTile label="Paragrafi" value={data.paragraphs?.length || 0} />
            <StatTile
              label="Immagini"
              value={data.images_count ?? 0}
              hint={missingAlt > 0 ? `${missingAlt} senza ALT` : "Tutte con ALT"}
              tone={missingAlt > 0 ? "warning" : "neutral"}
            />
            <StatTile label="Link interni" value={data.links_internal ?? 0} />
            <StatTile label="Link esterni" value={data.links_external ?? 0} />
            <StatTile label="Script" value={data.scripts_count ?? 0} />
            <StatTile label="Peso pagina" value={data.page_size_kb ? `${Math.round(data.page_size_kb)} KB` : "–"} />
          </div>
        </div>

        {/* Key checks */}
        <div>
          <SectionLabel>Controlli principali</SectionLabel>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <CheckTile label="Protocollo" value={https ? "HTTPS" : "HTTP"} level={https ? "good" : "bad"} />
            <CheckTile label="Canonical" value={canonical ? "Presente" : "Assente"} level={canonical ? "good" : "warning"} />
            <CheckTile label="robots.txt" value={robotsFound ? "Sì" : "No"} level={robotsFound ? "good" : "warning"} />
            <CheckTile
              label="Sitemap"
              value={sitemapFound === true ? "Sì" : sitemapFound === false ? "No" : "–"}
              level={sitemapFound === true ? "good" : sitemapFound === false ? "warning" : "neutral"}
            />
            <CheckTile label="Dati strutturati" value={structured ? "Sì" : "No"} level={structured ? "good" : "warning"} />
            <CheckTile label="Lingua (lang)" value={htmlLang ?? "–"} level={htmlLang ? "good" : "warning"} />
            <CheckTile label="Performance" value={perfScore !== null ? perfScore : "–"} level={perfLevel} />
          </div>
        </div>

        {/* Headings */}
        {data.headings && totalHeadings > 0 && (
          <div>
            <SectionLabel>Struttura heading</SectionLabel>
            <div className="grid gap-3 md:grid-cols-3">
              {(["h1", "h2", "h3"] as const).map((tag) => {
                const values = data.headings?.[tag] || [];
                return (
                  <div key={tag} className="rounded-lg border border-line bg-raised/40 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold uppercase text-ink">{tag}</span>
                      <Badge>{values.length}</Badge>
                    </div>
                    {values.length > 0 ? (
                      <ul className="space-y-1 text-xs text-ink-muted">
                        {values.slice(0, 3).map((h, i) => (
                          <li key={i} className="truncate">
                            {h}
                          </li>
                        ))}
                        {values.length > 3 && <li className="text-ink-subtle">+{values.length - 3} altri</li>}
                      </ul>
                    ) : (
                      <p className="text-xs text-ink-subtle">Nessun {tag.toUpperCase()}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Links */}
        {Array.isArray(data.links) && data.links.length > 0 && (
          <details className="group rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">
              Link estratti ({data.links.length})
            </summary>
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
                  {data.links.slice(0, 30).map((l, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="break-all px-3 py-2 font-mono text-ink-muted">
                        <a href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                          {l.href}
                        </a>
                      </td>
                      <td className="px-3 py-2 text-ink">{l.text || <span className="italic text-ink-subtle">senza testo</span>}</td>
                      <td className="px-3 py-2">
                        <Badge tone={l.is_external ? "info" : "neutral"}>{l.is_external ? "Esterno" : "Interno"}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.links.length > 30 && <p className="border-t border-line px-3 py-2 text-xs text-ink-subtle">Mostrati i primi 30 link</p>}
            </div>
          </details>
        )}

        {data.text_sample && (
          <details className="rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Estratto del testo</summary>
            <div className="max-h-60 overflow-y-auto whitespace-pre-line border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted">
              {data.text_sample}
            </div>
          </details>
        )}

        {summaryRows.length > 0 && (
          <details className="rounded-lg border border-line">
            <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Tutti i campi estratti</summary>
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full text-left text-xs">
                <tbody>
                  {summaryRows.map(([key, value]) => (
                    <tr key={key} className={cn("border-t border-line first:border-t-0")}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-ink-muted">{key}</td>
                      <td className="break-all px-3 py-2 text-ink">{formatSummaryValue(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </CollapsibleCard>
  );
}
