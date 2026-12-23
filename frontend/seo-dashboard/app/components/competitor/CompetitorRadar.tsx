"use client";

import { useState } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

interface RadarDataset {
  label: string;
  data: number[];
}

interface Props {
  labels: string[];
  datasets: RadarDataset[];
}

export function CompetitorRadar({ labels, datasets }: Props) {
  const [isOpen, setIsOpen] = useState(true);

  // Trova i dataset per nome (flessibile)
  const yourDataset = datasets.find(d => 
    d.label.toLowerCase().includes("you") || d.label.toLowerCase().includes("tuo")
  );
  const compDataset = datasets.find(d => 
    d.label.toLowerCase().includes("competitor") || d.label.toLowerCase().includes("comp")
  );

  // Transform data for Recharts
  const radarChartData = labels.map((label, idx) => ({
    metric: label,
    you: yourDataset?.data[idx] ?? 0,
    competitor: compDataset?.data[idx] ?? 0,
  }));

  if (radarChartData.length === 0) return null;

  // Calcola area coperta (per insight)
  const yourTotal = radarChartData.reduce((sum, d) => sum + d.you, 0);
  const compTotal = radarChartData.reduce((sum, d) => sum + d.competitor, 0);
  const maxPossible = labels.length * 100;

  return (
    <section className="rounded-2xl border border-cyan-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-cyan-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">📡</span>
          <div className="text-left">
            <h3 className="text-xl font-bold text-cyan-400">Radar Chart</h3>
            <p className="text-sm text-slate-500">Confronto visuale delle metriche</p>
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
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-4">
          
          {/* Descrizione */}
          <div className="rounded-xl bg-cyan-500/5 border border-cyan-500/20 p-4">
            <div className="flex gap-3">
              <span className="text-xl">💡</span>
              <div className="text-sm text-slate-400">
                <p>
                  <strong className="text-cyan-400">Come leggere il radar:</strong> Ogni asse rappresenta una metrica SEO. 
                  L&apos;area verde è il tuo sito, l&apos;area arancione è il competitor. 
                  <strong className="text-slate-300"> Più l&apos;area è ampia, migliore è il punteggio complessivo.</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="rounded-xl bg-slate-900/60 p-4 h-96 border border-slate-700/30">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarChartData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="#374151" strokeDasharray="3 3" />
                <PolarAngleAxis 
                  dataKey="metric" 
                  stroke="#9ca3af" 
                  fontSize={12}
                  tick={{ fill: '#94a3b8' }}
                />
                <PolarRadiusAxis 
                  angle={90} 
                  domain={[0, 100]} 
                  stroke="#4b5563" 
                  fontSize={10}
                  tickCount={5}
                />
                <Radar
                  name="Il Tuo Sito"
                  dataKey="you"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.4}
                  strokeWidth={2}
                />
                <Radar
                  name="Competitor"
                  dataKey="competitor"
                  stroke="#f97316"
                  fill="#f97316"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#1e293b", 
                    border: "1px solid #475569", 
                    borderRadius: "8px" 
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-center">
              <p className="text-xs text-slate-400 uppercase tracking-wide">Copertura Tuo Sito</p>
              <p className="text-3xl font-bold text-emerald-400 mt-1">
                {Math.round((yourTotal / maxPossible) * 100)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">{yourTotal} / {maxPossible} punti</p>
            </div>
            <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 p-4 text-center">
              <p className="text-xs text-slate-400 uppercase tracking-wide">Copertura Competitor</p>
              <p className="text-3xl font-bold text-orange-400 mt-1">
                {Math.round((compTotal / maxPossible) * 100)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">{compTotal} / {maxPossible} punti</p>
            </div>
          </div>

          {/* Metric Breakdown */}
          <div className="rounded-xl bg-slate-800/40 border border-slate-700/50 p-5">
            <h5 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <span>📊</span> Dettaglio per metrica
            </h5>
            <div className="space-y-4">
              {radarChartData.map((item) => {
                const diff = item.you - item.competitor;
                const winner = diff > 0 ? "you" : diff < 0 ? "comp" : "tie";
                const absDiff = Math.abs(diff);
                
                return (
                  <div key={item.metric} className="space-y-2">
                    {/* Header row */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-300">{item.metric}</span>
                      <div className="flex items-center gap-2">
                        {winner !== "tie" && (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            winner === "you" 
                              ? "bg-emerald-500/20 text-emerald-400" 
                              : "bg-orange-500/20 text-orange-400"
                          }`}>
                            {winner === "you" ? `+${absDiff} punti` : `-${absDiff} punti`}
                          </span>
                        )}
                        {winner === "tie" && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-600/40 text-slate-400">
                            Pari
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {/* Double progress bar */}
                    <div className="space-y-1.5">
                      {/* Your bar */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500 w-12">Tu</span>
                        <div className="flex-1 h-3 bg-slate-700/60 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              winner === "you" ? "bg-emerald-500" : "bg-emerald-500/60"
                            }`}
                            style={{ width: `${item.you}%` }}
                          />
                        </div>
                        <span className={`text-sm font-mono w-10 text-right ${
                          winner === "you" ? "text-emerald-400 font-semibold" : "text-slate-400"
                        }`}>
                          {item.you}
                        </span>
                      </div>
                      
                      {/* Competitor bar */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500 w-12">Comp</span>
                        <div className="flex-1 h-3 bg-slate-700/60 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              winner === "comp" ? "bg-orange-500" : "bg-orange-500/60"
                            }`}
                            style={{ width: `${item.competitor}%` }}
                          />
                        </div>
                        <span className={`text-sm font-mono w-10 text-right ${
                          winner === "comp" ? "text-orange-400 font-semibold" : "text-slate-400"
                        }`}>
                          {item.competitor}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
