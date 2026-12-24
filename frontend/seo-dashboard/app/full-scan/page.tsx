"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ScanFullResponse } from "../types/scanFull";
import { FullScan } from "../components/FullScan";
import { QuickScanResults } from "../components/QuickScanResults";
import { ScanProgress, advanceProgress } from "../components/ScanProgress";
import { ScanForm } from "../components/ScanForm";
import { CompetitorAnalysis } from "../components/CompetitorAnalysis";
import { TargetKeywordAnalysis } from "../components/TargetKeywordAnalysis";

import { API_BASE } from "@/lib/api";
import { openScanStream } from "@/lib/sse";
import { saveScanContext } from "@/lib/scanHistory";
import { FiLayers, FiSearch } from "react-icons/fi";
import { Alert, EmptyState, PageHeader } from "../components/ui";

type PartialScan = Partial<ScanFullResponse> & {
  target_keyword_analysis?: any;
  competitor_error?: { message?: string };
};

const FULL_SCAN_EVENTS = [
  "scrape", "onpage_errors", "technical", "target_keyword_analysis", "sitemap_analysis",
  "performance", "authority", "seo_score", "ai_autofix", "ai_schema", "ai_expanded_content",
  "ai_roadmap", "ranking", "radar", "keyword_analysis", "ai_strategy", "competitor_error",
];

export default function FullScanPage() {
  const [url, setUrl] = useState("");
  const [competitor, setCompetitor] = useState("");
  const [keywords, setKeywords] = useState("");
  const [scanType, setScanType] = useState<"quick" | "full">("full");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PartialScan | null>(null);
  const [progress, setProgress] = useState<{ step: string; message: string; percentage: number } | null>(null);
  const [scanComplete, setScanComplete] = useState(false);

  const cancelRef = useRef<(() => void) | null>(null);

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
    setScanComplete(false);
    setData({ url: target });
    setProgress({ step: "start", message: "Avvio Full Scan", percentage: 5 });

    const params = new URLSearchParams({ url: target });
    if (competitor.trim()) params.set("competitor_url", competitor.trim());
    const kwList = keywords.split(",").map((k) => k.trim()).filter(Boolean);
    if (kwList.length) params.set("keywords", kwList.join(","));

    cancelRef.current = openScanStream(`${API_BASE}/scan-full/stream?${params.toString()}`, FULL_SCAN_EVENTS, {
      onEvent: (name, value) => {
        setData((prev) => ({ ...(prev ?? {}), [name]: value }));
        setProgress((prev) => ({ step: name, message: `Ricevuto: ${name}`, percentage: advanceProgress(prev, name) }));
      },
      onDone: (done) => {
        setScanComplete(true);
        setProgress({ step: "done", message: "Scansione completata!", percentage: 100 });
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

  return (
    <div>
      <PageHeader
        icon={FiLayers}
        title="Full Scan"
        description="Audit completo: analisi tecnica, performance, sitemap, report AI e confronto con un competitor."
      />

      <ScanForm
        url={url}
        setUrl={setUrl}
        competitor={competitor}
        setCompetitor={setCompetitor}
        keywords={keywords}
        setKeywords={setKeywords}
        loading={loading}
        scanType={scanType}
        setScanType={setScanType}
        showFullOption={true}
        showQuickOption={false}
        showExtras={true}
        onSubmit={handleSubmit}
      />

      {(loading || progress) && <ScanProgress progress={progress} />}

      {error && (
        <Alert tone="danger" title="Scansione non riuscita" className="mt-4">
          {error}
        </Alert>
      )}

      {data && !error && scanComplete && (
        <div className="mt-8 space-y-8">
          <QuickScanResults data={data} />

          <FullScan data={data as ScanFullResponse} />

          {data.target_keyword_analysis?.keywords && <TargetKeywordAnalysis analysis={data.target_keyword_analysis} />}

          {data.competitor_error && (
            <Alert tone="warning" title="Analisi competitor non riuscita">
              {data.competitor_error.message}
            </Alert>
          )}

          {data.ranking && <CompetitorAnalysis data={data as ScanFullResponse} />}
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6">
          <EmptyState icon={FiSearch} title="Nessuna scansione avviata">
            Inserisci un URL, e se vuoi un competitor e alcune keyword, per generare il report completo.
          </EmptyState>
        </div>
      )}
    </div>
  );
}
