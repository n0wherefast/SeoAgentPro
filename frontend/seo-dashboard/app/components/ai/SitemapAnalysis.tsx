import React from "react";

interface SitemapAnalysisProps {
  data: any;
}

export function SitemapAnalysis({ data }: SitemapAnalysisProps) {
  if (!data) return null;
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mt-2">
      <h3 className="text-lg font-bold text-emerald-300 mb-2">Sitemap Analysis</h3>
      <div className="text-slate-300 text-sm mb-2">
        <div><b>URL:</b> <span className="break-all">{data.sitemap_url}</span></div>
        <div><b>Type:</b> {data.is_index ? "Sitemap Index" : "Sitemap"}</div>
        <div><b>Total URLs:</b> {data.total_urls}</div>
        {data.errors?.length > 0 && (
          <div className="mt-2 text-red-400">
            <b>Errors:</b>
            <ul className="list-disc ml-6">
              {data.errors.map((err: string, i: number) => <li key={i}>{err}</li>)}
            </ul>
          </div>
        )}
        {data.invalid?.length > 0 && (
          <div className="mt-2 text-yellow-400">
            <b>Invalid URLs (sample):</b>
            <ul className="list-disc ml-6">
              {data.invalid.slice(0, 10).map((inv: any, i: number) => (
                <li key={i}>{inv.url} {inv.status ? `(status ${inv.status})` : inv.error ? `(error: ${inv.error})` : null}</li>
              ))}
            </ul>
          </div>
        )}
        {data.urls?.length > 0 && (
          <details className="mt-2">
            <summary className="cursor-pointer text-emerald-400">Show URLs ({data.urls.length})</summary>
            <ul className="list-disc ml-6 max-h-48 overflow-y-auto">
              {data.urls.slice(0, 50).map((u: string, i: number) => <li key={i} className="break-all">{u}</li>)}
              {data.urls.length > 50 && <li>...and {data.urls.length - 50} more</li>}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}
