"use client";

import React, { useRef, useState } from "react";
import { graphScanStream } from "@/lib/api";
import { saveScanContext } from "@/lib/scanHistory";
import { OverviewTab } from "./OverviewTab";
import { IssuesTab } from "./IssuesTab";
import { FixesTab } from "./FixesTab";
import ReportRenderer from "./ReportRenderer";
import PdfReport from "./PdfReport";

export default function GraphScanPage() {
  const [url, setUrl] = useState("");
  const [competitorCount, setCompetitorCount] = useState(3);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [logs, setLogs] = useState<any[]>([]);
  const [stepsStatus, setStepsStatus] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"overview" | "report" | "issues" | "fixes">("overview");
  const cancelRef = useRef<null | (() => void)>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  const stepList = [
    { key: "fetch", label: "Fetch HTML" },
    { key: "analyze", label: "Detect issues" },
    { key: "performance", label: "Performance" },
    { key: "competitors", label: "Competitor scan" },
    { key: "fixes", label: "Generate fixes" },
    { key: "report", label: "Compile report" },
  ];

  const buttonStyles = (
    <style jsx global>{`
      .ai-pulse-active {
        animation: ai-glow 1.6s ease-in-out infinite;
        box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.35), 0 10px 30px rgba(79, 70, 229, 0.45);
      }
      .ai-pulse-active .ai-ring {
        animation: ai-ring 1.3s ease-in-out infinite;
        border-color: rgba(255, 255, 255, 0.15);
      }
      @keyframes ai-glow {
        0% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.35), 0 10px 30px rgba(79, 70, 229, 0.45); }
        60% { box-shadow: 0 0 0 14px rgba(56, 189, 248, 0), 0 10px 30px rgba(79, 70, 229, 0.35); }
        100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0), 0 10px 30px rgba(79, 70, 229, 0.25); }
      }
      @keyframes ai-ring {
        0%, 100% { transform: scale(0.98); opacity: 0.9; }
        50% { transform: scale(1.02); opacity: 1; }
      }
    `}</style>
  );

  async function handleGraphScan() {
    // ensure any previous stream is closed
    cancelRef.current?.();
    setLoading(true);
    setError("");
    setData(null);
    setLogs([]);
    setStepsStatus(stepList.reduce((acc, s) => ({ ...acc, [s.key]: "pending" }), {}));
    setActiveTab("overview");

    try {
      const { promise, cancel } = graphScanStream(
        url.trim(),
        competitorCount,
        (entry) => {
          setLogs((prev) => [...prev, entry]);
          if (entry.step) {
            setStepsStatus((prev) => ({ ...prev, [entry.step]: entry.status }));
          }
        },
        (sitemap) => {
          // Aggiorna sitemap analysis in tempo reale quando arriva dallo stream
          setData((prev: any) => ({ ...(prev || {}), sitemap_analysis: sitemap }));
        }
      );
      cancelRef.current = cancel;
      const result = await promise;
      
      if (result) {
        setData(result);

        // Persist scan context for the AI Chat (only scans actually stored by the backend)
        saveScanContext({
          scan_id: result.scan_id,
          domain: new URL(url.trim()).hostname,
          url: result.url || url.trim(),
          seo_score: result.seo_score ?? 0,
          type: "graph-scan",
        });
      } else {
        setError("Nessun risultato ricevuto dal server");
      }
    } catch (err: any) {
      setError(err.message || "Errore durante la scansione avanzata");
    }

    setLoading(false);
  }

  async function handleDownloadPdf() {
    if (!data) return;
    setPdfError("");
    setPdfLoading(true);

    try {
      // Dynamic import of html2pdf to avoid SSR issues
      const html2pdf = (await import("html2pdf.js")).default;
      
      const element = pdfRef.current;
      if (!element) {
        throw new Error("PDF element not found");
      }

      const safeName = (data.url || url || "report")
        .replace(/^https?:\/\//, "")
        .replace(/[^\w.-]+/g, "_");

      const opt = {
        margin: 0,
        filename: `seo-report-${safeName}.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true,
          letterRendering: true,
        },
        jsPDF: { 
          unit: "mm" as const, 
          format: "a4" as const, 
          orientation: "portrait" as const
        },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err: any) {
      setPdfError(err?.message || "Errore generazione PDF");
    } finally {
      setPdfLoading(false);
    }
  }

  function handleStop() {
    cancelRef.current?.();
    setLoading(false);
    setError("Interrotto dall'utente");
  }

 

  return (
    <>
      {buttonStyles}
      <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* HEADER */}
        <div className="space-y-3 mb-12">
          <div className="flex items-center gap-3">
            <span className="text-4xl">🤖</span>
            <h1 className="text-4xl sm:text-5xl font-bold bg-linear-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
              Advanced SEO Audit
            </h1>
          </div>
          <p className="text-slate-400 text-lg">Complete orchestrated analysis with AI-powered recommendations</p>
        </div>

        {/* INPUT SECTION */}
        <section className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 sm:p-8 mb-8 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Website URL
              </label>
              <input
                type="text"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-slate-900/50 border border-slate-600 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-6">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1">
                Competitors to Analyze
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={3}
                  max={5}
                  value={competitorCount}
                  onChange={(e) => setCompetitorCount(parseInt(e.target.value))}
                  className="w-full accent-cyan-400"
                />
                <span className="text-sm font-bold text-cyan-300 w-8 text-center">{competitorCount}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Min 3 · Max 5 competitor</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleGraphScan}
              disabled={loading || !url}
              className={`group relative flex-1 bg-linear-to-r from-cyan-500 via-blue-500 to-purple-600 hover:from-cyan-600 hover:via-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-6 py-3 rounded-xl shadow-lg transition duration-200 flex items-center justify-center gap-2 overflow-hidden ai-pulse ${loading ? "ai-pulse-active" : ""}`}
            >
              <span className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent blur-2xl opacity-0 group-hover:opacity-60" aria-hidden />
              {loading ? (
                <span className="relative z-10 inline-flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden>
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  AI Analysis...
                </span>
              ) : (
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>🚀</span> Start Analysis
                </span>
              )}
            </button>

            <button
              onClick={handleStop}
              disabled={!loading}
              className="flex-none px-4 py-3 rounded-xl border border-red-500/60 text-red-200 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
            >
              Stop
            </button>
          </div>

          {/* LIVE LOG (compact) */}
          <div className="mt-4 bg-slate-900/60 border border-slate-700 rounded-lg p-3 text-xs sm:text-sm text-slate-300">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-base">🛰️</span>
              <span className="font-semibold text-slate-100">Audit Status</span>
              {loading ? (
                <span className="text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/40 px-2 py-0.5 rounded-full">In corso...</span>
              ) : data ? (
                <span className="text-[10px] text-green-300 bg-green-500/10 border border-green-500/40 px-2 py-0.5 rounded-full">Completato</span>
              ) : (
                <span className="text-[10px] text-slate-400 bg-slate-700/40 border border-slate-700 px-2 py-0.5 rounded-full">In attesa</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {stepList.map((step) => {
                const status = stepsStatus[step.key];
                const cls =
                  status === "done"
                    ? "border-green-500/50 text-green-200 bg-green-500/10"
                    : status === "running"
                    ? "border-cyan-500/60 text-cyan-200 bg-cyan-500/10 animate-pulse"
                    : status === "error"
                    ? "border-red-500/60 text-red-200 bg-red-500/10"
                    : "border-slate-600 text-slate-400 bg-slate-800";
                return (
                  <span
                    key={step.key}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] sm:text-xs ${cls}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {step.label}
                  </span>
                );
              })}
            </div>

            {logs.length > 0 && (
              <div className="mt-3 space-y-1 max-h-32 overflow-y-auto pr-1">
                {logs.slice(-6).map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px] leading-snug text-slate-200">
                    <span className="text-[12px]">•</span>
                    <span className="font-semibold text-cyan-300">{log.tool || log.step}</span>
                    <span className="text-slate-300">{log.message}</span>
                    <span className="text-slate-500">[{log.status}]</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="bg-red-950/50 border border-red-800 text-red-300 p-4 rounded-lg mb-8 flex items-start gap-3">
            <span className="text-2xl">⚠️</span>
            <div>{error}</div>
          </div>
        )}

        {/* RESULTS */}
        {data && (
          <div className="space-y-6">
            {/* TAB NAVIGATION */}
            <div className="flex gap-2 bg-slate-800/30 p-2 rounded-lg border border-slate-700 overflow-x-auto">
              {["overview", "report", "issues", "fixes"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`px-4 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
                    activeTab === tab
                      ? "bg-linear-to-r from-cyan-500 to-blue-600 text-white shadow-lg"
                      : "text-slate-400 hover:text-slate-300 hover:bg-slate-700/30"
                  }`}
                >
                  {tab === "overview" && "📊 Overview"}
                  {tab === "report" && "📄 Report"}
                  {tab === "issues" && "⚠️ Issues"}
                  {tab === "fixes" && "🤖 AI Fixes"}
                </button>
              ))}
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === "overview" && <OverviewTab data={data}/>}
            
            {/* REPORT TAB */}
            {activeTab === "report" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-200">Report PDF</h3>
                    <p className="text-sm text-slate-400">Scarica il report completo in PDF.</p>
                  </div>
                  <button
                    onClick={handleDownloadPdf}
                    disabled={pdfLoading || !data}
                    className={`px-4 py-2 rounded-lg font-semibold transition border ${
                      pdfLoading || !data
                        ? "bg-slate-700/40 text-slate-400 border-slate-700 cursor-not-allowed"
                        : "bg-cyan-600 text-white border-cyan-500 hover:bg-cyan-500"
                    }`}
                  >
                    {pdfLoading ? "⏳ Generazione PDF..." : "⬇️ Download PDF"}
                  </button>
                </div>
                {pdfError && (
                  <div className="bg-red-950/50 border border-red-800 text-red-300 p-3 rounded-lg text-sm">
                    {pdfError}
                  </div>
                )}
                {data.report ? (
                  <ReportRenderer report={data.report} url={url} issues={data.issues} fixes={data.fixes} />
                ) : (
                  <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
                    <span className="text-5xl mb-4 block">📄</span>
                    <h3 className="text-xl font-bold text-slate-200 mb-2">Nessun Report Generato</h3>
                    <p className="text-slate-400 mb-4">
                      Il report testuale non è disponibile per questa scansione.
                      <br />Controlla le tab <strong className="text-cyan-400">Overview</strong> e <strong className="text-cyan-400">Issues</strong> per i dati.
                    </p>
                    <div className="flex gap-3 justify-center">
                      <button 
                        onClick={() => setActiveTab("overview")}
                        className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition"
                      >
                        📊 Vai a Overview
                      </button>
                      <button 
                        onClick={() => setActiveTab("issues")}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition"
                      >
                        ⚠️ Vai a Issues
                      </button>
                    </div>
                  </div>
                )}

                {/* FOOTER */}
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6">
                  <p className="text-sm text-blue-300 flex items-start gap-3">
                    <span className="text-lg mt-0.5">💡</span>
                    <span>
                      <strong>Need Help?</strong> Review the <strong>Issues</strong> tab for detailed problems and the <strong>AI Fixes</strong> tab for actionable code solutions.
                    </span>
                  </p>
                </div>
              </div>
            )}
            
            {/* ISSUES TAB */}
            {activeTab === "issues" && <IssuesTab data={data} />}
            
            {/* FIXES TAB */}
            {activeTab === "fixes" && <FixesTab data={data} />}
          </div>
        )}

        {/* Hidden PDF Component for export */}
        {data && (
          <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
            <PdfReport ref={pdfRef} data={data} />
          </div>
        )}
      </div>
    </div>
    </>
  );
}