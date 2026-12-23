"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { QuickScanResults } from "../components/QuickScanResults";
import { ScanForm } from "../components/ScanForm";
import { ScanProgress, advanceProgress } from "../components/ScanProgress";

import { API_BASE } from "@/lib/api";
import { openScanStream } from "@/lib/sse";
import { saveScanContext } from "@/lib/scanHistory";

export default function QuickScanPage() {
  const [url, setUrl] = useState("");
  const [competitor, setCompetitor] = useState("");
  const [keywords, setKeywords] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);
  const [progress, setProgress] = useState<{ step: string; message: string; percentage: number } | null>(null);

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
    setData({ url: target });
    setProgress({ step: "start", message: "Avvio Quick Scan...", percentage: 5 });

    const params = new URLSearchParams({ url: target });
    const events = ["scrape", "technical", "onpage_errors", "performance", "authority", "seo_score"];

    cancelRef.current = openScanStream(`${API_BASE}/quick-scan?${params.toString()}`, events, {
      onEvent: (name, value) => {
        setData((prev: any) => ({ ...(prev ?? {}), [name]: value }));
        setProgress((prev) => ({ step: name, message: `Ricevuto: ${name}`, percentage: advanceProgress(prev, name) }));
      },
      onDone: (done) => {
        setProgress({ step: "done", message: "Scansione completata!", percentage: 100 });
        saveScanContext({
          scan_id: done?.scan_id,
          domain: done?.domain || new URL(target).hostname,
          url: done?.url || target,
          seo_score: done?.seo_score ?? 0,
          type: "quick-scan",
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
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Quick Scan</h1>
          <p className="text-sm text-slate-300">Esegui una scansione rapida per ottenere problemi on-page e analisi tecnica.</p>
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
            scanType={"quick"}
            setScanType={() => {}}
            showFullOption={false}
            showExtras={false}
            onSubmit={handleSubmit}
          />

          {(loading || progress) && <ScanProgress progress={progress} />}

          {error && <p className="mt-4 rounded-xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">{error}</p>}
        </section>

        {data && !error && (
          <div className="mt-6">
            <QuickScanResults data={data} />
          </div>
        )}

        {!data && !loading && !error && (
          <p className="mt-6 text-sm text-slate-400">Inserisci un URL per avviare una Quick Scan.</p>
        )}
      </div>
    </main>
  );
}
