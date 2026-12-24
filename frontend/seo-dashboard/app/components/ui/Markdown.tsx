"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "./index";

/**
 * Shared typography for AI-generated markdown (reports, chat answers, strategies).
 * Emojis written by the model are kept as they are. GFM is on, so tables and task lists render.
 */
const COMPONENTS: Components = {
  h1: ({ children }) => <h1 className="mb-4 mt-2 border-b border-line pb-2 text-lg font-semibold text-ink">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-7 text-base font-semibold text-ink first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-5 text-sm font-semibold text-ink first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="mb-2 mt-4 text-sm font-medium text-ink-muted">{children}</h4>,
  p: ({ children }) => <p className="mb-3 leading-relaxed text-ink-muted last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-4 list-disc space-y-1.5 pl-5 marker:text-ink-subtle">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 list-decimal space-y-1.5 pl-5 marker:text-ink-subtle">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed text-ink-muted">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  em: ({ children }) => <em className="text-ink-muted">{children}</em>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline-offset-2 hover:underline">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-4 border-l-2 border-line-strong pl-4 text-ink-muted">{children}</blockquote>
  ),
  hr: () => <hr className="my-6 border-line" />,
  code: ({ children, className }) => {
    // Fenced blocks get a language-* class; inline code does not.
    if (className) return <code className={cn("font-mono text-[13px] text-ink", className)}>{children}</code>;
    return <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.85em] text-ink">{children}</code>;
  },
  pre: ({ children }) => (
    <pre className="mb-4 overflow-x-auto rounded-lg border border-line bg-canvas p-4 font-mono text-[13px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="mb-4 overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-raised/60 text-xs text-ink-muted">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 font-medium">{children}</th>,
  td: ({ children }) => <td className="border-t border-line px-3 py-2 align-top text-ink-muted">{children}</td>,
  del: ({ children }) => <del className="text-ink-subtle">{children}</del>,
};

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("text-sm", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>{children}</ReactMarkdown>
    </div>
  );
}
