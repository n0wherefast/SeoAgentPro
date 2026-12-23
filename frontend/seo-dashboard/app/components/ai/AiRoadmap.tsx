"use client";

import { useState, useMemo } from "react";

interface Props {
  content: string;
}

interface RoadmapItem {
  text: string;
  priority: "alta" | "media" | "bassa";
}

// Configurazione colori per priorità
const priorityConfig = {
  alta: {
    label: "🔴 Priorità Alta",
    bgCard: "bg-red-500/10",
    borderCard: "border-red-500/40",
    badgeBg: "bg-red-500",
    badgeText: "text-white",
    textColor: "text-red-300",
    numberBg: "bg-red-500/20",
    numberText: "text-red-400",
  },
  media: {
    label: "🟡 Priorità Media",
    bgCard: "bg-yellow-500/10",
    borderCard: "border-yellow-500/40",
    badgeBg: "bg-yellow-500",
    badgeText: "text-black",
    textColor: "text-yellow-300",
    numberBg: "bg-yellow-500/20",
    numberText: "text-yellow-400",
  },
  bassa: {
    label: "🟢 Priorità Bassa",
    bgCard: "bg-green-500/10",
    borderCard: "border-green-500/40",
    badgeBg: "bg-green-500",
    badgeText: "text-white",
    textColor: "text-green-300",
    numberBg: "bg-green-500/20",
    numberText: "text-green-400",
  },
};

