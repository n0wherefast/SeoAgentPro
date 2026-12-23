"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface ScoreSet {
  authority?: number | null;
  content?: number | null;
  performance?: number | null;
  technical?: number | null;
  keyword_coverage?: number | null;
}

interface RankingData {
  my_overall: number;
  comp_overall: number;
  my_scores: ScoreSet;
  comp_scores: ScoreSet;
  winner: string;
  delta?: Record<string, number | null>;
}

// Componente per l'analisi interpretativa come un Data Analyst
function DataAnalysisInsight({ 
  ranking, 
  myScores, 
  compScores 
}: { 
  ranking: RankingData; 
  myScores: ScoreSet; 
  compScores: ScoreSet;
}) {
  // Calcola differenze e identifica punti di forza/debolezza
  const metrics = [
    { key: "authority", label: "Trust signals", you: myScores.authority ?? 0, comp: compScores.authority ?? 0 },
    { key: "content", label: "Content", you: myScores.content ?? 0, comp: compScores.content ?? 0 },
    { key: "performance", label: "Performance", you: myScores.performance ?? 0, comp: compScores.performance ?? 0 },
    { key: "technical", label: "Technical", you: myScores.technical ?? 0, comp: compScores.technical ?? 0 },
    { key: "keyword_coverage", label: "Keywords", you: myScores.keyword_coverage ?? 0, comp: compScores.keyword_coverage ?? 0 },
  ];

  const strengths = metrics.filter(m => m.you > m.comp && m.you > 0);
  const weaknesses = metrics.filter(m => m.comp > m.you && m.comp > 0);
  const ties = metrics.filter(m => m.you === m.comp && m.you > 0);
  
  const biggestGap = [...weaknesses].sort((a, b) => (b.comp - b.you) - (a.comp - a.you))[0];
  const biggestAdvantage = [...strengths].sort((a, b) => (b.you - b.comp) - (a.you - a.comp))[0];
  
  const overallDiff = ranking.my_overall - ranking.comp_overall;
  const overallDiffPercent = ranking.comp_overall > 0 
    ? Math.abs(Math.round((overallDiff / ranking.comp_overall) * 100)) 
    : 0;

  return (
    <div className="rounded-xl bg-slate-800/40 border border-slate-700/50 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-2xl">📊</span>
        <h4 className="text-lg font-bold text-white">Analisi Interpretativa</h4>
      </div>

      {/* Verdetto Generale */}
      <div className={`p-4 rounded-lg ${
        ranking.winner === "you" 
          ? "bg-emerald-500/10 border border-emerald-500/30" 
          : ranking.winner === "competitor"
            ? "bg-orange-500/10 border border-orange-500/30"
            : "bg-blue-500/10 border border-blue-500/30"
      }`}>
        <p className="text-base text-slate-300 leading-relaxed">
          {ranking.winner === "you" ? (
            <>
              <strong className="text-emerald-400">✅ Il tuo sito è in vantaggio</strong> con un punteggio complessivo di <strong className="text-white">{ranking.my_overall}</strong> contro <strong className="text-white">{ranking.comp_overall}</strong> del competitor
              {overallDiffPercent > 0 && <> ({overallDiffPercent}% in più)</>}.
            </>
          ) : ranking.winner === "competitor" ? (
            <>
              <strong className="text-orange-400">⚠️ Il competitor è in vantaggio</strong> con un punteggio di <strong className="text-white">{ranking.comp_overall}</strong> contro il tuo <strong className="text-white">{ranking.my_overall}</strong>
              {overallDiffPercent > 0 && <> ({overallDiffPercent}% in meno)</>}.
            </>
          ) : (
            <>
              <strong className="text-blue-400">🤝 Situazione di parità</strong> — entrambi i siti hanno punteggi molto simili ({ranking.my_overall} vs {ranking.comp_overall}).
            </>
          )}
        </p>
      </div>

      {/* Punti di Forza */}
      {strengths.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
            <span>💪</span> I tuoi punti di forza ({strengths.length})
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {strengths.map(s => (
              <div key={s.key} className="flex items-center justify-between bg-emerald-500/5 rounded-lg px-3 py-2 border border-emerald-500/20">
                <span className="text-slate-300">{s.label}</span>
                <span className="text-emerald-400 font-mono text-sm">
                  {s.you} vs {s.comp} <span className="text-emerald-300">(+{s.you - s.comp})</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Aree di Miglioramento */}
      {weaknesses.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
            <span>🎯</span> Aree dove il competitor ti supera ({weaknesses.length})
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {weaknesses.map(w => (
              <div key={w.key} className="flex items-center justify-between bg-orange-500/5 rounded-lg px-3 py-2 border border-orange-500/20">
                <span className="text-slate-300">{w.label}</span>
                <span className="text-orange-400 font-mono text-sm">
                  {w.you} vs {w.comp} <span className="text-orange-300">(-{w.comp - w.you})</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insight Chiave */}
      <div className="bg-slate-900/60 rounded-lg p-4 border border-slate-700/30">
        <h5 className="text-sm font-semibold text-cyan-400 mb-3 flex items-center gap-2">
          <span>🔍</span> Insight chiave per la strategia
        </h5>
        <ul className="space-y-2 text-sm text-slate-400">
          {biggestGap && (
            <li className="flex items-start gap-2">
              <span className="text-orange-400 mt-0.5">▸</span>
              <span>
                <strong className="text-slate-200">Priorità massima:</strong> Migliora <strong className="text-orange-300">{biggestGap.label}</strong> — 
                hai un gap di {biggestGap.comp - biggestGap.you} punti. Questo è il tuo punto più debole rispetto al competitor.
              </span>
            </li>
          )}
          {biggestAdvantage && (
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-0.5">▸</span>
              <span>
                <strong className="text-slate-200">Consolida il vantaggio:</strong> In <strong className="text-emerald-300">{biggestAdvantage.label}</strong> hai 
                +{biggestAdvantage.you - biggestAdvantage.comp} punti di vantaggio — mantieni questa posizione.
              </span>
            </li>
          )}
          {weaknesses.length === 0 && strengths.length > 0 && (
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-0.5">▸</span>
              <span>
                <strong className="text-slate-200">Ottima posizione!</strong> Non hai aree critiche — 
                concentrati sul mantenere i tuoi punti di forza e monitorare il competitor.
              </span>
            </li>
          )}
          {ranking.winner === "competitor" && overallDiffPercent > 20 && (
            <li className="flex items-start gap-2">
              <span className="text-red-400 mt-0.5">▸</span>
              <span>
                <strong className="text-slate-200">Gap significativo:</strong> Il competitor ha un vantaggio del {overallDiffPercent}% — 
                è necessario un piano d&apos;azione strutturato per colmare il divario.
              </span>
            </li>
          )}
          {ties.length > 0 && (
            <li className="flex items-start gap-2">
              <span className="text-blue-400 mt-0.5">▸</span>
              <span>
                <strong className="text-slate-200">Aree di parità:</strong> In {ties.map(t => t.label).join(", ")} siete alla pari — 
                piccoli miglioramenti qui possono fare la differenza.
              </span>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

interface Props {
  ranking: RankingData;
  keywordGapCount: number;
}

export function RankingComparison({ ranking, keywordGapCount }: Props) {
  const [isOpen, setIsOpen] = useState(true);

  const myScores = ranking.my_scores ?? {};
  const compScores = ranking.comp_scores ?? {};

  const rankingData = [
    {
      metric: "Overall",
      you: ranking.my_overall ?? 0,
      competitor: ranking.comp_overall ?? 0,
    },
    {
      metric: "Trust signals",
      you: myScores.authority ?? 0,
      competitor: compScores.authority ?? 0,
    },
    {
      metric: "Content",
      you: myScores.content ?? 0,
      competitor: compScores.content ?? 0,
    },
    {
      metric: "Performance",
      you: myScores.performance ?? 0,
      competitor: compScores.performance ?? 0,
    },
    {
      metric: "Technical",
      you: myScores.technical ?? 0,
      competitor: compScores.technical ?? 0,
    },
    {
      metric: "Keywords",
      you: myScores.keyword_coverage ?? 0,
      competitor: compScores.keyword_coverage ?? 0,
    },
  ];

  return (
    <section className="rounded-2xl border border-amber-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-amber-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">🏆</span>
          <div className="text-left">
            <h3 className="text-xl font-bold text-amber-400">Ranking Comparison</h3>
            <p className="text-sm text-slate-500">Confronto punteggi con competitor</p>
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
          {/* Score Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Il Tuo Punteggio</p>
              <p className="mt-2 text-4xl font-bold text-emerald-400">
                {ranking.my_overall}
              </p>
            </div>
            <div className="rounded-xl border border-orange-500/40 bg-orange-500/10 p-4">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Competitor</p>
              <p className="mt-2 text-4xl font-bold text-orange-400">
                {ranking.comp_overall}
              </p>
            </div>
            <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 p-4">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Vincitore</p>
              <p className="mt-2 text-2xl font-bold text-blue-400 flex items-center gap-2">
                <span className="text-3xl">{ranking.winner === "you" ? "🥇" : "🥈"}</span>
                {ranking.winner === "you" ? "Tu" : "Competitor"}
              </p>
            </div>
            <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-4">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Keyword Gap</p>
              <p className="mt-2 text-4xl font-bold text-violet-400">
                {keywordGapCount}
              </p>
            </div>
          </div>

          {/* Descrizione esplicativa */}
          <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4">
            <div className="flex gap-3">
              <span className="text-xl">💡</span>
              <div className="space-y-2 text-sm text-slate-400">
                <p>
                  <strong className="text-amber-400">Come leggere questo grafico:</strong> Le barre verdi rappresentano il tuo sito, quelle arancioni il competitor. Più alta è la barra, migliore è il punteggio (0-100).
                </p>
                <ul className="list-disc list-inside space-y-1 ml-1">
                  <li><strong className="text-slate-300">Overall:</strong> Punteggio complessivo che combina tutte le metriche</li>
                  <li><strong className="text-slate-300">Authority:</strong> Quanto il sito è autorevole (basato su link interni/esterni)</li>
                  <li><strong className="text-slate-300">Content:</strong> Qualità e quantità dei contenuti testuali</li>
                  <li><strong className="text-slate-300">Performance:</strong> Velocità di caricamento della pagina</li>
                  <li><strong className="text-slate-300">Technical:</strong> Aspetti tecnici SEO (canonical, robots.txt, sitemap, HTTPS)</li>
                  <li><strong className="text-slate-300">Keywords:</strong> Copertura delle parole chiave nel titolo e heading</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Ranking Chart */}
          <div className="rounded-xl bg-slate-900/60 p-4 h-80 border border-slate-700/30">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rankingData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="metric" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Legend />
                <Bar dataKey="you" fill="#10b981" name="Il Tuo Sito" radius={[4, 4, 0, 0]} />
                <Bar dataKey="competitor" fill="#f97316" name="Competitor" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Analisi Interpretativa - Data Analyst Style */}
          <DataAnalysisInsight ranking={ranking} myScores={myScores} compScores={compScores} />
        </div>
      )}
    </section>
  );
}
