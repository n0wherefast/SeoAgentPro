"use client";

import { ScoreCards } from "./ScoreCards";
import { OnPageProblems } from "./quickscan/OnPageProblems";
import { PerfMetrics } from "./quickscan/PerfMetrics";
import { ScrapingSection } from "./quickscan/ScrapingSection";
import { TechnicalAnalysis } from "./quickscan/TechnicalAnalysis";

interface Props {
  data: any;
}

/** Results shared by quick scan and full scan: scores, page data, issues, technical checks, performance. */
export function QuickScanResults({ data }: Props) {
  const metrics = data.performance?.metrics;
  return (
    <div className="space-y-4">
      {data.seo_score && <ScoreCards data={data} />}

      {data.scrape && <ScrapingSection data={data.scrape} technical={data.technical?.technical_flags} performance={data.performance} />}

      <OnPageProblems errors={data.onpage_errors || []} />

      {(data.technical || data.scrape?.images) && (
        <TechnicalAnalysis
          technicalFlags={data.technical?.technical_flags}
          errors={data.technical?.technical_errors}
          images={data.scrape?.images}
        />
      )}

      {metrics && Object.keys(metrics).length > 0 && <PerfMetrics metrics={metrics} />}
    </div>
  );
}
