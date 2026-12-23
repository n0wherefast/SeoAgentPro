"use client";

import React from "react";

type KeywordPresence = {
  keyword: string;
  in_title: boolean;
  in_meta_description: boolean;
  in_h1: boolean;
  in_h2: boolean;
  in_content: boolean;
  in_url: boolean;
  in_alt_text: boolean;
  content_count: number;
  optimization_score: number; // 0-100
  status: "optimized" | "needs_work" | "missing";
};

type KeywordAnalysis = {
  keywords: KeywordPresence[];
  total_keywords: number;
  keywords_found: number;
  coverage_percent: number;
  summary: string;
};

export function TargetKeywordAnalysis({ analysis }: { analysis: KeywordAnalysis }) {
  if (!analysis || !Array.isArray(analysis.keywords) || analysis.keywords.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 md:p-6">
        <h3 className="text-lg font-bold mb-2">🔑 Keyword Target Analysis</h3>
        <p className="text-sm text-slate-300">Nessuna keyword target fornita o rilevata.</p>
      </section>
    );
  }

  const scoreColor = (score: number) => {
    if (score >= 70) return "text-emerald-400";
    if (score >= 40) return "text-yellow-300";
    return "text-rose-400";
  };

  const statusBadge = (status: KeywordPresence["status"]) => {
    switch (status) {
      case "optimized":
        return <span className="rounded-full bg-emerald-900/40 text-emerald-300 px-2 py-0.5 text-xs">Optimized</span>;
      case "needs_work":
        return <span className="rounded-full bg-yellow-900/40 text-yellow-300 px-2 py-0.5 text-xs">Needs work</span>;
      default:
        return <span className="rounded-full bg-rose-900/40 text-rose-300 px-2 py-0.5 text-xs">Missing</span>;
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 md:p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold">🔑 Keyword Target Analysis</h3>
        <div className="text-sm text-slate-300">
          Coverage: <span className="font-semibold">{analysis.coverage_percent}%</span>
        </div>
      </div>
      <p className="text-sm text-slate-300 mb-4">{analysis.summary}</p>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-900">
            <tr className="text-slate-300">
              <th className="px-3 py-2 text-left">Keyword</th>
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Meta</th>
              <th className="px-3 py-2">H1</th>
              <th className="px-3 py-2">H2</th>
              <th className="px-3 py-2">Content</th>
              <th className="px-3 py-2">URL</th>
              <th className="px-3 py-2">ALT</th>
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {analysis.keywords.slice(0, 50).map((k) => (
              <tr key={k.keyword} className="border-t border-slate-800">
                <td className="px-3 py-2 font-medium text-slate-100">{k.keyword}</td>
                <td className="px-3 py-2">{k.in_title ? "✅" : "❌"}</td>
                <td className="px-3 py-2">{k.in_meta_description ? "✅" : "❌"}</td>
                <td className="px-3 py-2">{k.in_h1 ? "✅" : "❌"}</td>
                <td className="px-3 py-2">{k.in_h2 ? "✅" : "❌"}</td>
                <td className="px-3 py-2">{k.in_content ? `✅ (${k.content_count})` : "❌"}</td>
                <td className="px-3 py-2">{k.in_url ? "✅" : "❌"}</td>
                <td className="px-3 py-2">{k.in_alt_text ? "✅" : "❌"}</td>
                <td className={`px-3 py-2 font-semibold ${scoreColor(k.optimization_score)}`}>{k.optimization_score}</td>
                <td className="px-3 py-2">{statusBadge(k.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {analysis.keywords.length > 50 && (
        <p className="mt-2 text-xs text-slate-400">Mostrate le prime 50 keyword, totale: {analysis.total_keywords}</p>
      )}
    </section>
  );
}
