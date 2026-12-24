"use client";

import { FormEvent, useEffect, useRef, useState, type ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  FiAlertTriangle, FiBarChart2, FiCode, FiDownload, FiFileText, FiLayers, FiLoader, FiSearch, FiSquare, FiUsers,
} from "react-icons/fi";
import type { ScanFullResponse } from "../types/scanFull";
import { ScanForm } from "../components/ScanForm";
import { ScanProgress, advanceProgress } from "../components/ScanProgress";
import { ScoreCards } from "../components/ScoreCards";
import { ScrapingSection } from "../components/quickscan/ScrapingSection";
import { OnPageProblems } from "../components/quickscan/OnPageProblems";
import { TechnicalAnalysis } from "../components/quickscan/TechnicalAnalysis";
import { PerfMetrics } from "../components/quickscan/PerfMetrics";
import { SitemapAnalysis } from "../components/ai/SitemapAnalysis";
import { TargetKeywordAnalysis } from "../components/TargetKeywordAnalysis";
import { CompetitorAnalysis } from "../components/CompetitorAnalysis";
import { AiAssets, aiText } from "../components/audit/AiAssets";
import { DiscoveredCompetitors } from "../components/audit/DiscoveredCompetitors";
import { FixesTab } from "../components/audit/FixesTab";
import ReportRenderer from "../components/audit/ReportRenderer";
import PdfReport from "../components/audit/PdfReport";
import { Alert, Button, EmptyState, PageHeader, Tabs } from "../components/ui";

import { API_BASE } from "@/lib/api";
import { openScanStream } from "@/lib/sse";
import { saveScanContext } from "@/lib/scanHistory";

type Scan = Record<string, any>;
type TabId = "overview" | "issues" | "fixes" | "competitors" | "report";

const AUDIT_EVENTS = [
  "scrape", "onpage_errors", "technical", "target_keyword_analysis", "sitemap_analysis",
  "performance", "authority", "seo_score", "competitors", "competitor_error", "ranking", "radar",
  "keyword_analysis", "ai_strategy", "fixes", "ai_schema", "ai_expanded_content", "report",
];

/** Every issue of the scan: network-level technical checks first, then on-page and security. */
function allIssues(data: Scan): any[] {
  const technical = Array.isArray(data.technical?.technical_errors) ? data.technical.technical_errors : [];
  const onpage = Array.isArray(data.onpage_errors) ? data.onpage_errors : [];
  return [...technical, ...onpage];
}

/** Shape expected by the PDF and the report table (it was the advanced audit's payload). */
function reportData(data: Scan) {
  const competitors: any[] = Array.isArray(data.competitors) && data.competitors.length
    ? data.competitors
    : data.ranking?.competitor_url
    ? [{ name: data.ranking.competitor_url, url: data.ranking.competitor_url, compared: true }]
    : [];
  return {
    url: data.url,
    seo_score: data.seo_score?.score ?? 0,
    seo_data: data.scrape ?? {},
    issues: allIssues(data),
    fixes: Array.isArray(data.fixes) ? data.fixes : [],
    competitors,
    report: aiText(data.report) ?? "",
  };
}

function Pending({ loading, icon, title, children }: { loading: boolean; icon: IconType; title: string; children?: ReactNode }) {
  return (
    <EmptyState icon={loading ? FiLoader : icon} title={loading ? "In preparazione…" : title}>
      {loading ? "L'AI sta ancora lavorando: questa sezione si riempie appena è pronta." : children}
    </EmptyState>
  );
}

