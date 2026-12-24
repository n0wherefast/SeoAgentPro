"use client";

import { FiCode, FiEdit3 } from "react-icons/fi";
import { AiSection } from "../ai/AiSection";

export function aiText(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && typeof (value as { content?: unknown }).content === "string") {
    return (value as { content: string }).content;
  }
  return null;
}

/** AI-generated assets that are not fixes: JSON-LD schema and content suggestions. */
export function AiAssets({ schema, content }: { schema: unknown; content: unknown }) {
  const schemaText = aiText(schema);
  const contentText = aiText(content);
  if (!schemaText && !contentText) return null;

  return (
    <div className="space-y-3">
      {schemaText && (
        <AiSection
          content={schemaText}
          title="Schema markup"
          subtitle="Dati strutturati JSON-LD per i motori di ricerca"
          icon={FiCode}
          bannerText="Schema markup consigliato per migliorare la visibilità nei risultati di ricerca e abilitare i rich snippet."
          downloadLabel="Scarica schema"
          downloadFilename="ai-schema.json"
          jsonKey="schema"
        />
      )}
      {contentText && (
        <AiSection
          content={contentText}
          title="Contenuti"
          subtitle="Suggerimenti editoriali e miglioramenti"
          icon={FiEdit3}
          bannerText="Suggerimenti per arricchire e ottimizzare i contenuti, con attenzione a qualità, rilevanza ed esperienza utente."
          downloadLabel="Scarica contenuti"
          downloadFilename="ai-contenuti.json"
          jsonKey="expandedContent"
        />
      )}
    </div>
  );
}
