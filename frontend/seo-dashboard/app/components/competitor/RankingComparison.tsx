"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FiAward, FiTrendingDown, FiTrendingUp } from "react-icons/fi";
import { Alert, CollapsibleCard, SectionLabel, StatTile, chart, chartTooltip, type Tone } from "../ui";

interface ScoreSet {
  authority?: number | null;
  content?: number | null;
  performance?: number | null;
  technical?: number | null;
  keyword_coverage?: number | null;
}

interface RankingData {
  my_overall: number;
  comp_overall: number;
  my_scores: ScoreSet;
  comp_scores: ScoreSet;
  winner: string;
  delta?: Record<string, number | null>;
}

const METRICS = [
  { key: "authority", label: "Segnali di fiducia" },
  { key: "content", label: "Contenuti" },
  { key: "performance", label: "Performance" },
  { key: "technical", label: "Tecnica" },
  { key: "keyword_coverage", label: "Keyword" },
] as const;

type MetricDelta = { key: string; label: string; you: number; comp: number };

function DeltaList({ items, positive }: { items: MetricDelta[]; positive: boolean }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
      {items.map((m) => (
        <li key={m.key} className="flex items-center justify-between px-3 py-2 text-sm">
          <span className="text-ink-muted">{m.label}</span>
          <span className="font-mono text-xs tabular-nums text-ink">
            {m.you} vs {m.comp}{" "}
            <span className={positive ? "text-emerald-400" : "text-amber-400"}>
              ({positive ? "+" : "−"}
              {Math.abs(m.you - m.comp)})
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Plain-language reading of the comparison, like a data analyst would write it. */
function DataAnalysisInsight({ ranking, myScores, compScores }: { ranking: RankingData; myScores: ScoreSet; compScores: ScoreSet }) {
  const metrics = METRICS.map((m) => ({ ...m, you: myScores[m.key] ?? 0, comp: compScores[m.key] ?? 0 }));

  const strengths = metrics.filter((m) => m.you > m.comp && m.you > 0);
  const weaknesses = metrics.filter((m) => m.comp > m.you && m.comp > 0);
  const ties = metrics.filter((m) => m.you === m.comp && m.you > 0);

  const biggestGap = [...weaknesses].sort((a, b) => b.comp - b.you - (a.comp - a.you))[0];
  const biggestAdvantage = [...strengths].sort((a, b) => b.you - b.comp - (a.you - a.comp))[0];

  const overallDiff = ranking.my_overall - ranking.comp_overall;
  const overallDiffPercent = ranking.comp_overall > 0 ? Math.abs(Math.round((overallDiff / ranking.comp_overall) * 100)) : 0;

  const verdict: { tone: Tone; title: string; text: string } =
    ranking.winner === "you"
      ? {
          tone: "success",
          title: "Il tuo sito è in vantaggio",
          text: `Punteggio complessivo ${ranking.my_overall} contro ${ranking.comp_overall}${overallDiffPercent > 0 ? ` (+${overallDiffPercent}%)` : ""}.`,
        }
      : ranking.winner === "competitor"
        ? {
            tone: "warning",
            title: "Il competitor è in vantaggio",
            text: `Punteggio complessivo ${ranking.comp_overall} contro il tuo ${ranking.my_overall}${overallDiffPercent > 0 ? ` (−${overallDiffPercent}%)` : ""}.`,
          }
        : { tone: "info", title: "Situazione di parità", text: `Punteggi molto simili: ${ranking.my_overall} contro ${ranking.comp_overall}.` };

  const insights: string[] = [];
  if (biggestGap)
    insights.push(`Priorità massima: migliora ${biggestGap.label}, dove hai un divario di ${biggestGap.comp - biggestGap.you} punti.`);
  if (biggestAdvantage)
    insights.push(`Consolida il vantaggio in ${biggestAdvantage.label} (+${biggestAdvantage.you - biggestAdvantage.comp} punti).`);
  if (weaknesses.length === 0 && strengths.length > 0)
    insights.push("Nessuna area critica: mantieni i punti di forza e continua a monitorare il competitor.");
  if (ranking.winner === "competitor" && overallDiffPercent > 20)
    insights.push(`Divario significativo (${overallDiffPercent}%): serve un piano d'azione strutturato.`);
  if (ties.length > 0) insights.push(`Parità in ${ties.map((t) => t.label).join(", ")}: piccoli miglioramenti possono fare la differenza.`);

  return (
    <div className="space-y-4">
      <Alert tone={verdict.tone} title={verdict.title}>
        {verdict.text}
      </Alert>

      {(strengths.length > 0 || weaknesses.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {strengths.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <FiTrendingUp className="h-3.5 w-3.5 text-emerald-400" /> Punti di forza ({strengths.length})
              </p>
              <DeltaList items={strengths} positive />
            </div>
          )}
          {weaknesses.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <FiTrendingDown className="h-3.5 w-3.5 text-amber-400" /> Dove il competitor ti supera ({weaknesses.length})
              </p>
              <DeltaList items={weaknesses} positive={false} />
            </div>
          )}
        </div>
      )}

      {insights.length > 0 && (
        <div>
          <SectionLabel>Indicazioni per la strategia</SectionLabel>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            {insights.map((text) => (
              <li key={text} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink-subtle" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface Props {
  ranking: RankingData;
  keywordGapCount: number;
}

export function RankingComparison({ ranking, keywordGapCount }: Props) {
  const myScores = ranking.my_scores ?? {};
  const compScores = ranking.comp_scores ?? {};

  const rankingData = [
    { metric: "Complessivo", you: ranking.my_overall ?? 0, competitor: ranking.comp_overall ?? 0 },
    ...METRICS.map((m) => ({ metric: m.label, you: myScores[m.key] ?? 0, competitor: compScores[m.key] ?? 0 })),
  ];

  const winnerLabel = ranking.winner === "you" ? "Tu" : ranking.winner === "competitor" ? "Competitor" : "Parità";

  return (
    <CollapsibleCard title="Confronto punteggi" description="Il tuo sito e il competitor, metrica per metrica (0–100)" icon={FiAward}>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile label="Il tuo punteggio" value={ranking.my_overall} tone="accent" />
          <StatTile label="Competitor" value={ranking.comp_overall} tone="info" />
          <StatTile label="In vantaggio" value={winnerLabel} tone={ranking.winner === "you" ? "success" : ranking.winner === "competitor" ? "warning" : "neutral"} />
          <StatTile label="Keyword gap" value={keywordGapCount} hint="Keyword del competitor assenti da te" />
        </div>

        <div className="h-80 rounded-lg border border-line bg-canvas/40 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rankingData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} vertical={false} />
              <XAxis dataKey="metric" stroke={chart.axis} fontSize={12} tickLine={false} axisLine={{ stroke: chart.grid }} />
              <YAxis stroke={chart.axis} fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 12, color: chart.axis }} />
              <Bar dataKey="you" fill={chart.you} name="Il tuo sito" radius={[4, 4, 0, 0]} maxBarSize={36} />
              <Bar dataKey="competitor" fill={chart.competitor} name="Competitor" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <details className="rounded-lg border border-line">
          <summary className="cursor-pointer px-4 py-2.5 text-sm text-ink-muted hover:text-ink">Come leggere le metriche</summary>
          <dl className="grid gap-x-6 gap-y-2 border-t border-line px-4 py-3 text-sm md:grid-cols-2">
            {[
              ["Complessivo", "Media pesata di tutte le metriche"],
              ["Segnali di fiducia", "HTTPS, dati strutturati, metadati social, canonical, link (senza dati sui backlink)"],
              ["Contenuti", "Quantità e struttura dei contenuti testuali"],
              ["Performance", "Velocità di caricamento (PageSpeed)"],
              ["Tecnica", "Canonical, robots.txt, sitemap, HTTPS"],
              ["Keyword", "Quanto i termini principali della pagina compaiono in title, meta e heading"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-ink">{k}</dt>
                <dd className="text-xs text-ink-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </details>

        <DataAnalysisInsight ranking={ranking} myScores={myScores} compScores={compScores} />
      </div>
    </CollapsibleCard>
  );
}
