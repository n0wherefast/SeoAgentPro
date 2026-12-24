import React from "react";
import type { IconType } from "react-icons";
import {
  FiAlertTriangle, FiBarChart2, FiFileText, FiHash, FiMap, FiShield, FiTrendingUp, FiUsers,
} from "react-icons/fi";
import { Alert, cn, toneSoft } from "../components/ui";
import { CATEGORY_LABELS } from "./IssuesTab";

/** Rank badge: the first three priorities get danger / warning / info. */
function PriorityNum({ idx }: { idx: number }) {
  const tone = idx === 0 ? "danger" : idx === 1 ? "warning" : idx === 2 ? "info" : "neutral";
  return (
    <span className={cn("inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 text-xs font-medium tabular-nums", toneSoft[tone])}>
      {idx + 1}
    </span>
  );
}


export function ReportRenderer ({ report, url, issues, fixes }: { report: string; url: string; issues?: any[]; fixes?: any[] }) {
        const hasReport = typeof report === "string" && report.trim().length > 0;
        const safeReport = hasReport ? report : "";
        
        // Normalize the raw report: drop lone emoji lines and duplicate headings
        const rawLines = safeReport.split("\n");
    
        const cleanedReport = rawLines
          .filter((line) => line.trim() && line.trim() !== "🔹")
          .map((line) => line.replace(/^#\s*🚀\s*/i, "## ")) // soften loud headings
          .map((line) => line.replace(/^SEO Audit Report:?/i, ""))
          .join("\n")
          .trim();
    
        // Try to infer stack from the raw report header lines
        const stackLine = rawLines.find((l) => /stack utilizzato|tech stack|stack:/i.test(l));
        const stackName = stackLine ? stackLine.replace(/.*?:\s*/i, "").trim() : "";
    
        const sections = cleanedReport.split(/^(?=#{1,3}\s)/m).filter((s) => s.trim());
        const normalizedIssues = Array.isArray(issues) ? issues : [];
        const normalizedFixes = Array.isArray(fixes) ? fixes : [];
    
        const getIconForTitle = (title: string): IconType => {
          const lower = title.toLowerCase();
          if (lower.includes("summary") || lower.includes("executive")) return FiFileText;
          if (lower.includes("tecnica") || lower.includes("sicurezza") || lower.includes("technical") || lower.includes("security")) return FiShield;
          if (lower.includes("metriche") || lower.includes("stato attuale") || lower.includes("pagina") || lower.includes("page") || lower.includes("metrics")) return FiBarChart2;
          if (lower.includes("problemi") || lower.includes("issues") || lower.includes("rilevat")) return FiAlertTriangle;
          if (lower.includes("action plan") || lower.includes("piano") || lower.includes("roadmap")) return FiMap;
          if (lower.includes("competitor")) return FiUsers;
          if (lower.includes("contenuto") || lower.includes("content")) return FiFileText;
          if (lower.includes("ottimizzazione") || lower.includes("optimization")) return FiTrendingUp;
          return FiHash;
        };
    
        // Check section type for special rendering
        const getSectionType = (title: string): "executive" | "technical" | "metrics" | "problems" | "competitor" | "roadmap" | "default" => {
          const lower = title.toLowerCase();
          if (lower.includes("executive") || lower.includes("summary")) return "executive";
          if (lower.includes("tecnica") || lower.includes("sicurezza") || lower.includes("technical") || lower.includes("security")) return "technical";
          if (lower.includes("metriche") || lower.includes("metrics") || lower.includes("pagina")) return "metrics";
          if (lower.includes("problemi") || lower.includes("issues") || lower.includes("rilevat")) return "problems";
          if (lower.includes("competitor")) return "competitor";
          if (lower.includes("action plan") || lower.includes("piano") || lower.includes("roadmap")) return "roadmap";
          return "default";
        };
    
        const renderContent = (content: string, title?: string, stack?: string, suppressCode?: boolean, sectionType?: string) => {
          const lines = content.split("\n");
          const elements: React.ReactNode[] = [];
    
          // EXECUTIVE SUMMARY - render as key-value table
          if (sectionType === "executive") {
            const kvPairs: { label: string; value: string }[] = [];
            const descLines: string[] = [];
            
            lines.forEach((raw) => {
              const l = raw.trim();
              if (!l) return;
              // Match patterns like **Label:** Value or - **Label:** Value
              const kvMatch = l.match(/^[-*]?\s*\*\*([^*:]+):?\*\*:?\s*(.+)$/i);
              if (kvMatch) {
                kvPairs.push({ label: kvMatch[1].trim(), value: kvMatch[2].trim() });
              } else if (!l.startsWith("-") && !l.startsWith("*") && l.length > 20) {
                descLines.push(l);
              }
            });
    
            if (kvPairs.length) {
              elements.push(
                <div key="exec-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-4">
                  <table className="w-full text-sm">
                    <thead className="bg-raised/60 text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium w-1/3">Metrica</th>
                        <th className="px-3 py-2 text-left font-medium">Valore</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kvPairs.map((kv, idx) => (
                        <tr key={idx} className="border-t border-line">
                          <td className="p-3 font-medium text-ink">{kv.label}</td>
                          <td className="p-3 text-ink-muted">{kv.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            if (descLines.length) {
              elements.push(
                <p key="exec-desc" className="mt-4 text-sm leading-relaxed text-ink-muted">
                  {descLines.join(" ")}
                </p>
              );
            }
            return elements;
          }
    
          // TECHNICAL/SECURITY - render as status table
          if (sectionType === "technical") {
            const items: { check: string; status: string }[] = [];
            
            lines.forEach((raw) => {
              const l = raw.trim();
              if (!l) return;
              // Match patterns like - HTTPS: Sì or **Check:** Status
              const match = l.match(/^[-*]?\s*\*?\*?([^:*]+)\*?\*?:?\s*(.+)$/i);
              if (match && match[1].trim().length < 50) {
                items.push({ check: match[1].trim().replace(/\*\*/g, ""), status: match[2].trim() });
              }
            });
    
            if (items.length) {
              elements.push(
                <div key="tech-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-4">
                  <table className="w-full text-sm">
                    <thead className="bg-raised/60 text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium w-1/3">Controllo</th>
                        <th className="px-3 py-2 text-left font-medium">Stato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={idx} className="border-t border-line">
                          <td className="p-3 font-medium text-ink">{item.check}</td>
                          <td className="p-3 text-ink-muted">
                            {item.status.includes("✅") || item.status.toLowerCase().includes("sì") || item.status.toLowerCase().includes("yes") ? (
                              <span className="text-emerald-400">{item.status}</span>
                            ) : item.status.includes("❌") || item.status.toLowerCase().includes("no") ? (
                              <span className="text-rose-400">{item.status}</span>
                            ) : (
                              item.status
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            return elements;
          }
    
          // PROBLEMS - render as priority table
          if (sectionType === "problems") {
            const problems: { problema: string; impatto: string }[] = [];
            
            lines.forEach((raw) => {
              const l = raw.trim();
              if (!l) return;
              // Match numbered or bulleted problem items
              const match = l.match(/^[\d*-]+\.?\s*(.+)$/i);
              if (match) {
                const text = match[1].trim();
                problems.push({ problema: text.replace(/\*\*/g, ""), impatto: "Alto" });
              }
            });
    
            if (problems.length) {
              elements.push(
                <div key="problems-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-4">
                  <table className="w-full text-sm">
                    <thead className="bg-raised/60 text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 text-center font-medium w-16">Priorità</th>
                        <th className="px-3 py-2 text-left font-medium">Problema rilevato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {problems.map((item, idx) => (
                        <tr key={idx} className="border-t border-line">
                          <td className="px-3 py-2.5 text-center">
                            <PriorityNum idx={idx} />
                          </td>
                          <td className="p-3 leading-relaxed text-ink-muted">{item.problema}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            return elements;
          }
    
          // ROADMAP
          if (sectionType === "roadmap") {
            // Parse roadmap items: extract problem and fix description, skip code
            const roadmapItems: { problema: string; azione: string }[] = [];
            
            // Join all lines and split by numbered items
            const fullText = content.replace(/```[\s\S]*?```/g, ""); // Remove code blocks
            const itemMatches = fullText.split(/(?=\d+\.\s+\*\*)/);
            
            itemMatches.forEach((item) => {
              const trimmed = item.trim();
              if (!trimmed || !/^\d+\.\s+\*\*/.test(trimmed)) return;
              
              // Extract problem name (bold text after number)
              const problemMatch = trimmed.match(/^\d+\.\s+\*\*([^*]+)\*\*/);
              const problema = problemMatch ? problemMatch[1].trim() : "Issue";
              
              // Extract fix description (text after **Fix:** or - **Fix:**)
              const fixMatch = trimmed.match(/\*\*Fix:?\*\*\s*([^*-]+?)(?:\s*-\s*\*\*Codice|$)/i);
              const azione = fixMatch ? fixMatch[1].trim() : trimmed.replace(/^\d+\.\s+\*\*[^*]+\*\*:?\s*/, "").split("-")[0].trim();
              
              if (problema) {
                roadmapItems.push({ problema, azione: azione || "Vedi la scheda Fix AI" });
              }
            });
    
            if (roadmapItems.length) {
              elements.push(
                <div key="roadmap-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-6">
                  <table className="w-full text-sm">
                    <thead className="bg-raised/60 text-xs text-ink-muted">
                      <tr>
                        <th className="px-3 py-2 text-center font-medium w-16">Priorità</th>
                        <th className="px-3 py-2 text-left font-medium w-1/3">Problema</th>
                        <th className="px-3 py-2 text-left font-medium">Azione consigliata</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roadmapItems.map((item, idx) => (
                        <tr key={idx} className="border-t border-line">
                          <td className="px-3 py-2.5 text-center">
                            <PriorityNum idx={idx} />
                          </td>
                          <td className="p-3 font-medium text-ink">{item.problema}</td>
                          <td className="p-3 leading-relaxed text-ink-muted">{item.azione}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
    
            return elements;
          }
    
          for (let i = 0; i < lines.length; i++) {
            const rawLine = lines[i];
            const line = rawLine.trim();
            if (!line) continue;
    
            // Code block
            if (line.startsWith("```") || line.toLowerCase().startsWith("```")) {
              const codeLines: string[] = [];
              i++;
              while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i++;
              }
              if (suppressCode) {
                elements.push(
                  <p key={`code-note-${i}`} className="mb-3 text-sm italic text-ink-subtle">
                    Codice disponibile nella scheda Fix AI.
                  </p>
                );
              } else {
                elements.push(
                  <div key={`code-${i}`} className="my-4 overflow-hidden rounded-lg border border-line bg-canvas">
                    <div className="flex items-center justify-between border-b border-line px-4 py-2">
                      <span className="text-[11px] uppercase tracking-wider text-ink-subtle">Codice {stack ? `(${stack})` : ""}</span>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre p-4 font-mono text-xs leading-relaxed text-ink">
                      {codeLines.join("\n")}
                    </pre>
                  </div>
                );
              }
              continue;
            }
    
            // Table
            if (line.startsWith("|")) {
              const tableLines: string[] = [rawLine];
              let j = i + 1;
              while (j < lines.length && lines[j].trim().startsWith("|")) {
                tableLines.push(lines[j]);
                j++;
              }
              i = j - 1;
    
              const headers = tableLines[0].split("|").slice(1, -1).map((h) => h.trim());
              const bodyRows = tableLines.slice(2).map((rowLine) => rowLine.split("|").slice(1, -1).map((c) => c.trim()));
    
              elements.push(
                <div key={`table-${i}`} className="overflow-x-auto rounded-lg border border-line mt-4 mb-6">
                  <table className="w-full text-sm">
                    <thead className="bg-raised/60 text-xs text-ink-muted">
                      <tr>
                        {headers.map((header, hIdx) => (
                          <th key={hIdx} className="px-3 py-2 text-left font-medium">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bodyRows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-t border-line">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-3 text-ink-muted">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
              continue;
            }
    
            // Bulleted list
            if (/^[-*]\s+/.test(line)) {
              const items: string[] = [];
              let j = i;
              while (j < lines.length && /^[-*]\s+/.test(lines[j].trim())) {
                items.push(lines[j].trim().replace(/^[-*]\s+/, ""));
                j++;
              }
              i = j - 1;
              elements.push(
                <ul key={`list-${i}`} className="mb-4 ml-5 list-outside list-disc space-y-1.5 text-sm leading-relaxed text-ink-muted marker:text-ink-subtle">
                  {items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              );
              continue;
            }
    
            // Numbered list (Action Plan often uses numbers)
            if (/^\d+\.\s+/.test(line)) {
              const items: string[] = [];
              let j = i;
              while (j < lines.length && /^\d+\.\s+/.test(lines[j].trim())) {
                items.push(lines[j].trim().replace(/^\d+\.\s+/, ""));
                j++;
              }
              i = j - 1;
              const isCompetitor = title ? /competitor/i.test(title) : false;
              if (isCompetitor) {
                elements.push(
                  <div key={`comptable-${i}`} className="overflow-x-auto rounded-lg border border-line mt-4 mb-6">
                    <table className="w-full text-sm">
                      <thead className="bg-raised/60 text-xs text-ink-muted">
                        <tr>
                          <th className="px-3 py-2 text-center font-medium w-12">#</th>
                          <th className="px-3 py-2 text-left font-medium">Competitor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => (
                          <tr key={idx} className="border-t border-line">
                            <td className="p-3 text-center tabular-nums text-ink-subtle">{idx + 1}</td>
                            <td className="p-3 leading-relaxed text-ink-muted">{item}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              } else {
                elements.push(
                  <ol key={`olist-${i}`} className="mb-4 ml-5 list-outside list-decimal space-y-1.5 text-sm leading-relaxed text-ink-muted marker:text-ink-subtle">
                    {items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ol>
                );
              }
              continue;
            }
    
            // Paragraphs
            elements.push(
              <p key={`p-${i}`} className="mb-4 text-sm leading-relaxed text-ink-muted">
                {line}
              </p>
            );
          }
    
          return elements;
        };
    

        const renderProblemsFromIssues = (items: any[]): React.ReactNode[] => [
          <div key="problems-issues-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-4">
            <table className="w-full text-sm">
              <thead className="bg-raised/60 text-xs text-ink-muted">
                <tr>
                  <th className="px-3 py-2 text-center font-medium w-16">Priorità</th>
                  <th className="px-3 py-2 text-left font-medium">Problema</th>
                  <th className="px-3 py-2 text-left font-medium w-36">Categoria</th>
                </tr>
              </thead>
              <tbody>
                {items.map((issue, idx) => (
                  <tr key={idx} className="border-t border-line">
                    <td className="px-3 py-2.5 text-center">
                      <PriorityNum idx={idx} />
                    </td>
                    <td className="p-3 leading-relaxed text-ink-muted">{issue?.description || issue?.problem || issue?.message || "Problema rilevato"}</td>
                    <td className="p-3 text-ink-muted">{CATEGORY_LABELS[issue?.category] ?? issue?.category ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ];

        const renderRoadmapFromFixes = (items: any[]): React.ReactNode[] => [
          <div key="roadmap-fixes-table" className="overflow-x-auto rounded-lg border border-line mt-2 mb-6">
            <table className="w-full text-sm">
              <thead className="bg-raised/60 text-xs text-ink-muted">
                <tr>
                  <th className="px-3 py-2 text-center font-medium w-16">Priorità</th>
                  <th className="px-3 py-2 text-left font-medium w-1/3">Problema</th>
                  <th className="px-3 py-2 text-left font-medium">Azione consigliata</th>
                </tr>
              </thead>
              <tbody>
                {items.map((fix, idx) => (
                  <tr key={idx} className="border-t border-line">
                    <td className="px-3 py-2.5 text-center">
                      <PriorityNum idx={idx} />
                    </td>
                    <td className="p-3 font-medium text-ink">{fix?.issue_id || fix?.issue || "Problema"}</td>
                    <td className="p-3 leading-relaxed text-ink-muted">{fix?.explanation || fix?.summary || "Vedi la scheda Fix AI"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ];

        // Build every section before rendering, so the fallbacks below know what was shown
        const renderedSections = sections.map((section, idx) => {
          const [titleLine, ...contentLines] = section.split("\n");
          const title = titleLine.replace(/###? /g, "").trim();
          const content = contentLines.join("\n").trim();
          const sectionType = getSectionType(title);
          const isRoadmap = sectionType === "roadmap";
          const displayTitle = isRoadmap ? title.replace(/action plan/i, "Roadmap").replace(/piano/i, "Roadmap") : title;
          const useIssuesFallback = sectionType === "problems" && normalizedIssues.length > 0;
          const useFixesFallback = sectionType === "roadmap" && normalizedFixes.length > 0;
          const contentElements = useIssuesFallback
            ? renderProblemsFromIssues(normalizedIssues)
            : useFixesFallback
            ? renderRoadmapFromFixes(normalizedFixes)
            : renderContent(content, title, stackName, isRoadmap, sectionType);
          const shown = useIssuesFallback || useFixesFallback || contentElements.length > 0;
          return { idx, title, displayTitle, isRoadmap, sectionType, contentElements, shown };
        });
        const renderedProblems = renderedSections.some((s) => s.sectionType === "problems" && s.shown);
        const renderedRoadmap = renderedSections.some((s) => s.sectionType === "roadmap" && s.shown);

        return (
          <article className="rounded-xl border border-line bg-surface p-6 sm:p-8">
            <header className="mb-6 border-b border-line pb-5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-accent">Report audit SEO</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-lg font-semibold text-ink hover:text-accent">
                {url}
              </a>
              <p className="mt-1 text-xs text-ink-subtle">{new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</p>
            </header>
            {!hasReport && (
              <Alert tone="warning" className="mb-6">
                Il report testuale non è disponibile: mostro i dati strutturati di problemi e roadmap.
              </Alert>
            )}
    
            {renderedSections.map(({ idx, title, displayTitle, isRoadmap, contentElements }) => {
              const Icon = getIconForTitle(title);
              return (
                <section key={idx} className="mb-8 last:mb-0">
                  <h2 className="mb-3 flex items-center gap-2.5 text-base font-semibold text-ink">
                    <Icon className="h-4 w-4 text-ink-subtle" />
                    {displayTitle}
                  </h2>
                  {isRoadmap && <p className="mb-3 text-xs text-ink-muted">Roadmap sintetica per priorità: il codice è nella scheda Fix AI.</p>}
                  <div>{contentElements}</div>
                  {idx < sections.length - 1 && <hr className="my-8 border-line" />}
                </section>
              );
            })}

            {!renderedProblems && normalizedIssues.length > 0 && (
              <div className="mb-8">
                <h2 className="mb-3 flex items-center gap-2.5 text-base font-semibold text-ink">
                  <FiAlertTriangle className="h-4 w-4 text-ink-subtle" />
                  Problemi rilevati
                </h2>
                {renderProblemsFromIssues(normalizedIssues)}
              </div>
            )}

            {!renderedRoadmap && normalizedFixes.length > 0 && (
              <div className="mb-8">
                <h2 className="mb-3 flex items-center gap-2.5 text-base font-semibold text-ink">
                  <FiMap className="h-4 w-4 text-ink-subtle" />
                  Roadmap
                </h2>
                <p className="mb-3 text-xs text-ink-muted">Roadmap sintetica per priorità: il codice è nella scheda Fix AI.</p>
                {renderRoadmapFromFixes(normalizedFixes)}
              </div>
            )}
          </article>
        );
      };
export default ReportRenderer
