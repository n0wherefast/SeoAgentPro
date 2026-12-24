"use client";

import { Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { FiTarget } from "react-icons/fi";
import { Badge, CollapsibleCard, SectionLabel, StatTile, chart, chartTooltip } from "../ui";

interface RadarDataset {
  label: string;
  data: number[];
}

interface Props {
  labels: string[];
  datasets: RadarDataset[];
}

function Bar({ value, color, strong }: { value: number; color: string; strong: boolean }) {
  return (
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color, opacity: strong ? 1 : 0.55 }}
      />
    </div>
  );
}

export function CompetitorRadar({ labels, datasets }: Props) {
  // Match datasets by name, the backend label wording may vary
  const yourDataset = datasets.find((d) => /you|tuo/i.test(d.label));
  const compDataset = datasets.find((d) => /comp/i.test(d.label));

  const radarChartData = labels.map((label, idx) => ({
    metric: label,
    you: yourDataset?.data[idx] ?? 0,
    competitor: compDataset?.data[idx] ?? 0,
  }));

  if (radarChartData.length === 0) return null;

  const yourTotal = radarChartData.reduce((sum, d) => sum + d.you, 0);
  const compTotal = radarChartData.reduce((sum, d) => sum + d.competitor, 0);
  const maxPossible = labels.length * 100;

  return (
    <CollapsibleCard title="Radar delle metriche" description="Più ampia è l'area, migliore è il profilo complessivo" icon={FiTarget}>
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="h-96 rounded-lg border border-line bg-canvas/40 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarChartData} cx="50%" cy="50%" outerRadius="72%">
                <PolarGrid stroke={chart.grid} />
                <PolarAngleAxis dataKey="metric" fontSize={12} tick={{ fill: chart.axis }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} stroke={chart.grid} tick={false} axisLine={false} tickCount={5} />
                <Radar name="Il tuo sito" dataKey="you" stroke={chart.you} fill={chart.you} fillOpacity={0.25} strokeWidth={2} />
                <Radar name="Competitor" dataKey="competitor" stroke={chart.competitor} fill={chart.competitor} fillOpacity={0.15} strokeWidth={2} />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12, color: chart.axis }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Copertura tuo sito" value={`${Math.round((yourTotal / maxPossible) * 100)}%`} hint={`${yourTotal} / ${maxPossible} punti`} tone="accent" />
              <StatTile label="Copertura competitor" value={`${Math.round((compTotal / maxPossible) * 100)}%`} hint={`${compTotal} / ${maxPossible} punti`} tone="info" />
            </div>

            <div>
              <SectionLabel>Dettaglio per metrica</SectionLabel>
              <ul className="space-y-3">
                {radarChartData.map((item) => {
                  const diff = item.you - item.competitor;
                  return (
                    <li key={item.metric}>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-sm text-ink">{item.metric}</span>
                        <Badge tone={diff > 0 ? "success" : diff < 0 ? "warning" : "neutral"}>
                          {diff > 0 ? `+${diff}` : diff < 0 ? `−${Math.abs(diff)}` : "Pari"}
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-10 text-[11px] text-ink-subtle">Tu</span>
                          <Bar value={item.you} color={chart.you} strong={diff >= 0} />
                          <span className="w-8 text-right font-mono text-xs tabular-nums text-ink-muted">{item.you}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-10 text-[11px] text-ink-subtle">Comp.</span>
                          <Bar value={item.competitor} color={chart.competitor} strong={diff <= 0} />
                          <span className="w-8 text-right font-mono text-xs tabular-nums text-ink-muted">{item.competitor}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </CollapsibleCard>
  );
}
