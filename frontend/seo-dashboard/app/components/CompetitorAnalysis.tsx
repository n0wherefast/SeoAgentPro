"use client";

import { RankingComparison } from "./competitor/RankingComparison";
import { CompetitorRadar } from "./competitor/CompetitorRadar";
import { KeywordAnalysis } from "./competitor/KeywordAnalysis";
import { AiStrategy } from "./competitor/AiStrategy";
import { ScanFullResponse } from "../types/scanFull";

interface Props {
  data: ScanFullResponse;
}

export function CompetitorAnalysis({ data }: Props) {
  if (!data.ranking) return null;

  const keywordGapCount = data.keyword_analysis?.keyword_gap?.length ?? 0;

  return (
    <div className="space-y-6 border-t border-slate-800 pt-8">
      {/* Header */}
      <header className="border-b border-slate-700/50 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-lg">
            <span className="text-3xl">📊</span>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white">
              Analisi Competitor
            </h2>
            <p className="text-slate-400 mt-1">
              Confronto dettagliato con il tuo competitor
            </p>
          </div>
        </div>
      </header>

      {/* Sections */}
      <div className="space-y-6">
        {/* 1. Ranking Comparison */}
        <RankingComparison 
          ranking={data.ranking} 
          keywordGapCount={keywordGapCount} 
        />

        {/* 2. Radar Chart */}
        {data.radar?.labels && data.radar?.datasets && (
          <CompetitorRadar 
            labels={data.radar.labels} 
            datasets={data.radar.datasets} 
          />
        )}

        {/* 3. Keyword Analysis */}
        {data.keyword_analysis && (
          <KeywordAnalysis data={data.keyword_analysis} />
        )}

        {/* 4. AI Strategy */}
        {data.ai_strategy && (
          <AiStrategy 
            content={
              typeof data.ai_strategy === "string" 
                ? data.ai_strategy 
                : typeof data.ai_strategy === "object" && data.ai_strategy !== null && "content" in data.ai_strategy
                  ? String((data.ai_strategy as { content: unknown }).content)
                  : JSON.stringify(data.ai_strategy, null, 2)
            } 
          />
        )}
        
      </div>
    </div>
  );
}
