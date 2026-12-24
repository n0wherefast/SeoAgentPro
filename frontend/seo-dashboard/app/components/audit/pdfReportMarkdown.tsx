/**
 * Helpers for the printable report (PdfReport): colours, labels and a Markdown renderer
 * with inline styles (html2pdf captures computed styles of a light, print-only layout).
 */
import React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

// Same thresholds as the dashboard (scoreTone / scoreLabel in components/ui/tones.ts): 80 / 50
export const scoreColor = (s: number) =>
  s >= 80 ? "#059669" : s >= 50 ? "#d97706" : "#dc2626";
export const scoreLabel = (s: number) =>
  s >= 80 ? "Buono" : s >= 50 ? "Da migliorare" : "Critico";

/** Severity of a backend issue → label and badge colours, as in the dashboard. */
export function severityStyle(severity: string | null | undefined): { label: string; bg: string; fg: string } {
  const s = String(severity ?? "").toLowerCase();
  if (s === "error" || s === "critical" || s === "high") return { label: "Critico", bg: "#fee2e2", fg: "#991b1b" };
  if (s === "warning" || s === "medium") return { label: "Attenzione", bg: "#fef3c7", fg: "#92400e" };
  return { label: "Info", bg: "#e0f2fe", fg: "#075985" };
}

/** Italian labels of the backend issue categories. */
export const CATEGORY_LABELS: Record<string, string> = {
  security: "Sicurezza",
  technical: "Tecnica",
  onpage: "On-page",
  content: "Contenuti",
  performance: "Performance",
  social: "Social",
  structure: "Struttura",
  ux: "Esperienza utente",
};

export const difficultyLabel = (d: string | null | undefined) =>
  d === "easy" ? "Facile" : d === "hard" ? "Difficile" : d === "medium" ? "Medio" : "–";

const cell: React.CSSProperties = { padding: "4px 8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top" };

const PDF_COMPONENTS: Components = {
  h1: ({ children }) => <h2 style={{ fontSize: "12pt", fontWeight: 700, color: "#0f172a", margin: "14px 0 6px" }}>{children}</h2>,
  h2: ({ children }) => (
    <h3 style={{ fontSize: "11pt", fontWeight: 700, color: "#0e7490", borderBottom: "2px solid #0ea5e9", paddingBottom: "3px", margin: "16px 0 8px", pageBreakAfter: "avoid" }}>
      {children}
    </h3>
  ),
  h3: ({ children }) => <h4 style={{ fontSize: "10pt", fontWeight: 700, color: "#0f172a", margin: "10px 0 4px" }}>{children}</h4>,
  h4: ({ children }) => <h5 style={{ fontSize: "9pt", fontWeight: 700, color: "#334155", margin: "8px 0 4px" }}>{children}</h5>,
  p: ({ children }) => <p style={{ fontSize: "9pt", lineHeight: 1.5, color: "#374151", margin: "0 0 6px" }}>{children}</p>,
  ul: ({ children }) => <ul style={{ fontSize: "9pt", color: "#374151", margin: "0 0 8px", paddingLeft: "18px" }}>{children}</ul>,
  ol: ({ children }) => <ol style={{ fontSize: "9pt", color: "#374151", margin: "0 0 8px", paddingLeft: "18px" }}>{children}</ol>,
  li: ({ children }) => <li style={{ marginBottom: "2px", lineHeight: 1.45 }}>{children}</li>,
  strong: ({ children }) => <strong style={{ color: "#0f172a", fontWeight: 700 }}>{children}</strong>,
  hr: () => <hr style={{ border: 0, borderTop: "1px solid #e5e7eb", margin: "10px 0" }} />,
  a: ({ children }) => <span style={{ color: "#0369a1" }}>{children}</span>,
  code: ({ children }) => (
    <code style={{ fontFamily: "Consolas, monospace", fontSize: "8pt", background: "#f1f5f9", padding: "0 3px", borderRadius: "2px" }}>{children}</code>
  ),
  pre: ({ children }) => (
    <pre style={{ fontFamily: "Consolas, monospace", fontSize: "7.5pt", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "6px", whiteSpace: "pre-wrap", margin: "0 0 8px" }}>
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt", margin: "0 0 10px", pageBreakInside: "avoid" }}>{children}</table>
  ),
  thead: ({ children }) => <thead style={{ background: "#f3f4f6" }}>{children}</thead>,
  th: ({ children }) => <th style={{ ...cell, textAlign: "left", fontWeight: 700, borderBottom: "2px solid #d1d5db" }}>{children}</th>,
  td: ({ children }) => <td style={{ ...cell, color: "#374151" }}>{children}</td>,
};

/** The AI report in the PDF. The first H1 (title/URL) is dropped: the PDF header shows it. */
export function PdfMarkdown({ report }: { report: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={PDF_COMPONENTS}>
      {report.replace(/^\s*#\s+[^\n]*\n/, "")}
    </ReactMarkdown>
  );
}
