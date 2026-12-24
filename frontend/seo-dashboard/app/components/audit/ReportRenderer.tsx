import { Markdown } from "../ui/Markdown";

/**
 * The AI audit report. The model writes GitHub-flavoured Markdown (tables included),
 * so it is rendered as such: no guessing of sections or rewriting of its content.
 */
export function ReportRenderer({ report, url }: { report: string; url: string }) {
  const today = new Date().toLocaleDateString("it-IT", { year: "numeric", month: "long", day: "numeric" });
  // The model repeats the URL/title as the first H1: the card header already shows it
  const body = report.replace(/^\s*#\s+[^\n]*\n/, "");

  return (
    <article className="rounded-xl border border-line bg-surface">
      <header className="border-b border-line px-6 py-5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-accent">Report audit SEO</p>
        <h2 className="mt-1 truncate text-lg font-semibold text-ink">{url}</h2>
        <p className="mt-0.5 text-xs text-ink-subtle">{today}</p>
      </header>
      <div className="px-6 py-5">
        <Markdown>{body}</Markdown>
      </div>
    </article>
  );
}

export default ReportRenderer;
