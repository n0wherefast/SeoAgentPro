"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ScanFullResponse } from "../types/scanFull";
import { ScoreCards } from "../components/ScoreCards";
import { FullScan } from "../components/FullScan";
import { QuickScanResults } from "../components/QuickScanResults";
import { ScanProgress, advanceProgress } from "../components/ScanProgress";
import { ScanForm } from "../components/ScanForm";
import { CompetitorAnalysis } from "../components/CompetitorAnalysis";
import { TargetKeywordAnalysis } from "../components/TargetKeywordAnalysis";

import { API_BASE } from "@/lib/api";
import { openScanStream } from "@/lib/sse";
import { saveScanContext } from "@/lib/scanHistory";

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
    setProgress({ step: "start", message: "Full Scan...", percentage: 5 });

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
    <main className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 py-6 sm:py-8">
        <header className="mb-8 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">SEO Full Scan</h1>
            <p className="text-sm text-slate-300">
              Scanner SEO, confronto competitor, fix automatici e report AI.
            </p>
            
          </div>

        </header>


        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 md:p-6">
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
           

          {(loading || progress) && (
            <ScanProgress progress={progress} />
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
              {error}
            </p>
          )}
        </section>

        {data && !error && scanComplete && (
          <div className="mt-8 space-y-8">
            {/* SCORE CARDS - visualizza sempre se ci sono dati */}
            {data.seo_score && <ScoreCards data={data as ScanFullResponse} />}
            
            {/* QUICK SCAN RESULTS - mostra problemi e analisi tecnica */}
            <QuickScanResults data={data} />
            
            {/*  (FULL SCAN) */}
            <FullScan data={data as ScanFullResponse} />

            {/* TARGET KEYWORD ANALYSIS - mostra dove appaiono le keyword target */}
            {data.target_keyword_analysis?.keywords && (
              <TargetKeywordAnalysis analysis={data.target_keyword_analysis} />
            )}

            {data.competitor_error && (
              <p className="rounded-xl border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">
                Analisi competitor non riuscita: {data.competitor_error.message}
              </p>
            )}

            {/* COMPETITOR ANALYSIS SECTION - include radar, ranking, keywords, strategy */}
            {data.ranking && <CompetitorAnalysis data={data as ScanFullResponse} />}
          </div>
        )}

        {!data && !loading && !error && (
          <p className="mt-6 text-sm text-slate-400">
            Inserisci un URL (e opzionalmente un competitor) per vedere il report completo.
          </p>
        )}
      </div>
    </main>
  );
}