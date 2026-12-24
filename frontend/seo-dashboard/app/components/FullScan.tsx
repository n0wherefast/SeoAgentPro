"use client";

import { FiCode, FiEdit3, FiTool } from "react-icons/fi";
import { AiSection } from "./ai/AiSection";
import { AiRoadmap } from "./ai/AiRoadmap";
import { SitemapAnalysis } from "./ai/SitemapAnalysis";
import { SectionLabel } from "./ui";

interface AiSectionsProps {
  data: any;
}

function extractContent(value: any): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && typeof value.content === "string") return value.content;
  return null;
}

/** AI reports and sitemap of a full scan (scores and performance are in QuickScanResults). */
export function FullScan({ data }: AiSectionsProps) {
  const autofix = extractContent(data?.ai_autofix);
  const schema = extractContent(data?.ai_schema);
  const expandedContent = extractContent(data?.ai_expanded_content);
  const roadmap = extractContent(data?.ai_roadmap);
  const sitemapAnalysis = data?.sitemap_analysis;

  const hasAi = roadmap || autofix || schema || expandedContent;
  if (!hasAi && !sitemapAnalysis) return null;

  return (
    <div className="space-y-8">
      {hasAi && (
        <section>
          <SectionLabel>Analisi AI</SectionLabel>
          <div className="space-y-3">
            {roadmap && <AiRoadmap content={roadmap} />}
            {autofix && (
              <AiSection
                content={autofix}
                title="Correzioni prioritarie"
                subtitle="Fix tecnici suggeriti, con codice pronto"
                icon={FiTool}
                bannerText="Correzioni prioritarie per il sito. Applicale nell'ordine indicato per massimizzare l'impatto SEO."
                downloadLabel="Scarica report"
                downloadFilename="ai-autofix-report.json"
                jsonKey="autofix"
              />
            )}
            {schema && (
              <AiSection
                content={schema}
                title="Schema markup"
                subtitle="Dati strutturati JSON-LD per i motori di ricerca"
                icon={FiCode}
                bannerText="Schema markup consigliato per migliorare la visibilità nei risultati di ricerca e abilitare i rich snippet."
                downloadLabel="Scarica schema"
                downloadFilename="ai-schema-report.json"
                jsonKey="schema"
              />
            )}
            {expandedContent && (
              <AiSection
                content={expandedContent}
                title="Contenuti"
                subtitle="Suggerimenti editoriali e miglioramenti"
                icon={FiEdit3}
                bannerText="Suggerimenti per arricchire e ottimizzare i contenuti, con attenzione a qualità, rilevanza ed esperienza utente."
                downloadLabel="Scarica contenuti"
                downloadFilename="ai-content-report.json"
                jsonKey="expandedContent"
              />
            )}
          </div>
        </section>
      )}

      {sitemapAnalysis && (
        <section>
          <SectionLabel>Struttura del sito</SectionLabel>
          <SitemapAnalysis data={sitemapAnalysis} />
        </section>
      )}
    </div>
  );
}
