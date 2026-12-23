"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

type AccentColor = "amber" | "cyan" | "emerald" | "blue" | "purple" | "rose";

interface AiSectionProps {
  /** Markdown content to render */
  content: string;
  /** Title displayed in the header */
  title: string;
  /** Subtitle displayed below the title */
  subtitle: string;
  /** Emoji icon in the header */
  icon: string;
  /** Accent color theme */
  accent: AccentColor;
  /** Banner emoji icon */
  bannerIcon: string;
  /** Banner description text */
  bannerText: string;
  /** Download button label */
  downloadLabel: string;
  /** Filename for the downloaded JSON report */
  downloadFilename: string;
  /** JSON key used in the exported report */
  jsonKey: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COLOR MAP — maps accent names to Tailwind classes
// ═══════════════════════════════════════════════════════════════════════════════

const colorMap: Record<AccentColor, {
  border: string;
  bg: string;
  heading: string;
  strong: string;
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
  btnBg: string;
  btnHover: string;
}> = {
  amber: {
    border: "border-amber-500/40",
    bg: "to-amber-950/20",
    heading: "text-amber-400",
    strong: "text-amber-400",
    bannerBg: "bg-amber-500/10",
    bannerBorder: "border-amber-500/30",
    bannerText: "text-amber-200",
    btnBg: "bg-amber-600",
    btnHover: "hover:bg-amber-500",
  },
  cyan: {
    border: "border-cyan-500/40",
    bg: "to-cyan-950/20",
    heading: "text-cyan-400",
    strong: "text-cyan-400",
    bannerBg: "bg-cyan-500/10",
    bannerBorder: "border-cyan-500/30",
    bannerText: "text-cyan-200",
    btnBg: "bg-cyan-600",
    btnHover: "hover:bg-cyan-500",
  },
  emerald: {
    border: "border-emerald-500/40",
    bg: "to-emerald-950/20",
    heading: "text-emerald-400",
    strong: "text-emerald-400",
    bannerBg: "bg-emerald-500/10",
    bannerBorder: "border-emerald-500/30",
    bannerText: "text-emerald-200",
    btnBg: "bg-emerald-600",
    btnHover: "hover:bg-emerald-500",
  },
  blue: {
    border: "border-blue-500/40",
    bg: "to-blue-950/20",
    heading: "text-blue-400",
    strong: "text-blue-400",
    bannerBg: "bg-blue-500/10",
    bannerBorder: "border-blue-500/30",
    bannerText: "text-blue-200",
    btnBg: "bg-blue-600",
    btnHover: "hover:bg-blue-500",
  },
  purple: {
    border: "border-purple-500/40",
    bg: "to-purple-950/20",
    heading: "text-purple-400",
    strong: "text-purple-400",
    bannerBg: "bg-purple-500/10",
    bannerBorder: "border-purple-500/30",
    bannerText: "text-purple-200",
    btnBg: "bg-purple-600",
    btnHover: "hover:bg-purple-500",
  },
  rose: {
    border: "border-rose-500/40",
    bg: "to-rose-950/20",
    heading: "text-rose-400",
    strong: "text-rose-400",
    bannerBg: "bg-rose-500/10",
    bannerBorder: "border-rose-500/30",
    bannerText: "text-rose-200",
    btnBg: "bg-rose-600",
    btnHover: "hover:bg-rose-500",
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function AiSection({
  content,
  title,
  subtitle,
  icon,
  accent,
  bannerIcon,
  bannerText,
  downloadLabel,
  downloadFilename,
  jsonKey,
}: AiSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const c = colorMap[accent];

  const downloadReport = () => {
    const blob = new Blob(
      [JSON.stringify({ [jsonKey]: content }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className={`rounded-2xl border ${c.border} bg-linear-to-br from-slate-900 via-slate-900 ${c.bg} overflow-hidden shadow-xl`}
    >
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">{icon}</span>
          <div className="text-left">
            <h3 className={`text-xl font-bold ${c.heading}`}>{title}</h3>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>
        </div>
        <div
          className={`w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
        >
          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="p-6 pt-2 border-t border-slate-700/30">
          {/* Banner */}
          <div className={`${c.bannerBg} border ${c.bannerBorder} rounded-xl p-4 mb-6 flex items-start gap-4`}>
            <span className="text-2xl">{bannerIcon}</span>
            <p className={`text-sm ${c.bannerText} leading-relaxed`}>{bannerText}</p>
          </div>

          {/* Markdown Content */}
          <article className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              components={{
                h1: ({ children }) => (
                  <h1 className={`text-2xl font-bold ${c.heading} mb-5 pb-3 border-b border-slate-700/60`}>{children}</h1>
                ),
                h2: ({ children }) => (
                  <h2 className={`text-xl font-bold ${c.heading} mb-4 mt-8`}>{children}</h2>
                ),
                h3: ({ children }) => (
                  <h3 className={`text-lg font-semibold ${c.heading} mb-3 mt-6`}>{children}</h3>
                ),
                p: ({ children }) => (
                  <p className="text-slate-300 mb-4 leading-7">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="mb-5 space-y-2 pl-1">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-5 space-y-3 pl-1 list-decimal list-inside">{children}</ol>
                ),
                li: ({ children }) => (
                  <li className="text-slate-300 leading-7">{children}</li>
                ),
                strong: ({ children }) => (
                  <strong className={`${c.strong} font-bold`}>{children}</strong>
                ),
                code: ({ children }) => (
                  <code className="bg-slate-800/80 text-emerald-400 px-2 py-1 rounded text-sm font-mono">{children}</code>
                ),
                pre: ({ children }) => (
                  <pre className="bg-slate-900/90 border border-slate-700 rounded-xl p-5 overflow-x-auto text-sm my-5">{children}</pre>
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          </article>

          {/* Download Button */}
          <div className="mt-8 pt-5 border-t border-slate-700/50">
            <button
              onClick={downloadReport}
              className={`inline-flex items-center gap-3 px-5 py-3 rounded-xl ${c.btnBg} ${c.btnHover} text-white font-semibold text-sm transition-all duration-300 hover:scale-105`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              {downloadLabel}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
