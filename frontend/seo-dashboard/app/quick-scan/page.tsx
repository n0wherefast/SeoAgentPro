"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { QuickScanResults } from "../components/QuickScanResults";
import { ScanForm } from "../components/ScanForm";
import { ScanProgress, advanceProgress } from "../components/ScanProgress";

import { API_BASE } from "@/lib/api";
import { openScanStream } from "@/lib/sse";
import { saveScanContext } from "@/lib/scanHistory";
import { FiSearch, FiZap } from "react-icons/fi";
import { Alert, EmptyState, PageHeader } from "../components/ui";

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
    <div>
      <PageHeader
        icon={FiZap}
        title="Quick Scan"
        description="Scansione rapida di una pagina: problemi on-page, meta tag e controlli tecnici. Non usa l'AI."
      />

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

      {(loading || progress) && <ScanProgress progress={progress} mode="quick" />}

      {error && (
        <Alert tone="danger" title="Scansione non riuscita" className="mt-4">
          {error}
        </Alert>
      )}

      {data && !error && (
        <div className="mt-6">
          <QuickScanResults data={data} />
        </div>
      )}

      {!data && !loading && !error && (
        <div className="mt-6">
          <EmptyState icon={FiSearch} title="Nessuna scansione avviata">
            Inserisci l&apos;URL di una pagina per vedere problemi on-page e analisi tecnica.
          </EmptyState>
        </div>
      )}
    </div>
  );
}
