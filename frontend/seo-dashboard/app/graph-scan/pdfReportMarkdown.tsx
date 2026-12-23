/**
 * Pure helpers for the printable report (PdfReport): colours, labels and a small
 * Markdown → inline-styled JSX parser (html2pdf needs inline styles, not Tailwind).
 */
import React from "react";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
export const scoreColor = (s: number) =>
  s >= 75 ? "#059669" : s >= 50 ? "#d97706" : "#dc2626";
export const scoreLabel = (s: number) =>
  s >= 75 ? "Buono" : s >= 50 ? "Medio" : "Critico";
export const priorityBg = (p: string | number | null | undefined) => {
  const l = String(p ?? "").toLowerCase();
  if (l.includes("high") || l.includes("alto") || l.includes("critic"))
    return { bg: "#fee2e2", fg: "#991b1b" };
  if (l.includes("medium") || l.includes("medio"))
    return { bg: "#fef3c7", fg: "#92400e" };
  return { bg: "#d1fae5", fg: "#065f46" };
};

/* ------------------------------------------------------------------ */
/*  Markdown → inline-styled JSX (subset parser for report text)      */
/* ------------------------------------------------------------------ */
export function parseMarkdownToInline(report: string, issues?: any[], fixes?: any[]): React.ReactNode[] {
  if (!report || !report.trim()) return [];

  const rawLines = report.split("\n");

  // Clean up
  const cleaned = rawLines
    .filter((l) => l.trim() && l.trim() !== "🔹")
    .map((l) => l.replace(/^#\s*🚀\s*/i, "## "))
    .map((l) => l.replace(/^SEO Audit Report:?/i, ""))
    .join("\n")
    .trim();

  const sections = cleaned.split(/^(?=#{1,3}\s)/m).filter((s) => s.trim());
  const elements: React.ReactNode[] = [];

  sections.forEach((section, sIdx) => {
    const [titleLine, ...contentLines] = section.split("\n");
    const title = titleLine.replace(/^#{1,3}\s*/, "").trim();
    const content = contentLines.join("\n").trim();
    if (!title && !content) return;

    // Section type detection (matches ReportRenderer logic)
    const lower = title.toLowerCase();
    const isExecutive = lower.includes("summary") || lower.includes("executive");
    const isTechnical = lower.includes("tecnica") || lower.includes("sicurezza") || lower.includes("technical") || lower.includes("security");
    const isProblems = lower.includes("problemi") || lower.includes("issues") || lower.includes("rilevat");
    const isRoadmap = lower.includes("action plan") || lower.includes("piano") || lower.includes("roadmap");
    const isCompetitor = lower.includes("competitor");

    // Icon
    const icon = isExecutive ? "📝" : isTechnical ? "🔐" : (lower.includes("metriche") || lower.includes("metrics") || lower.includes("pagina")) ? "📊" : isProblems ? "⚠️" : isRoadmap ? "🗺️" : isCompetitor ? "⚔️" : lower.includes("contenuto") || lower.includes("content") ? "📄" : lower.includes("ottimizzazione") || lower.includes("optimization") ? "🚀" : "🔹";

    // Section heading
    elements.push(
      <div key={`sh-${sIdx}`} style={{ marginTop: sIdx === 0 ? "0" : "18px", marginBottom: "8px", borderBottom: "2px solid #0ea5e9", paddingBottom: "5px" }}>
        <h3 style={{ margin: 0, fontSize: "12pt", fontWeight: 700, color: "#0e7490" }}>
          {icon} {title}
        </h3>
      </div>
    );

    const lines = content.split("\n");

    // EXECUTIVE SUMMARY — key-value table
    if (isExecutive) {
      const kvPairs: { label: string; value: string }[] = [];
      const descLines: string[] = [];
      lines.forEach((raw) => {
        const l = raw.trim();
        if (!l) return;
        const kvMatch = l.match(/^[-*]?\s*\*\*([^*:]+):?\*\*:?\s*(.+)$/i);
        if (kvMatch) {
          kvPairs.push({ label: kvMatch[1].trim(), value: kvMatch[2].trim() });
        } else if (!l.startsWith("-") && !l.startsWith("*") && l.length > 20) {
          descLines.push(l);
        }
      });
      if (kvPairs.length) {
        elements.push(
          <table key={`exec-${sIdx}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "10px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
                <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700, width: "35%" }}>Metrica</th>
                <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700 }}>Valore</th>
              </tr>
            </thead>
            <tbody>
              {kvPairs.map((kv, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #e2e8f0", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                  <td style={{ padding: "5px 10px", fontWeight: 600, color: "#334155" }}>{kv.label}</td>
                  <td style={{ padding: "5px 10px", color: "#475569" }}>{kv.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      }
      if (descLines.length) {
        elements.push(<p key={`edesc-${sIdx}`} style={{ fontSize: "9pt", color: "#475569", lineHeight: 1.5, margin: "0 0 8px 0" }}>{descLines.join(" ")}</p>);
      }
      return;
    }

    // TECHNICAL/SECURITY — status table
    if (isTechnical) {
      const items: { check: string; status: string }[] = [];
      lines.forEach((raw) => {
        const l = raw.trim();
        if (!l) return;
        const match = l.match(/^[-*]?\s*\*?\*?([^:*]+)\*?\*?:?\s*(.+)$/i);
        if (match && match[1].trim().length < 50) {
          items.push({ check: match[1].trim().replace(/\*\*/g, ""), status: match[2].trim() });
        }
      });
      if (items.length) {
        elements.push(
          <table key={`tech-${sIdx}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "10px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
                <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700, width: "35%" }}>Controllo</th>
                <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700 }}>Stato</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => {
                const isOk = item.status.includes("✅") || item.status.toLowerCase().includes("sì") || item.status.toLowerCase().includes("yes");
                const isNo = item.status.includes("❌") || item.status.toLowerCase().includes("no");
                return (
                  <tr key={i} style={{ borderBottom: "1px solid #e2e8f0", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                    <td style={{ padding: "5px 10px", fontWeight: 600, color: "#334155" }}>{item.check}</td>
                    <td style={{ padding: "5px 10px", color: isOk ? "#16a34a" : isNo ? "#dc2626" : "#475569" }}>{item.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      }
      return;
    }

    // PROBLEMS — use actual issues array if available
    if (isProblems && Array.isArray(issues) && issues.length > 0) {
      elements.push(
        <table key={`prob-${sIdx}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "10px" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              <th style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, width: "6%" }}>#</th>
              <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700 }}>Problema</th>
              <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700, width: "22%" }}>Categoria</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #e2e8f0", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                <td style={{ padding: "4px 8px", textAlign: "center", fontWeight: 700, color: "#6b7280" }}>{i + 1}</td>
                <td style={{ padding: "4px 10px", color: "#374151", fontSize: "8.5pt" }}>{(issue.description || issue.problem || issue.message || "-").substring(0, 100)}</td>
                <td style={{ padding: "4px 10px", color: "#6b7280", fontSize: "8.5pt" }}>{issue.category || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
      return;
    }

    // ROADMAP — use actual fixes array if available
    if (isRoadmap && Array.isArray(fixes) && fixes.length > 0) {
      elements.push(
        <table key={`road-${sIdx}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "10px" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              <th style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, width: "6%" }}>#</th>
              <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700, width: "30%" }}>Problema</th>
              <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700 }}>Azione</th>
            </tr>
          </thead>
          <tbody>
            {fixes.map((fix, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #e2e8f0", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                <td style={{ padding: "4px 8px", textAlign: "center", fontWeight: 700, color: "#6b7280" }}>{i + 1}</td>
                <td style={{ padding: "4px 10px", fontWeight: 600, color: "#334155", fontSize: "8.5pt" }}>{(fix.issue_id || fix.issue || "-").substring(0, 40)}</td>
                <td style={{ padding: "4px 10px", color: "#374151", fontSize: "8.5pt" }}>{(fix.explanation || fix.summary || fix.description || "-").substring(0, 90)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
      return;
    }

    // COMPETITOR — numbered list as table
    if (isCompetitor) {
      const items: string[] = [];
      lines.forEach((raw) => {
        const l = raw.trim();
        if (!l) return;
        const m = l.match(/^\d+\.\s+(.+)$/);
        if (m) items.push(m[1]);
        else if (l.startsWith("-") || l.startsWith("*")) items.push(l.replace(/^[-*]\s*/, ""));
      });
      if (items.length) {
        elements.push(
          <table key={`comp-${sIdx}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "10px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
                <th style={{ padding: "6px 8px", textAlign: "center", fontWeight: 700, width: "8%" }}>#</th>
                <th style={{ padding: "6px 10px", textAlign: "left", fontWeight: 700 }}>Competitor</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #e2e8f0", background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                  <td style={{ padding: "4px 8px", textAlign: "center", fontWeight: 700, color: "#6b7280" }}>{i + 1}</td>
                  <td style={{ padding: "4px 10px", color: "#374151" }}>{item}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
        return;
      }
    }

    // DEFAULT — generic content: tables, lists, paragraphs
    renderGenericContent(lines, sIdx, elements);
  });

  return elements;
}

/** Parse generic markdown lines → inline-styled JSX */
function renderGenericContent(lines: string[], sIdx: number, elements: React.ReactNode[]) {
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) { i++; continue; }

    // Skip code blocks
    if (line.startsWith("```")) {
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) i++;
      i++;
      elements.push(
        <p key={`cskip-${sIdx}-${i}`} style={{ fontSize: "8pt", fontStyle: "italic", color: "#94a3b8", margin: "2px 0" }}>
          [Codice disponibile nella sezione AI Fixes]
        </p>
      );
      continue;
    }

    // Markdown table
    if (line.startsWith("|")) {
      const tableLines: string[] = [raw];
      let j = i + 1;
      while (j < lines.length && lines[j].trim().startsWith("|")) { tableLines.push(lines[j]); j++; }
      i = j;
      const headers = tableLines[0].split("|").slice(1, -1).map((h) => h.trim());
      const bodyRows = tableLines.slice(2).map((rl) => rl.split("|").slice(1, -1).map((c) => c.trim()));
      elements.push(
        <table key={`tbl-${sIdx}-${i}`} style={{ width: "100%", borderCollapse: "collapse", fontSize: "9pt", marginBottom: "8px" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #cbd5e1" }}>
              {headers.map((h, hi) => (
                <th key={hi} style={{ padding: "5px 8px", textAlign: "left", fontWeight: 700 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.map((row, ri) => (
              <tr key={ri} style={{ borderBottom: "1px solid #e2e8f0", background: ri % 2 === 0 ? "#fff" : "#f8fafc" }}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{ padding: "4px 8px", color: "#475569" }}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
      continue;
    }

    // Bulleted list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      let j = i;
      while (j < lines.length && /^[-*]\s+/.test(lines[j].trim())) {
        items.push(lines[j].trim().replace(/^[-*]\s+/, ""));
        j++;
      }
      i = j;
      elements.push(
        <ul key={`ul-${sIdx}-${i}`} style={{ margin: "4px 0 8px 0", paddingLeft: "18px", fontSize: "9pt", lineHeight: 1.6, color: "#374151" }}>
          {items.map((item, ii) => <li key={ii} style={{ marginBottom: "2px" }}>{renderInlineMarkdown(item)}</li>)}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      let j = i;
      while (j < lines.length && /^\d+\.\s+/.test(lines[j].trim())) {
        items.push(lines[j].trim().replace(/^\d+\.\s+/, ""));
        j++;
      }
      i = j;
      elements.push(
        <ol key={`ol-${sIdx}-${i}`} style={{ margin: "4px 0 8px 0", paddingLeft: "18px", fontSize: "9pt", lineHeight: 1.6, color: "#374151" }}>
          {items.map((item, ii) => <li key={ii} style={{ marginBottom: "2px" }}>{renderInlineMarkdown(item)}</li>)}
        </ol>
      );
      continue;
    }

    // Paragraph
    elements.push(
      <p key={`p-${sIdx}-${i}`} style={{ fontSize: "9pt", color: "#374151", lineHeight: 1.5, margin: "0 0 6px 0" }}>
        {renderInlineMarkdown(line)}
      </p>
    );
    i++;
  }
}

/** Minimal inline markdown: bold */
function renderInlineMarkdown(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} style={{ fontWeight: 700, color: "#1e293b" }}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}
