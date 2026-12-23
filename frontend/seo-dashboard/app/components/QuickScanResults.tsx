"use client";

import { ScrapingSection } from "./quickscan/ScrapingSection";
import { OnPageProblems } from "./quickscan/OnPageProblems";
import { TechnicalAnalysis } from "./quickscan/TechnicalAnalysis";


interface Props {
  data: any;
}

export function QuickScanResults({ data }: Props) {
  return (
    <div className="mt-8 space-y-4">
      {/* 1. DATI SCRAPING */}
      {data.scrape && <ScrapingSection data={data.scrape} technical={data.technical?.technical_flags} performance={data.performance} />}
      
      {/* 2. PROBLEMI ONPAGE - sempre visibile */}
      <OnPageProblems errors={data.onpage_errors || []} />

      {/* 3. ANALISI TECNICA (Config + Problemi + Immagini unificati) */}
      {(data.technical || data.scrape?.images) && (
        <TechnicalAnalysis 
          technicalFlags={data.technical?.technical_flags}
          errors={data.technical?.technical_errors}
          images={data.scrape?.images}
        />
      )}
    
     

    </div>
  );
}
