"use client";

import React, { forwardRef } from "react";
import { linkCounts, pageWordCount } from "@/lib/seoRules";
import { CATEGORY_LABELS, PdfMarkdown, difficultyLabel, scoreColor, scoreLabel, severityStyle } from "./pdfReportMarkdown";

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
    const issueById = new Map(issues.filter((i) => i?.id).map((i) => [i.id, i]));
    const hasReport = reportText.trim().length > 0;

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
            { label: "HTTPS", value: seoData.has_https ? "Sì" : "No", color: seoData.has_https ? "#16a34a" : "#dc2626" },
            { label: "Pagina", value: seoData.page_size_kb ? `${Math.round(seoData.page_size_kb)} KB` : "N/D", color: "#6b7280" },
            { label: "Parole", value: String(pageWordCount(seoData)), color: "#6b7280" },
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
              Report AI
            </h2>
            <PdfMarkdown report={reportText} />
          </div>
        )}

        {/* ==================== ISSUES TABLE ==================== */}
        {issues.length > 0 && (
          <div style={{ padding: "16px 36px 10px 36px", pageBreakInside: "avoid" }}>
            <h2 style={{ fontSize: "13pt", fontWeight: 700, color: "#0f172a", borderBottom: "3px solid #f59e0b", paddingBottom: "5px", marginBottom: "10px", marginTop: 0 }}>
              Problemi rilevati ({issues.length})
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
              <thead>
                <tr style={{ background: "#f3f4f6", borderBottom: "2px solid #d1d5db" }}>
                  <th style={{ padding: "6px", textAlign: "center", width: "5%", fontWeight: 700 }}>#</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "20%", fontWeight: 700 }}>Categoria</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "50%", fontWeight: 700 }}>Descrizione</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "12%", fontWeight: 700 }}>Severità</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "13%", fontWeight: 700 }}>Difficoltà</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue, i) => {
                  const sev = severityStyle(issue.severity);
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid #e5e7eb", background: i % 2 === 0 ? "#fff" : "#fafbfc" }}>
                      <td style={{ padding: "4px 6px", textAlign: "center", fontWeight: 700, color: "#9ca3af" }}>{i + 1}</td>
                      <td style={{ padding: "4px 8px", fontWeight: 600, fontSize: "8pt" }}>{CATEGORY_LABELS[issue.category] ?? issue.category ?? "-"}</td>
                      <td style={{ padding: "4px 8px", fontSize: "8pt", color: "#374151" }}>{(issue.description || issue.message || "-").substring(0, 120)}</td>
                      <td style={{ padding: "4px 8px", textAlign: "center" }}>
                        <span style={{ background: sev.bg, color: sev.fg, padding: "1px 6px", borderRadius: "3px", fontSize: "7.5pt", fontWeight: 600 }}>
                          {sev.label}
                        </span>
                        {typeof issue.penalty === "number" && <div style={{ fontSize: "7pt", color: "#9ca3af", marginTop: "1px" }}>−{issue.penalty} pt</div>}
                      </td>
                      <td style={{ padding: "4px 8px", textAlign: "center", fontSize: "8pt" }}>{difficultyLabel(issue.difficulty)}</td>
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
              Fix AI ({fixes.length})
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
              <thead>
                <tr style={{ background: "#f3f4f6", borderBottom: "2px solid #d1d5db" }}>
                  <th style={{ padding: "6px", textAlign: "center", width: "5%", fontWeight: 700 }}>#</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "25%", fontWeight: 700 }}>Problema</th>
                  <th style={{ padding: "6px 8px", textAlign: "left", width: "45%", fontWeight: 700 }}>Soluzione</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "12%", fontWeight: 700 }}>Priorità</th>
                  <th style={{ padding: "6px 8px", textAlign: "center", width: "13%", fontWeight: 700 }}>Codice</th>
                </tr>
              </thead>
              <tbody>
                {fixes.map((fix, i) => {
                  const issue = issueById.get(fix.issue_id);
                  const p = severityStyle(issue?.severity);
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid #e5e7eb", background: i % 2 === 0 ? "#fff" : "#fafbfc" }}>
                      <td style={{ padding: "4px 6px", textAlign: "center", fontWeight: 700, color: "#9ca3af" }}>{i + 1}</td>
                      <td style={{ padding: "4px 8px", fontWeight: 600, fontSize: "8pt" }}>{(issue?.description || fix.issue_id || "-").substring(0, 70)}</td>
                      <td style={{ padding: "4px 8px", fontSize: "8pt", color: "#374151" }}>{(fix.explanation || fix.description || "-").substring(0, 160)}</td>
                      <td style={{ padding: "4px 8px", textAlign: "center" }}>
                        <span style={{ background: p.bg, color: p.fg, padding: "1px 6px", borderRadius: "3px", fontSize: "7.5pt", fontWeight: 600 }}>
                          {p.label}
                        </span>
                      </td>
                      <td style={{ padding: "4px 8px", textAlign: "center", fontSize: "8pt" }}>{fix.code_snippet ? "Sì (scheda Fix AI)" : "—"}</td>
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
              Competitor ({competitors.length})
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
            Dettagli tecnici
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "14px" }}>
            {[
              { label: "Parole", value: pageWordCount(seoData) },
              { label: "H1", value: seoData.headings?.h1?.length ?? 0 },
              { label: "H2", value: seoData.headings?.h2?.length ?? 0 },
              { label: "H3", value: seoData.headings?.h3?.length ?? 0 },
              { label: "Immagini", value: seoData.images_count ?? 0 },
              { label: "No ALT", value: seoData.missing_alt_count ?? 0 },
              { label: "Link interni", value: linkCounts(seoData).internal },
              { label: "Link esterni", value: linkCounts(seoData).external },
              { label: "Scripts", value: seoData.scripts_count ?? 0 },
              { label: "Text Ratio", value: seoData.text_ratio ? `${Math.round(seoData.text_ratio)}%` : "N/D" },
              { label: "Canonical", value: seoData.canonical ? "Sì" : "No" },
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
