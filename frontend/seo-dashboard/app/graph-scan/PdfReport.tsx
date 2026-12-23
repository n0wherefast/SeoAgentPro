"use client";

import React, { forwardRef } from "react";

/* ------------------------------------------------------------------ */
/*  Interfaccia dati: accetta direttamente il payload dello scan SSE  */
/* ------------------------------------------------------------------ */
interface ScanData {
  url?: string;
  seo_score?: number;
  seo_data?: any;
  issues?: any[];
  fixes?: any[];
  competitors?: any[];
  report?: string;
  technical_data?: any;
  performance_data?: any;
  sitemap_analysis?: any;
  [key: string]: any;
}

interface PdfReportProps {
  data: ScanData;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const scoreColor = (s: number) =>
  s >= 75 ? "#059669" : s >= 50 ? "#d97706" : "#dc2626";
const scoreLabel = (s: number) =>
  s >= 75 ? "Buono" : s >= 50 ? "Medio" : "Critico";
const priorityBg = (p: string | number | null | undefined) => {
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
function parseMarkdownToInline(report: string, issues?: any[], fixes?: any[]): React.ReactNode[] {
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

/* ================================================================== */
/*  Component (forwardRef per html2pdf.js)                            */
/* ================================================================== */
const PdfReport = forwardRef<HTMLDivElement, PdfReportProps>(
  ({ data }, ref) => {
    if (!data) return <div ref={ref} />;

    const url = data.url || "";
    const seoScore = data.seo_score ?? 0;
    const seoData = data.seo_data || {};
    const issues: any[] = Array.isArray(data.issues) ? data.issues : [];
    const fixes: any[] = Array.isArray(data.fixes) ? data.fixes : [];
    const competitors: any[] = Array.isArray(data.competitors) ? data.competitors : [];
    const reportText = typeof data.report === "string" ? data.report : "";
    const today = new Date().toLocaleDateString("it-IT", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Parse the AI report markdown
    const reportSections = parseMarkdownToInline(reportText, issues, fixes);
    const hasReport = reportSections.length > 0;

    /* ====================== RENDER ====================== */
    return (
      <div
        ref={ref}
        style={{
          width: "210mm",
          margin: "0 auto",
          padding: "0",
          background: "#ffffff",
          color: "#111827",
          fontFamily: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif",
          fontSize: "10pt",
          lineHeight: "1.45",
        }}
      >
        {/* ======================== COMPACT HEADER ======================== */}
        <div
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)",
            color: "#ffffff",
            padding: "28px 36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "24px",
          }}
        >
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: "8pt", textTransform: "uppercase", letterSpacing: "2.5px", color: "#94a3b8", margin: "0 0 6px 0" }}>
              SEO Audit Report
            </p>
            <h1 style={{ fontSize: "20pt", fontWeight: 800, margin: "0 0 6px 0", lineHeight: 1.2 }}>
              Analisi SEO Completa
            </h1>
            <p style={{ fontSize: "9pt", color: "#93c5fd", margin: "0 0 10px 0", wordBreak: "break-all" }}>
              {url}
            </p>
            <div style={{ fontSize: "8pt", color: "#94a3b8", display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <span><strong style={{ color: "#e2e8f0" }}>Data:</strong> {today}</span>
              <span><strong style={{ color: "#e2e8f0" }}>Problemi:</strong> {issues.length}</span>
              <span><strong style={{ color: "#e2e8f0" }}>Fix:</strong> {fixes.length}</span>
              <span><strong style={{ color: "#e2e8f0" }}>Competitor:</strong> {competitors.length}</span>
            </div>
          </div>

          {/* Score circle */}
          <div
            style={{
              width: "90px",
              height: "90px",
              borderRadius: "50%",
              border: `5px solid ${scoreColor(seoScore)}`,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                lineHeight: 1,
                transform: "translateY(-3px)",
              }}
            >
              <span style={{ fontSize: "26pt", fontWeight: 800, color: scoreColor(seoScore), lineHeight: 1 }}>
                {seoScore}
              </span>
              <span style={{ fontSize: "7pt", color: "#94a3b8", lineHeight: 3.5, marginTop: "2px" }}>/100 • {scoreLabel(seoScore)}</span>
            </div>
          </div>
        </div>

        {/* ======================== QUICK KPI BAR ======================== */}
        <div style={{ display: "flex", borderBottom: "2px solid #e5e7eb" }}>
          {[
            { label: "Score", value: `${seoScore}/100`, color: scoreColor(seoScore) },
            { label: "Problemi", value: String(issues.length), color: issues.length > 10 ? "#dc2626" : issues.length > 5 ? "#d97706" : "#16a34a" },
            { label: "Fix", value: String(fixes.length), color: "#0284c7" },
            { label: "HTTPS", value: seoData.has_https ? "✅" : "❌", color: seoData.has_https ? "#16a34a" : "#dc2626" },
            { label: "Pagina", value: seoData.page_size_kb ? `${Math.round(seoData.page_size_kb)} KB` : "N/D", color: "#6b7280" },
            { label: "Parole", value: String(seoData.word_count ?? "N/D"), color: "#6b7280" },
          ].map((kpi, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center", padding: "10px 6px", borderRight: i < 5 ? "1px solid #e5e7eb" : "none" }}>
              <div style={{ fontSize: "14pt", fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
              <div style={{ fontSize: "7pt", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.5px" }}>{kpi.label}</div>
            </div>
          ))}
        </div>

        {/* ======================== AI REPORT CONTENT ======================== */}
        {hasReport && (
          <div style={{ padding: "22px 36px 10px 36px" }}>
            <h2 style={{ fontSize: "14pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #0ea5e9", paddingBottom: "6px", marginBottom: "14px", marginTop: 0 }}>
              📋 Report AI
            </h2>
            {reportSections}
          </div>
        )}

        {/* ==================== ISSUES TABLE ==================== */}
        {issues.length > 0 && (
          <div style={{ padding: "16px 36px 10px 36px", pageBreakInside: "avoid" }}>
            <h2 style={{ fontSize: "13pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #f59e0b", paddingBottom: "5px", marginBottom: "10px", marginTop: 0 }}>
              ⚠️ Problemi Rilevati ({issues.length})
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
              <thead>
                <tr style={{ background: "#f3f4f6", borderBottom: "2px solid #d1d5db" }}>
                  <th style={{ padding: "6px", textAlign: "center", width: "5%", fontWeight: 700 }}>#</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "20%", fontWeight: 700 }}>Categoria</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "50%", fontWeight: 700 }}>Descrizione</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "12%", fontWeight: 700 }}>Severità</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "13%", fontWeight: 700 }}>Effort</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue, i) => {
                  const sev = priorityBg(issue.penalty || issue.severity || "");
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid #e5e7eb", background: i % 2 === 0 ? "#fff" : "#fafbfc" }}>
                      <td style={{ padding: "4px 6px", textAlign: "center", fontWeight: 700, color: "#9ca3af" }}>{i + 1}</td>
                      <td style={{ padding: "4px 8px", fontWeight: 600, fontSize: "8pt" }}>{(issue.category || issue.rule || "-").substring(0, 28)}</td>
                      <td style={{ padding: "4px 8px", fontSize: "8pt", color: "#374151" }}>{(issue.description || issue.message || "-").substring(0, 90)}</td>
                      <td style={{ padding: "4px 8px", textAlign: "center" }}>
                        <span style={{ background: sev.bg, color: sev.fg, padding: "1px 6px", borderRadius: "3px", fontSize: "7.5pt", fontWeight: 600 }}>
                          {String(issue.penalty ?? issue.severity ?? "-").substring(0, 10)}
                        </span>
                      </td>
                      <td style={{ padding: "4px 8px", textAlign: "center", fontSize: "8pt" }}>{issue.effort || "M"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== FIXES / ROADMAP ==================== */}
        {fixes.length > 0 && (
          <div style={{ padding: "16px 36px 10px 36px", pageBreakInside: "avoid" }}>
            <h2 style={{ fontSize: "13pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #10b981", paddingBottom: "5px", marginBottom: "10px", marginTop: 0 }}>
              ✅ Roadmap & Fix ({fixes.length})
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
              <thead>
                <tr style={{ background: "#f3f4f6", borderBottom: "2px solid #d1d5db" }}>
                  <th style={{ padding: "6px", textAlign: "center", width: "5%", fontWeight: 700 }}>#</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "25%", fontWeight: 700 }}>Issue</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "45%", fontWeight: 700 }}>Soluzione</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "12%", fontWeight: 700 }}>Priorità</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "13%", fontWeight: 700 }}>Codice</th>
                </tr>
              </thead>
              <tbody>
                {fixes.map((fix, i) => {
                  const p = priorityBg(fix.priority || "medium");
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid #e5e7eb", background: i % 2 === 0 ? "#fff" : "#fafbfc" }}>
                      <td style={{ padding: "4px 6px", textAlign: "center", fontWeight: 700, color: "#9ca3af" }}>{i + 1}</td>
                      <td style={{ padding: "4px 8px", fontWeight: 600, fontSize: "8pt" }}>{(fix.issue_id || fix.issue || "-").substring(0, 28)}</td>
                      <td style={{ padding: "4px 8px", fontSize: "8pt", color: "#374151" }}>{(fix.explanation || fix.description || "-").substring(0, 80)}</td>
                      <td style={{ padding: "4px 8px", textAlign: "center" }}>
                        <span style={{ background: p.bg, color: p.fg, padding: "1px 6px", borderRadius: "3px", fontSize: "7.5pt", fontWeight: 600 }}>
                          {(fix.priority || "Med").substring(0, 8)}
                        </span>
                      </td>
                      <td style={{ padding: "4px 8px", textAlign: "center", fontSize: "8pt" }}>{fix.code_fix ? "✅" : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== COMPETITORS ==================== */}
        {competitors.length > 0 && (
          <div style={{ padding: "16px 36px 10px 36px", pageBreakInside: "avoid" }}>
            <h2 style={{ fontSize: "13pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #7c3aed", paddingBottom: "5px", marginBottom: "10px", marginTop: 0 }}>
              🏆 Competitor ({competitors.length})
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
              <thead>
                <tr style={{ background: "#f3f4f6", borderBottom: "2px solid #d1d5db" }}>
                  <th style={{ padding: "6px", textAlign: "center", width: "5%", fontWeight: 700 }}>#</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "25%", fontWeight: 700 }}>Nome</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "40%", fontWeight: 700 }}>URL</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "15%", fontWeight: 700 }}>Fonte</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "15%", fontWeight: 700 }}>Note</th>
                </tr>
              </thead>
              <tbody>
                {competitors.map((comp, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #e5e7eb", background: i % 2 === 0 ? "#fff" : "#fafbfc" }}>
                    <td style={{ padding: "4px 6px", textAlign: "center", fontWeight: 700, color: "#9ca3af" }}>{i + 1}</td>
                    <td style={{ padding: "4px 8px", fontWeight: 600, fontSize: "8pt" }}>{(comp.name || comp.domain || "-").substring(0, 28)}</td>
                    <td style={{ padding: "4px 8px", fontSize: "7.5pt", color: "#0284c7" }}>{(comp.url || "-").substring(0, 55)}</td>
                    <td style={{ padding: "4px 8px", fontSize: "8pt" }}>{(comp.source || "-").substring(0, 15)}</td>
                    <td style={{ padding: "4px 8px", fontSize: "8pt", color: "#6b7280" }}>{(comp.notes || comp.similarity || "-").substring(0, 30)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TECHNICAL DETAILS ==================== */}
        <div style={{ padding: "16px 36px 10px 36px", pageBreakInside: "avoid" }}>
          <h2 style={{ fontSize: "13pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #6366f1", paddingBottom: "5px", marginBottom: "10px", marginTop: 0 }}>
            🔧 Dettagli Tecnici
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "14px" }}>
            {[
              { label: "Parole", value: seoData.word_count ?? "N/D" },
              { label: "H1", value: seoData.headings?.h1?.length ?? 0 },
              { label: "H2", value: seoData.headings?.h2?.length ?? 0 },
              { label: "H3", value: seoData.headings?.h3?.length ?? 0 },
              { label: "Immagini", value: seoData.images_count ?? 0 },
              { label: "No ALT", value: seoData.missing_alt_count ?? 0 },
              { label: "Link interni", value: seoData.internal_links ?? 0 },
              { label: "Link esterni", value: seoData.external_links ?? 0 },
              { label: "Scripts", value: seoData.scripts_count ?? 0 },
              { label: "Text Ratio", value: seoData.text_ratio ? `${Math.round(seoData.text_ratio)}%` : "N/D" },
              { label: "Canonical", value: seoData.canonical ? "✅" : "❌" },
              { label: "Page Size", value: seoData.page_size_kb ? `${Math.round(seoData.page_size_kb)} KB` : "N/D" },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "6px 10px",
                  background: i % 2 === 0 ? "#f9fafb" : "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "4px",
                  fontSize: "8.5pt",
                }}
              >
                <span style={{ color: "#6b7280" }}>{item.label}</span>
                <span style={{ fontWeight: 700, color: "#111827" }}>{String(item.value)}</span>
              </div>
            ))}
          </div>

          {/* H1 detail */}
          {seoData.headings?.h1 && seoData.headings.h1.length > 0 && (
            <div style={{ marginBottom: "10px" }}>
              <p style={{ fontSize: "9pt", fontWeight: 700, color: "#374151", margin: "0 0 4px 0" }}>H1 Tags:</p>
              <ul style={{ margin: 0, paddingLeft: "16px", fontSize: "8.5pt", lineHeight: 1.5 }}>
                {seoData.headings.h1.slice(0, 3).map((h: string, i: number) => (
                  <li key={i} style={{ color: "#475569" }}>{String(h).substring(0, 80)}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Title & Meta */}
          {(seoData.title || seoData.meta_description) && (
            <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "4px", padding: "8px 12px", fontSize: "8.5pt", marginBottom: "10px" }}>
              {seoData.title && <p style={{ margin: "0 0 3px 0" }}><strong>Title:</strong> {String(seoData.title).substring(0, 80)}</p>}
              {seoData.meta_description && <p style={{ margin: 0 }}><strong>Meta Description:</strong> {String(seoData.meta_description).substring(0, 120)}</p>}
            </div>
          )}
        </div>

        {/* ==================== FOOTER ==================== */}
        <div style={{ padding: "14px 36px", borderTop: "2px solid #e5e7eb", textAlign: "center" }}>
          <p style={{ fontSize: "8pt", color: "#9ca3af", margin: "0 0 2px 0" }}>
            SEO Audit Report — {url}
          </p>
          <p style={{ fontSize: "7pt", color: "#d1d5db", margin: 0 }}>
            Generato il {today} • Powered by AI SEO Analyzer
          </p>
        </div>
      </div>
    );
  }
);

PdfReport.displayName = "PdfReport";
export default PdfReport;
