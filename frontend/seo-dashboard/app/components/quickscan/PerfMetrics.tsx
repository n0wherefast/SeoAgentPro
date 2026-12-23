
import React from "react";

interface PerfMetricsProps {
  metrics?: {
    [key: string]: {
      numeric?: number | null;
      display?: string | null;
    } | null;
  };
}

const METRIC_LABELS: Record<string, string> = {
  first_contentful_paint: "First Contentful Paint (FCP)",
  speed_index: "Speed Index",
  largest_contentful_paint: "Largest Contentful Paint (LCP)",
  cumulative_layout_shift: "Cumulative Layout Shift (CLS)",
  total_blocking_time: "Total Blocking Time (TBT)",
  time_to_first_byte: "Time to First Byte (TTFB)",
};

// Soglie per le metriche principali (in secondi o unità specifiche)
const METRIC_THRESHOLDS: Record<string, { good: number; needsImprovement: number }> = {
  largest_contentful_paint: { good: 2.5, needsImprovement: 4 }, // secondi
  first_contentful_paint: { good: 1.8, needsImprovement: 3 }, // secondi
  speed_index: { good: 3.4, needsImprovement: 5.8 }, // secondi
  total_blocking_time: { good: 200, needsImprovement: 600 }, // ms
  cumulative_layout_shift: { good: 0.1, needsImprovement: 0.25 }, // unità
  time_to_first_byte: { good: 0.8, needsImprovement: 1.8 }, // secondi
};

function getMetricStatus(metric: string, value: number | null | undefined): { label: string; color: string } {
  if (value == null || isNaN(value)) return { label: "—", color: "gray" };
  const t = METRIC_THRESHOLDS[metric];
  if (!t) return { label: "", color: "gray" };
  // Alcune metriche sono in ms, altre in s
  let v = value;
  if (metric === "total_blocking_time") v = value; // già in ms
  else if (metric === "cumulative_layout_shift") v = value; // unità
  else v = value; // secondi
  if (metric === "cumulative_layout_shift") {
    if (v <= t.good) return { label: "Good", color: "green" };
    if (v <= t.needsImprovement) return { label: "Needs Improvement", color: "orange" };
    return { label: "Poor", color: "red" };
  } else if (metric === "total_blocking_time") {
    if (v <= t.good) return { label: "Good", color: "green" };
    if (v <= t.needsImprovement) return { label: "Needs Improvement", color: "orange" };
    return { label: "Poor", color: "red" };
  } else {
    if (v <= t.good) return { label: "Good", color: "green" };
    if (v <= t.needsImprovement) return { label: "Needs Improvement", color: "orange" };
    return { label: "Poor", color: "red" };
  }
}

function getBarWidth(metric: string, value: number | null | undefined): number {
  // Normalizza la posizione del valore sulla barra (0-100%)
  const t = METRIC_THRESHOLDS[metric];
  if (!t || value == null || isNaN(value)) return 0;
  if (value <= t.good) return 20;
  if (value <= t.needsImprovement) return 60;
  return 90;
}


export const PerfMetrics: React.FC<PerfMetricsProps> = ({ metrics }) => {
  const [isOpen, setIsOpen] = React.useState(true);
  if (!metrics || Object.keys(metrics).length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-sky-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-sky-950/20 overflow-hidden shadow-xl mt-6">
      {/* Header coerente con gli altri componenti */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg">
            <span className="text-3xl">⚡</span>
          </div>
          <div className="text-left">
            <h3 className="text-xl font-bold text-sky-400">Metriche Performance</h3>
            <p className="text-sm text-slate-500">Core Web Vitals e tempi di caricamento</p>
          </div>
        </div>
        <div className={`w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(metrics).map(([key, value]) => {
              if (!value) return null;
              const label = METRIC_LABELS[key] || key;
              // Numeric: secondi per LCP/FCP/SI/TTFB, ms per TBT, unità per CLS
              let numeric = value.numeric;
              if (numeric != null && key === "total_blocking_time") numeric = Math.round(numeric); // ms
              if (numeric != null && ["first_contentful_paint", "largest_contentful_paint", "speed_index", "time_to_first_byte"].includes(key)) numeric = Math.round((numeric + Number.EPSILON) * 10) / 10;
              if (numeric != null && key === "cumulative_layout_shift") numeric = Math.round((numeric + Number.EPSILON) * 100) / 100;
              const status = getMetricStatus(key, value.numeric);
              const barWidth = getBarWidth(key, value.numeric);
              return (
                <div key={key} className="flex flex-col p-4 bg-slate-950 rounded-xl shadow border border-slate-800">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-3 h-3 rounded-full inline-block ${status.color === "green" ? "bg-emerald-400" : status.color === "orange" ? "bg-amber-400" : status.color === "red" ? "bg-rose-500" : "bg-slate-500"}`}></span>
                    <span className="font-semibold text-slate-200 text-base">{label}</span>
                  </div>
                  <div className="flex items-end gap-2 mb-1">
                    <span className="text-2xl font-bold text-sky-300">{value.display ?? "—"}</span>
                    <span className="text-xs text-slate-400">{key === "total_blocking_time" ? "ms" : key === "cumulative_layout_shift" ? "" : "s"}</span>
                  </div>
                  {/* Barra colorata */}
                  <div className="relative h-2 w-full bg-slate-800 rounded mb-2">
                    <div
                      className={`absolute h-2 rounded ${status.color === "green" ? "bg-emerald-400" : status.color === "orange" ? "bg-amber-400" : status.color === "red" ? "bg-rose-500" : "bg-slate-700"}`}
                      style={{ width: `${barWidth}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span className="font-medium text-emerald-400">Good</span>
                    <span className="font-medium text-amber-400">Needs Improvement</span>
                    <span className="font-medium text-rose-400">Poor</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    {key === "largest_contentful_paint" && <span>≤ 2.5s</span>}
                    {key === "largest_contentful_paint" && <span>2.5s - 4s</span>}
                    {key === "largest_contentful_paint" && <span>&gt; 4s</span>}
                    {key === "first_contentful_paint" && <span>≤ 1.8s</span>}
                    {key === "first_contentful_paint" && <span>1.8s - 3s</span>}
                    {key === "first_contentful_paint" && <span>&gt; 3s</span>}
                    {key === "speed_index" && <span>≤ 3.4s</span>}
                    {key === "speed_index" && <span>3.4s - 5.8s</span>}
                    {key === "speed_index" && <span>&gt; 5.8s</span>}
                    {key === "total_blocking_time" && <span>≤ 200ms</span>}
                    {key === "total_blocking_time" && <span>200ms - 600ms</span>}
                    {key === "total_blocking_time" && <span>&gt; 600ms</span>}
                    {key === "cumulative_layout_shift" && <span>≤ 0.1</span>}
                    {key === "cumulative_layout_shift" && <span>0.1 - 0.25</span>}
                    {key === "cumulative_layout_shift" && <span>&gt; 0.25</span>}
                    {key === "time_to_first_byte" && <span>≤ 0.8s</span>}
                    {key === "time_to_first_byte" && <span>0.8s - 1.8s</span>}
                    {key === "time_to_first_byte" && <span>&gt; 1.8s</span>}
                  </div>
                  <div className="mt-2 text-xs text-slate-400">
                    Stato: <span className={`font-semibold ${status.color === "green" ? "text-emerald-400" : status.color === "orange" ? "text-amber-400" : status.color === "red" ? "text-rose-400" : "text-slate-400"}`}>{status.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
