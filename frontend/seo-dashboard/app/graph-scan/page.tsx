"use client";

import { useRef, useState } from "react";
import {
  FiAlertTriangle, FiBarChart2, FiCheck, FiCode, FiCpu, FiDownload, FiFileText, FiLoader, FiPlay, FiSquare, FiX,
} from "react-icons/fi";
import { Alert, Badge, Button, EmptyState, FieldLabel, PageHeader, Tabs, cn, inputClass, type Tone } from "../components/ui";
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
    { key: "fetch", label: "Download HTML" },
    { key: "analyze", label: "Rilevamento problemi" },
    { key: "performance", label: "Performance" },
    { key: "competitors", label: "Analisi competitor" },
    { key: "fixes", label: "Generazione fix" },
    { key: "report", label: "Compilazione report" },
  ];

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
        throw new Error("Elemento PDF non trovato");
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

 

  const auditStatus: { label: string; tone: Tone } = loading
    ? { label: "In corso", tone: "info" }
    : data
      ? { label: "Completato", tone: "success" }
      : { label: "In attesa", tone: "neutral" };

  return (
    <div>
      <PageHeader
        icon={FiCpu}
        title="Audit avanzato AI"
        description="Analisi orchestrata: scoperta automatica dei competitor, problemi, fix generati dall'AI e report esportabile in PDF."
      />

      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
          <div>
            <FieldLabel htmlFor="graph-url">URL del sito</FieldLabel>
            <input
              id="graph-url"
              type="url"
              placeholder="https://www.miosito.it/"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="graph-competitors" hint="da 3 a 5">
              Competitor da analizzare
            </FieldLabel>
            <div className="flex h-[38px] items-center gap-3">
              <input
                id="graph-competitors"
                type="range"
                min={3}
                max={5}
                value={competitorCount}
                onChange={(e) => setCompetitorCount(parseInt(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <span className="w-6 text-center text-sm font-semibold tabular-nums text-ink">{competitorCount}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Button variant="primary" icon={FiPlay} loading={loading} onClick={handleGraphScan} disabled={loading || !url}>
            {loading ? "Analisi in corso…" : "Avvia audit"}
          </Button>
          <Button variant="danger" icon={FiSquare} onClick={handleStop} disabled={!loading}>
            Interrompi
          </Button>
        </div>

        <div className="mt-4 rounded-lg border border-line bg-canvas/50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="text-xs font-medium text-ink-muted">Stato dell&apos;audit</span>
            <Badge tone={auditStatus.tone}>{auditStatus.label}</Badge>
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {stepList.map((step) => {
              const status = stepsStatus[step.key];
              const tone: Tone = status === "done" ? "success" : status === "running" ? "info" : status === "error" ? "danger" : "neutral";
              const Icon = status === "done" ? FiCheck : status === "running" ? FiLoader : status === "error" ? FiX : null;
              return (
                <li key={step.key}>
                  <Badge tone={tone} className="gap-1.5 px-2 py-1">
                    {Icon ? <Icon className={cn("h-3 w-3", status === "running" && "animate-spin")} /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />}
                    {step.label}
                  </Badge>
                </li>
              );
            })}
          </ol>

          {logs.length > 0 && (
            <ul className="mt-3 max-h-32 space-y-1 overflow-y-auto border-t border-line pt-3 font-mono text-[11px] leading-snug">
              {logs.slice(-6).map((log, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-ink">{log.tool || log.step}</span>
                  <span className="text-ink-muted">{log.message}</span>
                  <span className="text-ink-subtle">[{log.status}]</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {error && (
        <Alert tone="danger" title="Audit non completato" className="mt-4">
          {error}
        </Alert>
      )}

      {!data && !loading && !error && (
        <div className="mt-6">
          <EmptyState icon={FiCpu} title="Nessun audit avviato">
            Inserisci l&apos;URL del sito: i competitor vengono individuati automaticamente.
          </EmptyState>
        </div>
      )}

      {data && (
        <div className="mt-8 space-y-6">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: "overview", label: "Panoramica", icon: FiBarChart2 },
              { id: "report", label: "Report", icon: FiFileText },
              { id: "issues", label: "Problemi", icon: FiAlertTriangle, count: Array.isArray(data.issues) ? data.issues.length : undefined },
              { id: "fixes", label: "Fix AI", icon: FiCode },
            ]}
          />

          {activeTab === "overview" && <OverviewTab data={data} />}

          {activeTab === "report" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Report PDF</h2>
                  <p className="text-xs text-ink-muted">Scarica il report completo, pronto da condividere.</p>
                </div>
                <Button variant="primary" icon={FiDownload} loading={pdfLoading} onClick={handleDownloadPdf} disabled={!data}>
                  {pdfLoading ? "Generazione PDF…" : "Scarica PDF"}
                </Button>
              </div>
              {pdfError && <Alert tone="danger">{pdfError}</Alert>}
              {data.report ? (
                <ReportRenderer report={data.report} url={url} issues={data.issues} fixes={data.fixes} />
              ) : (
                <EmptyState icon={FiFileText} title="Nessun report generato">
                  <p>Il report testuale non è disponibile per questa scansione: i dati sono nelle schede Panoramica e Problemi.</p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button size="sm" onClick={() => setActiveTab("overview")}>
                      Vai a Panoramica
                    </Button>
                    <Button size="sm" onClick={() => setActiveTab("issues")}>
                      Vai a Problemi
                    </Button>
                  </div>
                </EmptyState>
              )}
            </div>
          )}

          {activeTab === "issues" && <IssuesTab data={data} />}

          {activeTab === "fixes" && <FixesTab data={data} />}
        </div>
      )}

      {/* Off-screen PDF layout for export */}
      {data && (
        <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
          <PdfReport ref={pdfRef} data={data} />
        </div>
      )}
    </div>
  );
}