export default function FullScanPage() {
  const [url, setUrl] = useState("");
  const [competitor, setCompetitor] = useState("");
  const [keywords, setKeywords] = useState("");
  const [autoCompetitors, setAutoCompetitors] = useState(true);
  const [scanType, setScanType] = useState<"quick" | "full">("full");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Scan | null>(null);
  const [progress, setProgress] = useState<{ step: string; message: string; percentage: number } | null>(null);
  const [tab, setTab] = useState<TabId>("overview");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const cancelRef = useRef<(() => void) | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const target = url.trim();
    if (!target) {
      setError("Inserisci un URL valido.");
      return;
    }

    cancelRef.current?.();
    setLoading(true);
    setTab("overview");
    setData({ url: target });
    setProgress({ step: "start", message: "Avvio audit", percentage: 5 });

    const params = new URLSearchParams({ url: target });
    if (competitor.trim()) params.set("competitor_url", competitor.trim());
    else if (autoCompetitors) params.set("auto_competitors", "3");
    const kwList = keywords.split(",").map((k) => k.trim()).filter(Boolean);
    if (kwList.length) params.set("keywords", kwList.join(","));

    cancelRef.current = openScanStream(`${API_BASE}/scan-full/stream?${params.toString()}`, AUDIT_EVENTS, {
      onEvent: (name, value) => {
        setData((prev) => ({ ...(prev ?? {}), [name]: value }));
        setProgress((prev) => ({ step: name, message: name, percentage: advanceProgress(prev, name) }));
      },
      onDone: (done) => {
        setProgress({ step: "done", message: "Scansione completata", percentage: 100 });
        saveScanContext({
          scan_id: done?.scan_id,
          domain: done?.domain || new URL(target).hostname,
          url: done?.url || target,
          seo_score: done?.seo_score ?? 0,
          type: "full-scan",
        });
        setLoading(false);
      },
      onError: (message) => {
        setError(message);
        setLoading(false);
      },
    });
  };

  const handleStop = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    setLoading(false);
    setProgress(null);
    setError("Audit interrotto: i risultati già ricevuti restano visibili qui sotto.");
  };

  async function handleDownloadPdf() {
    if (!data || !pdfRef.current) return;
    setPdfError("");
    setPdfLoading(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      const safeName = String(data.url || "report").replace(/^https?:\/\//, "").replace(/[^\w.-]+/g, "_");
      // pagebreak is supported by html2pdf.js but missing from its type definitions
      const options = {
        margin: 0,
        filename: `seo-report-${safeName}.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true },
        jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] },
      };
      await html2pdf().set(options).from(pdfRef.current).save();
    } catch (err: any) {
      setPdfError(err?.message || "Errore nella generazione del PDF.");
    } finally {
      setPdfLoading(false);
    }
  }

  const ready = !!data?.seo_score;
  const issues = data ? allIssues(data) : [];
  const report = data ? reportData(data) : null;
  const reportText = aiText(data?.report);
  const metrics = data?.performance?.metrics;
  const discovered: any[] = Array.isArray(data?.competitors) ? data.competitors : [];

  return (
    <div>
      <PageHeader
        icon={FiLayers}
        title="Audit completo"
        description="Analisi tecnica e on-page, performance, sitemap, fix e contenuti AI, confronto con i competitor e report finale con roadmap e PDF."
      />

      <ScanForm
        url={url}
        setUrl={setUrl}
        competitor={competitor}
        setCompetitor={setCompetitor}
        keywords={keywords}
        setKeywords={setKeywords}
        autoCompetitors={autoCompetitors}
        setAutoCompetitors={setAutoCompetitors}
        loading={loading}
        scanType={scanType}
        setScanType={setScanType}
        showFullOption={true}
        showQuickOption={false}
        showExtras={true}
        onSubmit={handleSubmit}
      />

      {(loading || progress) && <ScanProgress progress={progress} />}
      {loading && (
        <div className="mt-2 flex justify-end">
          <Button size="sm" variant="ghost" icon={FiSquare} onClick={handleStop}>
            Interrompi
          </Button>
        </div>
      )}

      {error && (
        <Alert tone={error.startsWith("Audit interrotto") ? "warning" : "danger"} title={error.startsWith("Audit interrotto") ? undefined : "Scansione non riuscita"} className="mt-4">
          {error}
        </Alert>
      )}

      {data && ready && (
        <div className="mt-8 space-y-6">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "overview", label: "Panoramica", icon: FiBarChart2 },
              { id: "issues", label: "Problemi", icon: FiAlertTriangle, count: issues.length },
              { id: "fixes", label: "Fix AI", icon: FiCode, count: Array.isArray(data.fixes) ? data.fixes.length : undefined },
              { id: "competitors", label: "Competitor", icon: FiUsers },
              { id: "report", label: "Report", icon: FiFileText },
            ]}
          />

          {tab === "overview" && (
            <div className="space-y-4">
              <ScoreCards data={data} />
              {data.scrape && <ScrapingSection data={data.scrape} technical={data.technical?.technical_flags} performance={data.performance} />}
              {metrics && Object.keys(metrics).length > 0 && <PerfMetrics metrics={metrics} />}
              {data.sitemap_analysis && <SitemapAnalysis data={data.sitemap_analysis} />}
              {data.target_keyword_analysis?.keywords && <TargetKeywordAnalysis analysis={data.target_keyword_analysis} />}
            </div>
          )}

          {tab === "issues" && (
            <div className="space-y-4">
              <OnPageProblems errors={data.onpage_errors || []} />
              <TechnicalAnalysis
                technicalFlags={data.technical?.technical_flags}
                errors={data.technical?.technical_errors}
                images={data.scrape?.images}
              />
            </div>
          )}

          {tab === "fixes" && (
            <div className="space-y-4">
              {Array.isArray(data.fixes) ? (
                <FixesTab fixes={data.fixes} issues={issues} />
              ) : (
                <Pending loading={loading} icon={FiCode} title="Nessun fix generato" />
              )}
              <AiAssets schema={data.ai_schema} content={data.ai_expanded_content} />
            </div>
          )}

          {tab === "competitors" && (
            <div className="space-y-4">
              {data.competitor_error && (
                <Alert tone="warning" title="Analisi competitor non completata">
                  {data.competitor_error.message}
                </Alert>
              )}
              <DiscoveredCompetitors competitors={discovered} />
              {data.ranking ? (
                <CompetitorAnalysis data={data as unknown as ScanFullResponse} />
              ) : (
                !data.competitor_error && (
                  <Pending loading={loading} icon={FiUsers} title="Nessun competitor analizzato">
                    Indica l&apos;URL di un competitor, oppure attiva la ricerca automatica, e rilancia l&apos;audit.
                  </Pending>
                )
              )}
            </div>
          )}

          {tab === "report" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Report PDF</h2>
                  <p className="text-xs text-ink-muted">Punteggi, problemi, fix e report AI in un documento da condividere.</p>
                </div>
                <Button variant="primary" icon={FiDownload} loading={pdfLoading} onClick={handleDownloadPdf} disabled={loading || !reportText}>
                  {pdfLoading ? "Generazione PDF…" : "Scarica PDF"}
                </Button>
              </div>
              {pdfError && <Alert tone="danger">{pdfError}</Alert>}
              {reportText && report ? (
                <ReportRenderer report={reportText} url={String(data.url || url)} />
              ) : (
                <Pending loading={loading} icon={FiFileText} title="Nessun report generato">
                  Il report non è disponibile per questa scansione: i dati sono nelle schede Panoramica e Problemi.
                </Pending>
              )}
            </div>
          )}
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6">
          <EmptyState icon={FiSearch} title="Nessun audit avviato">
            Inserisci un URL. Competitor e keyword sono opzionali: senza competitor, l&apos;audit può cercarli in automatico.
          </EmptyState>
        </div>
      )}

      {/* Off-screen layout used for the PDF export */}
      {report && reportText && (
        <div style={{ position: "absolute", left: "-9999px", top: 0 }} aria-hidden>
          <PdfReport ref={pdfRef} data={report} />
        </div>
      )}
    </div>
  );
}
