"use client";

import { useState, useEffect } from "react";

interface ScanProgress {
  step: string;
  message: string;
  percentage: number;
}

const stepMap: Record<string, number> = {
  start: 5,
  scrape: 10,
  onpage_errors: 20,
  technical: 25,
  target_keyword_analysis: 30,
  sitemap_analysis: 40,
  performance: 55,
  authority: 70,
  seo_score: 80,
  ai_autofix: 85,
  ai_schema: 87,
  ai_expanded_content: 90,
  ai_roadmap: 92,
  ranking: 95,
  radar: 96,
  keyword_analysis: 97,
  ai_strategy: 98,
  done: 100,
};

// Color palette for pulse animation
const pulseColors = [
  "#34d399", // emerald-400
  "#22d3ee", // cyan-400
  "#0e6dfc", // blue-400
  "#f91d16", // orange-500
  "#f97316", // orange-500
  "#facc15", // yellow-400
  "#4ade80", // green-400
];


// Animated pulse wave indicator with color cycling
function PulseWaveIndicator() {
  const [colorIndex, setColorIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setColorIndex((prev) => (prev + 1) % pulseColors.length);
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-[3px] h-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="w-1 rounded-full animate-pulse-wave"
          style={{
            animationDelay: `${i * 0.15}s`,
            height: "100%",
            backgroundColor: pulseColors[(colorIndex + i) % pulseColors.length],
            transition: "background-color 0.3s ease",
          }}
        />
      ))}
      <style jsx>{`
        @keyframes pulse-wave {
          0%, 100% {
            transform: scaleY(0.3);
            opacity: 0.5;
          }
          50% {
            transform: scaleY(1);
            opacity: 1;
          }
        }
        .animate-pulse-wave {
          animation: pulse-wave 1s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

export function ScanProgress({ progress }: { progress: ScanProgress | null }) {
  if (!progress) return null;

  const stepMessages: Record<string, string> = {
    start: "🚀 Avvio scansione...",
    scrape: "📝 Scraping contenuti...",
    technical: "⚙️ Analisi tecnica...",
    target_keyword_analysis: "🎯 Analisi keyword target...",
    sitemap_analysis: "🗺️ Analisi sitemap...",
    onpage_errors: "🔍 Controllo errori onpage...",
    performance: "⚡ Valutazione performance...",
    authority: "👑 Analisi autorità...",
    seo_score: "📊 Calcolo SEO score...",
    ai_autofix: "🤖 Generazione autofix...",
    ai_schema: "🏷️ Generazione schema...",
    ai_expanded_content: "📝 Espansione contenuti...",
    ai_roadmap: "🛣️ Generazione roadmap...",
    ranking: "🏆 Confronto ranking...",
    radar: "📡 Creazione radar...",
    keyword_analysis: "🔑 Analisi keyword...",
    ai_strategy: "🚀 Generazione strategia AI...",
    done: "✅ Scansione completata!",
  };

  const percentage = stepMap[progress.step] || progress.percentage || 0;
  const message = stepMessages[progress.step] || progress.message;
  const isDone = progress.step === "done";

  return (
    <div className="rounded-xl border border-emerald-800/50 bg-emerald-950/20 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-emerald-400">{message}</span>
          {!isDone && <PulseWaveIndicator />}
        </div>
        <span className="text-xs text-slate-400 font-mono">{percentage}%</span>
      </div>
      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            percentage === 100 ? "bg-emerald-500" : "bg-emerald-400"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="grid grid-cols-8 gap-1 text-xs">
        {Object.entries(stepMap)
          .slice(0, 16)
          .map(([step, stepPercent]) => (
            <div
              key={step}
              className={`h-1 rounded-full transition-all ${
                percentage >= stepPercent ? "bg-emerald-500" : "bg-slate-700"
              }`}
              title={stepMessages[step]}
            />
          ))}
      </div>
    </div>
  );
}
