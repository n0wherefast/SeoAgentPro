"use client";

import { RankingComparison } from "./competitor/RankingComparison";
import { CompetitorRadar } from "./competitor/CompetitorRadar";
import { KeywordAnalysis } from "./competitor/KeywordAnalysis";
import { AiStrategy } from "./competitor/AiStrategy";
import { ScanFullResponse } from "../types/scanFull";
import { SectionLabel } from "./ui";

interface Props {
  data: ScanFullResponse;
}

function strategyText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "content" in value) return String((value as { content: unknown }).content);
  return JSON.stringify(value, null, 2);
}

export function CompetitorAnalysis({ data }: Props) {
  if (!data.ranking) return null;

  const keywordGapCount = data.keyword_analysis?.keyword_gap?.length ?? 0;

  return (
    <section>
      <SectionLabel>Analisi competitor</SectionLabel>
      <div className="space-y-3">
        <RankingComparison ranking={data.ranking} keywordGapCount={keywordGapCount} />
        {data.radar?.labels && data.radar?.datasets && <CompetitorRadar labels={data.radar.labels} datasets={data.radar.datasets} />}
        {data.keyword_analysis && <KeywordAnalysis data={data.keyword_analysis} />}
        {data.ai_strategy && <AiStrategy content={strategyText(data.ai_strategy)} />}
      </div>
    </section>
  );
}
