/**
 * Shared status vocabulary. Every "good / attention / critical / info" signal in the
 * UI goes through these maps, so the same meaning always has the same colour.
 */

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

/** Soft badge / chip: tinted background, coloured text, subtle border. */
export const toneSoft: Record<Tone, string> = {
  neutral: "bg-raised text-ink-muted border-line-strong",
  accent: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
  success: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
  warning: "bg-amber-500/10 text-amber-300 border-amber-500/25",
  danger: "bg-rose-500/10 text-rose-300 border-rose-500/25",
  info: "bg-sky-500/10 text-sky-300 border-sky-500/25",
};

/** Plain coloured text (values, icons). */
export const toneText: Record<Tone, string> = {
  neutral: "text-ink-muted",
  accent: "text-emerald-400",
  success: "text-emerald-400",
  warning: "text-amber-400",
  danger: "text-rose-400",
  info: "text-sky-400",
};

/** Solid fill (progress bars, dots). */
export const toneFill: Record<Tone, string> = {
  neutral: "bg-ink-subtle",
  accent: "bg-emerald-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-sky-500",
};

/** Hex values for SVG/charts, which cannot use Tailwind classes. */
export const toneHex: Record<Tone, string> = {
  neutral: "#6b778a",
  accent: "#10b981",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#f43f5e",
  info: "#38bdf8",
};

/** Chart palette: "you" is always the accent, the competitor always sky. */
export const chart = {
  you: "#10b981",
  competitor: "#38bdf8",
  grid: "#1f2a3c",
  axis: "#6b778a",
  tooltipBg: "#111827",
  tooltipBorder: "#2d3a50",
} as const;

/** One threshold for every 0-100 score in the app. */
export function scoreTone(score: number | null | undefined): Tone {
  if (typeof score !== "number" || Number.isNaN(score)) return "neutral";
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "danger";
}

export function scoreLabel(score: number | null | undefined): string {
  const tone = scoreTone(score);
  return tone === "success" ? "Buono" : tone === "warning" ? "Da migliorare" : tone === "danger" ? "Critico" : "N/D";
}

/** Issue severities coming from the backend rules. */
export function severityTone(severity: string | null | undefined): Tone {
  const s = (severity || "").toLowerCase();
  if (s === "error" || s === "critical" || s === "high") return "danger";
  if (s === "warning" || s === "medium") return "warning";
  if (s === "notice" || s === "info" || s === "low") return "info";
  return "neutral";
}

export function severityLabel(severity: string | null | undefined): string {
  const tone = severityTone(severity);
  return tone === "danger" ? "Critico" : tone === "warning" ? "Attenzione" : tone === "info" ? "Info" : "—";
}

/** Fix difficulty ("facile" / "medio" / "difficile", or English equivalents). */
export function difficultyInfo(difficulty: string | null | undefined): { tone: Tone; label: string } | null {
  const d = (difficulty || "").toLowerCase();
  if (!d) return null;
  if (d.includes("facile") || d.includes("easy") || d === "low") return { tone: "success", label: "Facile" };
  if (d.includes("medi") || d.includes("medium")) return { tone: "warning", label: "Medio" };
  if (d.includes("difficile") || d.includes("hard") || d === "high") return { tone: "danger", label: "Difficile" };
  return { tone: "neutral", label: difficulty as string };
}

/** Sort key: critical first. */
export function severityRank(severity: string | null | undefined): number {
  const tone = severityTone(severity);
  return tone === "danger" ? 0 : tone === "warning" ? 1 : tone === "info" ? 2 : 3;
}

/** Shared recharts tooltip styling. */
export const chartTooltip = {
  contentStyle: {
    backgroundColor: chart.tooltipBg,
    border: `1px solid ${chart.tooltipBorder}`,
    borderRadius: 8,
    fontSize: 12,
    color: "#e6eaf0",
  },
  labelStyle: { color: "#e6eaf0", fontWeight: 500 },
  itemStyle: { color: "#9aa6b8" },
  cursor: { fill: "rgba(148, 163, 184, 0.06)" },
} as const;
