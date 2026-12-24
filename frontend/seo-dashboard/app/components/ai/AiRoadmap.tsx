"use client";

import { useMemo } from "react";
import { FiDownload, FiMap } from "react-icons/fi";
import { Alert, Badge, Button, CollapsibleCard, StatTile, toneSoft, type Tone } from "../ui";

interface Props {
  content: string;
}

type Priority = "alta" | "media" | "bassa";

interface RoadmapItem {
  text: string;
  priority: Priority;
}

const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  alta: { label: "Priorità alta", tone: "danger" },
  media: { label: "Priorità media", tone: "warning" },
  bassa: { label: "Priorità bassa", tone: "info" },
};

/** Splits the AI roadmap markdown into action items grouped by priority. */
function parseRoadmap(content: string): Record<Priority, RoadmapItem[]> {
  const items: Record<Priority, RoadmapItem[]> = { alta: [], media: [], bassa: [] };
  let currentPriority: Priority = "alta";

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Skip markdown table rows, table separators and horizontal rules
    if (trimmed.startsWith("|")) continue;
    if (/^[|\-:\s]+$/.test(trimmed)) continue;

    const lowerLine = trimmed.toLowerCase();
    if (/priorità alta|priority high|🔴|alta priorità|settimana 1/.test(lowerLine)) {
      currentPriority = "alta";
      continue;
    }
    if (/priorità media|priority medium|🟡|media priorità|settimane 2|settimana 2/.test(lowerLine)) {
      currentPriority = "media";
      continue;
    }
    if (/priorità bassa|priority low|🟢|bassa priorità|mese 2/.test(lowerLine)) {
      currentPriority = "bassa";
      continue;
    }

    // Skip headers, separators and non-actionable content
    if (trimmed.startsWith("#")) continue;
    if (trimmed === "---" || trimmed === "***") continue;
    if (/riepilogo|situazione|risultati attesi|consiglio finale/.test(lowerLine)) continue;
    if (lowerLine.startsWith("la salute") || lowerLine.startsWith("il sito") || lowerLine.startsWith("questo")) continue;

    const cleanText = trimmed
      .replace(/^\d+[.)]\s*/, "")
      .replace(/^[-*•]\s*/, "")
      .replace(/^\*\*/, "")
      .replace(/\*\*$/, "")
      .trim();

    if (cleanText.length > 10 && cleanText.length < 500 && !cleanText.includes("---")) {
      items[currentPriority].push({ text: cleanText, priority: currentPriority });
    }
  }
  return items;
}

export function AiRoadmap({ content }: Props) {
  const roadmapData = useMemo(() => parseRoadmap(content), [content]);
  const totalItems = roadmapData.alta.length + roadmapData.media.length + roadmapData.bassa.length;

  const downloadReport = () => {
    const blob = new Blob([JSON.stringify({ roadmap: roadmapData }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-roadmap-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const sections: Array<{ priority: Priority; start: number }> = [
    { priority: "alta", start: 1 },
    { priority: "media", start: roadmapData.alta.length + 1 },
    { priority: "bassa", start: roadmapData.alta.length + roadmapData.media.length + 1 },
  ];

  return (
    <CollapsibleCard
      title="Roadmap SEO"
      description={`Piano d'azione per priorità · ${totalItems} attività`}
      icon={FiMap}
      defaultOpen={false}
      meta={<Badge tone="accent">AI</Badge>}
    >
      <Alert tone="info" className="mb-5">
        Attività ordinate per priorità: segui l&apos;ordine indicato per ottenere il massimo impatto nel minor tempo.
      </Alert>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <StatTile label="Alta" value={roadmapData.alta.length} tone="danger" />
        <StatTile label="Media" value={roadmapData.media.length} tone="warning" />
        <StatTile label="Bassa" value={roadmapData.bassa.length} tone="info" />
      </div>

      <div className="max-h-[600px] space-y-5 overflow-y-auto pr-1">
        {sections.map(({ priority, start }) =>
          roadmapData[priority].length ? (
            <div key={priority}>
              <div className="mb-2 flex items-center gap-2">
                <Badge tone={PRIORITY[priority].tone}>{PRIORITY[priority].label}</Badge>
                <span className="text-xs text-ink-subtle">{roadmapData[priority].length} attività</span>
              </div>
              <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                {roadmapData[priority].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={`mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md border px-1 text-[11px] font-medium tabular-nums ${toneSoft[PRIORITY[priority].tone]}`}
                    >
                      {start + idx}
                    </span>
                    <p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          ) : null
        )}
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <Button size="sm" icon={FiDownload} onClick={downloadReport}>
          Scarica roadmap
        </Button>
      </div>
    </CollapsibleCard>
  );
}