export function AiRoadmap({ content }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  // Parse content into structured roadmap items
  const roadmapData = useMemo(() => {
    const items: { alta: RoadmapItem[]; media: RoadmapItem[]; bassa: RoadmapItem[] } = {
      alta: [],
      media: [],
      bassa: [],
    };

    let currentPriority: "alta" | "media" | "bassa" = "alta";
    const lines = content.split("\n");

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Skip markdown table rows (lines starting with |)
      if (trimmed.startsWith("|")) continue;
      
      // Skip table separators and horizontal rules
      if (/^[\|\-\:\s]+$/.test(trimmed)) continue;

      // Detect priority headers
      const lowerLine = trimmed.toLowerCase();
      if (lowerLine.includes("priorità alta") || lowerLine.includes("priority high") || lowerLine.includes("🔴") || lowerLine.includes("alta priorità") || lowerLine.includes("settimana 1")) {
        currentPriority = "alta";
        continue;
      }
      if (lowerLine.includes("priorità media") || lowerLine.includes("priority medium") || lowerLine.includes("🟡") || lowerLine.includes("media priorità") || lowerLine.includes("settimane 2") || lowerLine.includes("settimana 2")) {
        currentPriority = "media";
        continue;
      }
      if (lowerLine.includes("priorità bassa") || lowerLine.includes("priority low") || lowerLine.includes("🟢") || lowerLine.includes("bassa priorità") || lowerLine.includes("mese 2")) {
        currentPriority = "bassa";
        continue;
      }

      // Skip headers, separators, and non-actionable content
      if (trimmed.startsWith("#")) continue;
      if (trimmed === "---" || trimmed === "***") continue;
      if (lowerLine.includes("riepilogo") || lowerLine.includes("situazione") || lowerLine.includes("risultati attesi") || lowerLine.includes("consiglio finale")) continue;
      
      // Skip lines that look like descriptions/explanations (not action items)
      if (lowerLine.startsWith("la salute") || lowerLine.startsWith("il sito") || lowerLine.startsWith("questo")) continue;

      // Extract list items (remove bullets, numbers, dashes)
      const cleanText = trimmed
        .replace(/^[\d]+[\.\)]\s*/, "") // Remove "1." or "1)"
        .replace(/^[-*•]\s*/, "") // Remove "- " or "* " or "• "
        .replace(/^\*\*/, "").replace(/\*\*$/, "") // Remove bold markers
        .trim();

      // Only add if it looks like an action item (reasonable length, not a section title)
      if (cleanText.length > 10 && cleanText.length < 500 && !cleanText.includes("---")) {
        items[currentPriority].push({
          text: cleanText,
          priority: currentPriority,
        });
      }
    }

    return items;
  }, [content]);

  const downloadReport = () => {
    const blob = new Blob([JSON.stringify({ roadmap: roadmapData }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-roadmap-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalItems = roadmapData.alta.length + roadmapData.media.length + roadmapData.bassa.length;

  return (
    <section className="rounded-2xl border border-purple-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-purple-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">🗺️</span>
          <div className="text-left">
            <h3 className="text-xl font-bold text-purple-400">Roadmap SEO</h3>
            <p className="text-sm text-slate-500">Piano d&apos;azione prioritario • {totalItems} attività</p>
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
        <div className="p-6 pt-2 border-t border-slate-700/30">
          {/* Banner */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 mb-6 flex items-start gap-4">
            <span className="text-2xl">🎯</span>
            <p className="text-sm text-purple-200 leading-relaxed">
              Piano d&apos;azione ordinato per priorità. Segui l&apos;ordine indicato per massimizzare l&apos;impatto SEO nel minor tempo.
            </p>
          </div>

          {/* Priority Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
              <span className="text-3xl font-bold text-red-400">{roadmapData.alta.length}</span>
              <p className="text-sm text-red-300 mt-1">Alta</p>
            </div>
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-center">
              <span className="text-3xl font-bold text-yellow-400">{roadmapData.media.length}</span>
              <p className="text-sm text-yellow-300 mt-1">Media</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-center">
              <span className="text-3xl font-bold text-green-400">{roadmapData.bassa.length}</span>
              <p className="text-sm text-green-300 mt-1">Bassa</p>
            </div>
          </div>

          {/* Scrollable Roadmap Content */}
          <div className="max-h-[600px] overflow-y-auto pr-2 space-y-6 custom-scrollbar">
            {/* Alta Priorità */}
            {roadmapData.alta.length > 0 && (
              <PrioritySection
                priority="alta"
                items={roadmapData.alta}
                startNumber={1}
              />
            )}

            {/* Media Priorità */}
            {roadmapData.media.length > 0 && (
              <PrioritySection
                priority="media"
                items={roadmapData.media}
                startNumber={roadmapData.alta.length + 1}
              />
            )}

            {/* Bassa Priorità */}
            {roadmapData.bassa.length > 0 && (
              <PrioritySection
                priority="bassa"
                items={roadmapData.bassa}
                startNumber={roadmapData.alta.length + roadmapData.media.length + 1}
              />
            )}
          </div>

          {/* Download Button */}
          <div className="mt-8 pt-5 border-t border-slate-700/50">
            <button
              onClick={downloadReport}
              className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition-all duration-300 hover:scale-105"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Scarica Roadmap
            </button>
          </div>
        </div>
      )}

      {/* Custom Scrollbar Styles */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(30, 41, 59, 0.5);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(139, 92, 246, 0.5);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(139, 92, 246, 0.7);
        }
      `}</style>
    </section>
  );
}

// Sub-component for each priority section
function PrioritySection({
  priority,
  items,
  startNumber,
}: {
  priority: "alta" | "media" | "bassa";
  items: RoadmapItem[];
  startNumber: number;
}) {
  const config = priorityConfig[priority];

  return (
    <div className={`rounded-xl border ${config.borderCard} ${config.bgCard} overflow-hidden`}>
      {/* Priority Header */}
      <div className={`px-4 py-3 border-b ${config.borderCard} flex items-center gap-3`}>
        <span className={`px-3 py-1.5 rounded-full text-sm font-bold ${config.badgeBg} ${config.badgeText}`}>
          {priority.toUpperCase()}
        </span>
        <span className={`text-base font-semibold ${config.textColor}`}>
          {config.label} ({items.length})
        </span>
      </div>

      {/* Items List */}
      <div className="p-4 space-y-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-4 p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/60 transition-colors"
          >
            {/* Number Badge */}
            <div className={`flex shrink-0 w-9 h-9 rounded-full ${config.numberBg} flex items-center justify-center`}>
              <span className={`text-base font-bold ${config.numberText}`}>
                {startNumber + idx}
              </span>
            </div>
            {/* Text Content */}
            <p className="text-slate-300 text-base leading-relaxed flex-1">
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

