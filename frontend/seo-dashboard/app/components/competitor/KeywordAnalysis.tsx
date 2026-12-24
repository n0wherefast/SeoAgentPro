"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FiArrowRight, FiFileText, FiFlag, FiGrid, FiKey, FiLink } from "react-icons/fi";
import { Badge, CollapsibleCard, SectionLabel, chart, chartTooltip, toneHex, type Tone } from "../ui";

interface ClusterData {
  clusters?: Record<string, string[]>;
  centroids?: string[][];
}

interface KeywordAnalysisData {
  your_keywords?: Array<{ kw: string; score?: number } | string>;
  competitor_keywords?: Array<{ kw: string; score?: number } | string>;
  keyword_overlap?: string[];
  keyword_gap?: string[];
  clusters?: ClusterData | Record<string, string[]> | string[][];
}

interface Props {
  data: KeywordAnalysisData;
}

const ACTION_SUGGESTIONS = [
  "Crea una guida completa su questo tema",
  "Scrivi un articolo di confronto o recensione",
  "Prepara una FAQ dettagliata",
  "Crea un tutorial passo-passo",
  "Scrivi un caso studio con esempi pratici",
  "Prepara una checklist scaricabile",
];

const CLUSTER_TIPS = [
  { icon: FiFileText, title: "Un contenuto per cluster", text: "Ogni cluster diventa una pagina o un articolo dedicato" },
  { icon: FiGrid, title: "Struttura il sito", text: "Usa i cluster come categorie o sezioni" },
  { icon: FiLink, title: "Collega le pagine", text: "Link interni tra keyword dello stesso cluster" },
  { icon: FiFlag, title: "Parti dai gap", text: "Inizia dai cluster con più keyword mancanti" },
];

function normalizeKeywords(keywords: Array<{ kw: string; score?: number } | string> | undefined): string[] {
  return (keywords ?? []).map((k) => (typeof k === "string" ? k : k.kw));
}

function normalizeClusters(raw: KeywordAnalysisData["clusters"]): { clusters: string[][]; centroids: string[][] } {
  if (!raw) return { clusters: [], centroids: [] };
  // { clusters: {...}, centroids: [...] }
  if (!Array.isArray(raw) && "clusters" in raw && typeof raw.clusters === "object") {
    const obj = raw as ClusterData;
    return { clusters: Object.values(obj.clusters || {}), centroids: obj.centroids || [] };
  }
  // legacy: plain array
  if (Array.isArray(raw)) return { clusters: raw, centroids: [] };
  // { 0: [...], 1: [...] }
  return { clusters: Object.values(raw as Record<string, string[]>), centroids: [] };
}

function Chips({ items, tone, limit = 30 }: { items: string[]; tone: Tone; limit?: number }) {
  return (
    <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
      {items.slice(0, limit).map((kw) => (
        <Badge key={kw} tone={tone} className="text-xs">
          {kw}
        </Badge>
      ))}
      {items.length > limit && <span className="px-1.5 py-0.5 text-xs text-ink-subtle">+{items.length - limit} altre</span>}
    </div>
  );
}

export function KeywordAnalysis({ data }: Props) {
  const yourKeywords = normalizeKeywords(data.your_keywords);
  const compKeywords = normalizeKeywords(data.competitor_keywords);
  const gap = data.keyword_gap ?? [];
  const overlap = data.keyword_overlap ?? [];
  const { clusters, centroids } = normalizeClusters(data.clusters);

  const chartData = [
    { name: "Le tue keyword", count: yourKeywords.length, fill: chart.you },
    { name: "Keyword competitor", count: compKeywords.length, fill: chart.competitor },
    { name: "In comune", count: overlap.length, fill: toneHex.neutral },
    { name: "Gap (ti mancano)", count: gap.length, fill: toneHex.warning },
  ];

  return (
    <CollapsibleCard
      title="Analisi keyword"
      description={`${gap.length} keyword mancanti, ${overlap.length} in comune`}
      icon={FiKey}
    >
      <div className="space-y-6">
        <div className="h-56 rounded-lg border border-line bg-canvas/40 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} horizontal={false} />
              <XAxis type="number" stroke={chart.axis} fontSize={12} tickLine={false} axisLine={{ stroke: chart.grid }} allowDecimals={false} />
              <YAxis dataKey="name" type="category" width={140} stroke={chart.axis} fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip {...chartTooltip} />
              <Bar dataKey="count" name="Keyword" radius={[0, 4, 4, 0]} maxBarSize={28}>
                {chartData.map((d) => (
                  <Cell key={d.name} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {gap.length > 0 && (
            <div>
              <SectionLabel>Keyword che ti mancano ({gap.length})</SectionLabel>
              <Chips items={gap} tone="warning" />
            </div>
          )}
          {overlap.length > 0 && (
            <div>
              <SectionLabel>Keyword in comune ({overlap.length})</SectionLabel>
              <Chips items={overlap} tone="neutral" />
            </div>
          )}
        </div>

        {clusters.length > 0 && (
          <div className="space-y-4">
            <SectionLabel>Cluster tematici ({clusters.length})</SectionLabel>
            <div className="rounded-lg border border-line bg-raised/30 p-4">
              <p className="text-sm text-ink-muted">
                I cluster raggruppano keyword simili per argomento: ognuno è un tema su cui creare contenuti.
              </p>
              <div className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
                {CLUSTER_TIPS.map(({ icon: Icon, title, text }) => (
                  <div key={title} className="flex gap-2.5">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
                    <div>
                      <p className="text-sm text-ink">{title}</p>
                      <p className="text-xs text-ink-muted">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {clusters.slice(0, 6).map((cluster, idx) => {
                const keywords = Array.isArray(cluster) ? cluster : [String(cluster)];
                const centroidTerms = centroids[idx] || [];
                return (
                  <div key={idx} className="flex flex-col overflow-hidden rounded-lg border border-line">
                    <div className="border-b border-line bg-raised/40 px-4 py-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Cluster {idx + 1}</span>
                        <span className="text-xs text-ink-subtle">{keywords.length} keyword</span>
                      </div>
                      {centroidTerms.length > 0 && <p className="mt-0.5 text-sm font-medium text-ink">{centroidTerms.slice(0, 3).join(" · ")}</p>}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {keywords.slice(0, 8).map((kw, kwIdx) => (
                          <Badge key={kwIdx}>{kw}</Badge>
                        ))}
                        {keywords.length > 8 && <span className="text-xs text-ink-subtle">+{keywords.length - 8}</span>}
                      </div>
                      <p className="mt-auto flex items-center gap-1.5 border-t border-line pt-2.5 text-xs text-ink-muted">
                        <FiArrowRight className="h-3.5 w-3.5 text-accent" />
                        {ACTION_SUGGESTIONS[idx % ACTION_SUGGESTIONS.length]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </CollapsibleCard>
  );
}
