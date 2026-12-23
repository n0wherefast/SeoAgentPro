"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ClusterData {
  clusters?: Record<string, string[]>;
  centroids?: string[][];
}

interface KeywordAnalysisData {
  your_keywords?: Array<{ kw: string; score?: number } | string>;
  competitor_keywords?: Array<{ kw: string; score?: number } | string>;
  keyword_overlap?: string[];
  keyword_gap?: string[];
  clusters?: ClusterData | Record<string, string[]> | string[][];
}

interface Props {
  data: KeywordAnalysisData;
}

export function KeywordAnalysis({ data }: Props) {
  const [isOpen, setIsOpen] = useState(true);

  // Normalizza keywords (possono essere oggetti {kw, score} o stringhe)
  const normalizeKeywords = (keywords: Array<{ kw: string; score?: number } | string> | undefined) => {
    if (!keywords) return [];
    return keywords.map(k => typeof k === 'string' ? k : k.kw);
  };

  const yourKeywords = normalizeKeywords(data.your_keywords);
  const compKeywords = normalizeKeywords(data.competitor_keywords);

  const keywordChartData = [
    {
      name: "Le Tue Keywords",
      count: yourKeywords.length,
      fill: "#10b981",
    },
    {
      name: "Keywords Competitor",
      count: compKeywords.length,
      fill: "#f97316",
    },
    {
      name: "In Comune",
      count: data.keyword_overlap?.length ?? 0,
      fill: "#22d3ee",
    },
    {
      name: "Gap (ti mancano)",
      count: data.keyword_gap?.length ?? 0,
      fill: "#ef4444",
    },
  ];

  // Process clusters - gestisce entrambi i formati
  const getClustersData = (): { clusters: string[][]; centroids: string[][] } => {
    if (!data.clusters) return { clusters: [], centroids: [] };
    
    // Formato: { clusters: {...}, centroids: [...] }
    if ('clusters' in data.clusters && typeof data.clusters.clusters === 'object') {
      const clusterObj = data.clusters as ClusterData;
      const clustersArray = Object.values(clusterObj.clusters || {});
      return {
        clusters: clustersArray,
        centroids: clusterObj.centroids || []
      };
    }
    
    // Formato legacy: array diretto o oggetto
    if (Array.isArray(data.clusters)) {
      return { clusters: data.clusters, centroids: [] };
    }
    
    // Formato: oggetto {0: [...], 1: [...]}
    return { 
      clusters: Object.values(data.clusters as Record<string, string[]>), 
      centroids: [] 
    };
  };

  const { clusters: clustersArray, centroids } = getClustersData();

  return (
    <section className="rounded-2xl border border-blue-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-blue-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">🔑</span>
          <div className="text-left">
            <h3 className="text-xl font-bold text-blue-400">Keyword Analysis</h3>
            <p className="text-sm text-slate-500">
              {data.keyword_gap?.length ?? 0} gap, {data.keyword_overlap?.length ?? 0} in comune
            </p>
          </div>
        </div>
        <div className={`w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-6">
          {/* Summary Chart */}
          <div className="rounded-xl bg-slate-900/60 p-4 h-64 border border-slate-700/30">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={keywordChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" fontSize={12} />
                <YAxis dataKey="name" type="category" width={140} stroke="#9ca3af" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Keyword Gap */}
          {data.keyword_gap && data.keyword_gap.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-semibold text-rose-400 flex items-center gap-2">
                <span>🔴</span>
                Keywords che ti Mancano ({data.keyword_gap.length})
              </h4>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-4 bg-rose-500/10 rounded-xl border border-rose-500/30">
                {data.keyword_gap.slice(0, 30).map((kw) => (
                  <span
                    key={kw}
                    className="bg-rose-950/60 text-rose-200 text-sm px-3 py-1.5 rounded-full border border-rose-800/50"
                  >
                    {kw}
                  </span>
                ))}
                {data.keyword_gap.length > 30 && (
                  <span className="text-slate-400 text-sm px-3 py-1.5 italic">
                    +{data.keyword_gap.length - 30} altre
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Keyword Overlap */}
          {data.keyword_overlap && data.keyword_overlap.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-semibold text-emerald-400 flex items-center gap-2">
                <span>✅</span>
                Keywords in Comune ({data.keyword_overlap.length})
              </h4>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/30">
                {data.keyword_overlap.slice(0, 30).map((kw) => (
                  <span
                    key={kw}
                    className="bg-emerald-950/60 text-emerald-200 text-sm px-3 py-1.5 rounded-full border border-emerald-800/50"
                  >
                    {kw}
                  </span>
                ))}
                {data.keyword_overlap.length > 30 && (
                  <span className="text-slate-400 text-sm px-3 py-1.5 italic">
                    +{data.keyword_overlap.length - 30} altre
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Clusters */}
          {clustersArray.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sky-400 flex items-center gap-2">
                  <span>🎯</span>
                  Keyword Clusters ({clustersArray.length})
                </h4>
              </div>
              
              {/* Spiegazione pratica */}
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-4 space-y-3">
                <div className="flex gap-3">
                  <span className="text-2xl">💡</span>
                  <div>
                    <h5 className="text-base font-semibold text-sky-300 mb-2">Cosa sono e come usarli?</h5>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      I <strong className="text-sky-300">keyword clusters</strong> raggruppano parole chiave simili per argomento. 
                      Ogni cluster rappresenta un <strong className="text-white">tema specifico</strong> su cui potresti creare contenuti.
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t border-sky-500/20">
                  <div className="flex gap-2">
                    <span className="text-lg">📝</span>
                    <div>
                      <p className="text-sm font-medium text-slate-200">Crea un articolo per cluster</p>
                      <p className="text-xs text-slate-500">Ogni cluster = 1 pagina/articolo dedicato</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-lg">🏗️</span>
                    <div>
                      <p className="text-sm font-medium text-slate-200">Struttura il sito</p>
                      <p className="text-xs text-slate-500">Usa i cluster come categorie/sezioni</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-lg">🔗</span>
                    <div>
                      <p className="text-sm font-medium text-slate-200">Collega le pagine</p>
                      <p className="text-xs text-slate-500">Link interni tra keywords dello stesso cluster</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-lg">🎯</span>
                    <div>
                      <p className="text-sm font-medium text-slate-200">Prioritizza i gap</p>
                      <p className="text-xs text-slate-500">Inizia dai cluster con più keywords mancanti</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {clustersArray.slice(0, 6).map((cluster, idx) => {
                  const clusterKeywords = Array.isArray(cluster) ? cluster : [String(cluster)];
                  const centroidTerms = centroids[idx] || [];
                  
                  // Suggerimento azione basato sul cluster
                  const actionSuggestions = [
                    "Crea una guida completa su questo tema",
                    "Scrivi un articolo di confronto/recensione",
                    "Prepara una FAQ dettagliata",
                    "Crea un tutorial passo-passo",
                    "Scrivi un caso studio/esempio pratico",
                    "Prepara una checklist scaricabile",
                  ];
                  
                  return (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-800/50 border border-sky-500/30 overflow-hidden"
                    >
                      {/* Header con centroid */}
                      <div className="bg-sky-500/10 px-4 py-3 border-b border-sky-500/20">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-sky-300 uppercase tracking-wide">
                            Cluster {idx + 1}
                          </span>
                          <span className="text-xs text-slate-500">
                            {clusterKeywords.length} keywords
                          </span>
                        </div>
                        {centroidTerms.length > 0 && (
                          <p className="text-sm font-medium text-white">
                            {centroidTerms.slice(0, 3).join(" • ")}
                          </p>
                        )}
                      </div>
                      
                      {/* Keywords list */}
                      <div className="p-4 space-y-3">
                        <div className="flex flex-wrap gap-1.5">
                          {clusterKeywords.slice(0, 8).map((kw, kwIdx) => (
                            <span
                              key={kwIdx}
                              className="bg-sky-950/60 text-sky-200 text-xs px-2 py-1 rounded-md border border-sky-800/40"
                            >
                              {kw}
                            </span>
                          ))}
                          {clusterKeywords.length > 8 && (
                            <span className="text-xs text-slate-500 px-2 py-1">
                              +{clusterKeywords.length - 8}
                            </span>
                          )}
                        </div>
                        
                        {/* Azione suggerita */}
                        <div className="pt-2 border-t border-slate-700/50">
                          <p className="text-xs text-slate-500 flex items-center gap-1.5">
                            <span className="text-amber-400">💡</span>
                            <span className="text-amber-300/80">{actionSuggestions[idx % actionSuggestions.length]}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
