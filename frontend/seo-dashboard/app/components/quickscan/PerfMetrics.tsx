"use client";

import { FiActivity } from "react-icons/fi";
import { Badge, CollapsibleCard, cn, toneFill, type Tone } from "../ui";

interface PerfMetricsProps {
  metrics?: {
    [key: string]: {
      numeric?: number | null;
      display?: string | null;
    } | null;
  };
}

const METRIC_LABELS: Record<string, { name: string; short: string }> = {
  first_contentful_paint: { name: "First Contentful Paint", short: "FCP" },
  speed_index: { name: "Speed Index", short: "SI" },
  largest_contentful_paint: { name: "Largest Contentful Paint", short: "LCP" },
  cumulative_layout_shift: { name: "Cumulative Layout Shift", short: "CLS" },
  total_blocking_time: { name: "Total Blocking Time", short: "TBT" },
  time_to_first_byte: { name: "Time to First Byte", short: "TTFB" },
};

/**
 * Lighthouse thresholds. PageSpeed's numericValue is in milliseconds for every timing
 * metric; CLS is unitless.
 */
const METRIC_THRESHOLDS: Record<string, { good: number; poor: number; fmt: (v: number) => string }> = {
  largest_contentful_paint: { good: 2500, poor: 4000, fmt: (v) => `${v / 1000}s` },
  first_contentful_paint: { good: 1800, poor: 3000, fmt: (v) => `${v / 1000}s` },
  speed_index: { good: 3400, poor: 5800, fmt: (v) => `${v / 1000}s` },
  total_blocking_time: { good: 200, poor: 600, fmt: (v) => `${v}ms` },
  cumulative_layout_shift: { good: 0.1, poor: 0.25, fmt: (v) => `${v}` },
  time_to_first_byte: { good: 800, poor: 1800, fmt: (v) => `${v / 1000}s` },
};

function metricStatus(metric: string, value: number | null | undefined): { tone: Tone; label: string; band: number } {
  const t = METRIC_THRESHOLDS[metric];
  if (!t || value == null || Number.isNaN(value)) return { tone: "neutral", label: "N/D", band: -1 };
  if (value <= t.good) return { tone: "success", label: "Buono", band: 0 };
  if (value <= t.poor) return { tone: "warning", label: "Da migliorare", band: 1 };
  return { tone: "danger", label: "Scarso", band: 2 };
}

const BAND_TONES: Tone[] = ["success", "warning", "danger"];

export function PerfMetrics({ metrics }: PerfMetricsProps) {
  if (!metrics || Object.keys(metrics).length === 0) return null;

  return (
    <CollapsibleCard title="Metriche di performance" description="Core Web Vitals e tempi di caricamento (PageSpeed, mobile)" icon={FiActivity}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Object.entries(metrics).map(([key, value]) => {
          if (!value) return null;
          const label = METRIC_LABELS[key] ?? { name: key, short: "" };
          const t = METRIC_THRESHOLDS[key];
          const status = metricStatus(key, value.numeric);
          return (
            <div key={key} className="rounded-lg border border-line bg-raised/40 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-ink-muted">{label.short}</p>
                  <p className="text-[11px] text-ink-subtle">{label.name}</p>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value.display ?? "–"}</p>
              {t && (
                <>
                  <div className="mt-3 grid grid-cols-3 gap-1">
                    {BAND_TONES.map((tone, i) => (
                      <div
                        key={tone}
                        className={cn("h-1.5 rounded-full", i === status.band ? toneFill[tone] : "bg-raised")}
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px] tabular-nums text-ink-subtle">
                    <span>≤ {t.fmt(t.good)}</span>
                    <span className="text-center">
                      {t.fmt(t.good)}–{t.fmt(t.poor)}
                    </span>
                    <span className="text-right">&gt; {t.fmt(t.poor)}</span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </CollapsibleCard>
  );
}
