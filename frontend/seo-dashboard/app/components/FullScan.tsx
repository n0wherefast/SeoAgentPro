"use client";

// ═══════════════════════════════════════════════════════════════════════════════
// IMPORTS - Componenti AI separati
// ═══════════════════════════════════════════════════════════════════════════════

import { AiSection } from "./ai/AiSection";
import { AiRoadmap } from "./ai/AiRoadmap";
import { PerfMetrics } from "./quickscan/PerfMetrics";
import { SitemapAnalysis } from "./ai/SitemapAnalysis";

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface AiSectionsProps {
  data: any;
}

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function extractContent(value: any): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && typeof value.content === "string") return value.content;
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT: FullScan

// Componente principale che raggruppa tutte le sezioni AI
// ═══════════════════════════════════════════════════════════════════════════════

export function FullScan
({ data }: AiSectionsProps) {


  // Extract content from data object
  const autofix = extractContent(data?.ai_autofix);
  const schema = extractContent(data?.ai_schema);
  const expandedContent = extractContent(data?.ai_expanded_content);
  const roadmap = extractContent(data?.ai_roadmap);
  const sitemapAnalysis = data?.sitemap_analysis;

  // Check if there's any AI content to display
  const hasAnyContent = autofix || schema || expandedContent || roadmap || sitemapAnalysis;
  if (!hasAnyContent) {
    return null;
  }

  // DEBUG: mostra sempre i dati raw ricevuti
  return (
    <div className="mt-10 space-y-8">
      
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MAIN HEADER */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <header className="border-b border-slate-700/50 pb-6">
      
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <span className="text-3xl">🤖</span>
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white">
              Analisi AI
            </h2>
            <p className="text-slate-400 mt-1">
              Report e suggerimenti generati dall&apos;intelligenza artificiale
            </p>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* AI SECTIONS - Componenti separati (ordine logico) */}
      {/* 1. Roadmap - Panoramica problemi e piano strategico */}
      {/* 2. AutoFix - Fix tecnici con codice pronto */}
      {/* 3. Schema  - Dati strutturati JSON-LD */}
      {/* 4. Content - Suggerimenti contenuto */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="space-y-6">
        {roadmap && <AiRoadmap content={roadmap} />}
        {autofix && (
          <AiSection
            content={autofix}
            title="AutoFix"
            subtitle="Correzioni automatiche suggerite"
            icon="🔧"
            accent="amber"
            bannerIcon="💡"
            bannerText="Queste sono le correzioni prioritarie suggerite per migliorare il tuo sito. Implementa i fix nell'ordine indicato per massimizzare l'impatto SEO."
            downloadLabel="Scarica Report"
            downloadFilename="ai-autofix-report.json"
            jsonKey="autofix"
          />
        )}
        {schema && (
          <AiSection
            content={schema}
            title="Schema Markup"
            subtitle="Dati strutturati per i motori di ricerca"
            icon="📋"
            accent="cyan"
            bannerIcon="📊"
            bannerText="Schema markup consigliato per migliorare la visibilità nei risultati di ricerca e abilitare i rich snippets di Google."
            downloadLabel="Scarica Schema"
            downloadFilename="ai-schema-report.json"
            jsonKey="schema"
          />
        )}
        {expandedContent && (
          <AiSection
            content={expandedContent}
            title="Contenuto Espanso"
            subtitle="Suggerimenti editoriali e miglioramenti"
            icon="📝"
            accent="emerald"
            bannerIcon="✍️"
            bannerText="Suggerimenti per arricchire e ottimizzare i contenuti del tuo sito. Focus su qualità, rilevanza e user experience."
            downloadLabel="Scarica Contenuti"
            downloadFilename="ai-content-report.json"
            jsonKey="expandedContent"
          />
        )}
        {sitemapAnalysis && <SitemapAnalysis data={sitemapAnalysis} />}
        {/* 4. METRICHE PERFORMANCE DETTAGLIATE */}
        {data.performance?.metrics && (<PerfMetrics metrics={data.performance.metrics} /> )}
      </div>
    </div>
  );
}

