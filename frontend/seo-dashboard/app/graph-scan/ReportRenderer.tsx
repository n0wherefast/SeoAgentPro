import React from 'react'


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
        const stackName = stackLine ? stackLine.replace(/.*?:\s*/i, "").trim() : "Code Snippet";
    
        const sections = cleanedReport.split(/^(?=#{1,3}\s)/m).filter((s) => s.trim());
        const normalizedIssues = Array.isArray(issues) ? issues : [];
        const normalizedFixes = Array.isArray(fixes) ? fixes : [];
    
        const getIconForTitle = (title: string) => {
          const lower = title.toLowerCase();
          if (lower.includes("summary") || lower.includes("executive")) return "📝";
          if (lower.includes("tecnica") || lower.includes("sicurezza") || lower.includes("technical") || lower.includes("security")) return "🔐";
          if (lower.includes("metriche") || lower.includes("stato attuale") || lower.includes("pagina") || lower.includes("page") || lower.includes("metrics")) return "📊";
          if (lower.includes("problemi") || lower.includes("issues") || lower.includes("rilevat")) return "⚠️";
          if (lower.includes("action plan") || lower.includes("piano") || lower.includes("roadmap")) return "🗺️";
          if (lower.includes("competitor")) return "⚔️";
          if (lower.includes("contenuto") || lower.includes("content")) return "📄";
          if (lower.includes("ottimizzazione") || lower.includes("optimization")) return "🚀";
          return "🔹";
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
                <div key="exec-table" className="overflow-x-auto mt-2 mb-4">
                  <table className="w-full text-sm border border-slate-700">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600 w-1/3">Metrica</th>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Valore</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kvPairs.map((kv, idx) => (
                        <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                          <td className="p-3 text-slate-100 font-medium">{kv.label}</td>
                          <td className="p-3 text-slate-300">{kv.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            if (descLines.length) {
              elements.push(
                <p key="exec-desc" className="text-slate-300 leading-relaxed mt-4">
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
                <div key="tech-table" className="overflow-x-auto mt-2 mb-4">
                  <table className="w-full text-sm border border-slate-700">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600 w-1/3">Controllo</th>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Stato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                          <td className="p-3 text-slate-100 font-medium">{item.check}</td>
                          <td className="p-3 text-slate-300">
                            {item.status.includes("✅") || item.status.toLowerCase().includes("sì") || item.status.toLowerCase().includes("yes") ? (
                              <span className="text-green-400">{item.status}</span>
                            ) : item.status.includes("❌") || item.status.toLowerCase().includes("no") ? (
                              <span className="text-red-400">{item.status}</span>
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
                <div key="problems-table" className="overflow-x-auto mt-2 mb-4">
                  <table className="w-full text-sm border border-slate-700">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="p-3 text-center font-semibold text-slate-300 border-b border-slate-600 w-16">Priorità</th>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Problema Rilevato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {problems.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                          <td className="p-3 text-center">
                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                              idx === 0 ? "bg-red-500/20 text-red-400" :
                              idx === 1 ? "bg-orange-500/20 text-orange-400" :
                              idx === 2 ? "bg-yellow-500/20 text-yellow-400" :
                              "bg-slate-600/30 text-slate-400"
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="p-3 text-slate-300 leading-relaxed">{item.problema}</td>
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
                roadmapItems.push({ problema, azione: azione || "Vedi AI Fixes per dettagli" });
              }
            });
    
            if (roadmapItems.length) {
              elements.push(
                <div key="roadmap-table" className="overflow-x-auto mt-2 mb-6">
                  <table className="w-full text-sm border border-slate-700">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="p-3 text-center font-semibold text-slate-300 border-b border-slate-600 w-16">Priorità</th>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600 w-1/3">Problema</th>
                        <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Azione Consigliata</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roadmapItems.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                          <td className="p-3 text-center">
                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                              idx === 0 ? "bg-red-500/20 text-red-400" :
                              idx === 1 ? "bg-orange-500/20 text-orange-400" :
                              idx === 2 ? "bg-yellow-500/20 text-yellow-400" :
                              "bg-slate-600/30 text-slate-400"
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="p-3 text-slate-100 font-medium">{item.problema}</td>
                          <td className="p-3 text-slate-300 leading-relaxed">{item.azione}</td>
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
                  <p key={`code-note-${i}`} className="text-slate-300 leading-relaxed mb-3 italic">
                    Codice disponibile nella sezione AI Fixes.
                  </p>
                );
              } else {
                elements.push(
                  <div key={`code-${i}`} className="bg-slate-950 border border-slate-700 rounded-xl overflow-hidden my-4">
                    <div className="bg-slate-900/60 px-4 py-2 border-b border-slate-700 flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-slate-400">Code Snippet {stack ? `(${stack})` : ""}</span>
                    </div>
                    <pre className="p-4 overflow-x-auto text-xs text-green-300 font-mono whitespace-pre">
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
                <div key={`table-${i}`} className="overflow-x-auto mt-4 mb-6">
                  <table className="w-full text-sm border border-slate-700">
                    <thead className="bg-slate-900/50">
                      <tr>
                        {headers.map((header, hIdx) => (
                          <th key={hIdx} className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bodyRows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-3 text-slate-400">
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
                <ul key={`list-${i}`} className="list-disc list-outside ml-5 text-slate-300 leading-relaxed space-y-2 mb-4">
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
                  <div key={`comptable-${i}`} className="overflow-x-auto mt-4 mb-6">
                    <table className="w-full text-sm border border-slate-700">
                      <thead className="bg-slate-900/50">
                        <tr>
                          <th className="p-3 text-center font-semibold text-slate-300 border-b border-slate-600 w-12">#</th>
                          <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Competitor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => (
                          <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                            <td className="p-3 text-center text-slate-400">{idx + 1}</td>
                            <td className="p-3 text-slate-300 leading-relaxed">{item}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              } else {
                elements.push(
                  <ol key={`olist-${i}`} className="list-decimal list-outside ml-5 text-slate-300 leading-relaxed space-y-2 mb-4">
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
              <p key={`p-${i}`} className="text-slate-300 leading-relaxed mb-4">
                {line}
              </p>
            );
          }
    
          return elements;
        };
    

        const renderProblemsFromIssues = (items: any[]): React.ReactNode[] => [
          <div key="problems-issues-table" className="overflow-x-auto mt-2 mb-4">
            <table className="w-full text-sm border border-slate-700">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="p-3 text-center font-semibold text-slate-300 border-b border-slate-600 w-16">Priorità</th>
                  <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Problema</th>
                  <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600 w-36">Categoria</th>
                </tr>
              </thead>
              <tbody>
                {items.map((issue, idx) => (
                  <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                    <td className="p-3 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        idx === 0 ? "bg-red-500/20 text-red-400" :
                        idx === 1 ? "bg-orange-500/20 text-orange-400" :
                        idx === 2 ? "bg-yellow-500/20 text-yellow-400" :
                        "bg-slate-600/30 text-slate-400"
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300 leading-relaxed">{issue?.description || issue?.problem || issue?.message || "Problema rilevato"}</td>
                    <td className="p-3 text-slate-400">{issue?.category || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ];

        const renderRoadmapFromFixes = (items: any[]): React.ReactNode[] => [
          <div key="roadmap-fixes-table" className="overflow-x-auto mt-2 mb-6">
            <table className="w-full text-sm border border-slate-700">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="p-3 text-center font-semibold text-slate-300 border-b border-slate-600 w-16">Priorità</th>
                  <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600 w-1/3">Problema</th>
                  <th className="p-3 text-left font-semibold text-slate-300 border-b border-slate-600">Azione Consigliata</th>
                </tr>
              </thead>
              <tbody>
                {items.map((fix, idx) => (
                  <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-800/30">
                    <td className="p-3 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        idx === 0 ? "bg-red-500/20 text-red-400" :
                        idx === 1 ? "bg-orange-500/20 text-orange-400" :
                        idx === 2 ? "bg-yellow-500/20 text-yellow-400" :
                        "bg-slate-600/30 text-slate-400"
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="p-3 text-slate-100 font-medium">{fix?.issue_id || fix?.issue || "Problema"}</td>
                    <td className="p-3 text-slate-300 leading-relaxed">{fix?.explanation || fix?.summary || "Vedi AI Fixes per dettagli"}</td>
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
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 mb-1">SEO Audit Report</h1>
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-300 break-all mb-4 block">
              {url}
            </a>
            <p className="text-sm text-slate-400 mb-6 pb-6 border-b border-slate-700">Data: {new Date().toLocaleDateString()}</p>
            {!hasReport && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6 text-sm text-amber-200">
                Il report testuale non è disponibile. Mostro i dati strutturati di problemi e roadmap.
              </div>
            )}
    
            {renderedSections.map(({ idx, title, displayTitle, isRoadmap, contentElements }) => {
              return (
                <div key={idx} className="mb-8">
                  <h2 className="text-xl font-bold text-cyan-400 mb-3 flex items-center gap-3">
                    <span className="text-2xl">{getIconForTitle(title)}</span>
                    {displayTitle}
                  </h2>
                  {isRoadmap && (
                    <p className="text-sm text-amber-200 mb-3">Roadmap sintetica di priorità (il codice è disponibile nella sezione AI Fixes).</p>
                  )}
                  <div className="prose prose-invert prose-sm max-w-none">
                    {contentElements}
                  </div>
                  {idx < sections.length - 1 && <hr className="border-slate-700 my-8" />}
                </div>
              );
            })}

            {!renderedProblems && normalizedIssues.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-cyan-400 mb-3 flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  Problemi Rilevati
                </h2>
                {renderProblemsFromIssues(normalizedIssues)}
              </div>
            )}

            {!renderedRoadmap && normalizedFixes.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-cyan-400 mb-3 flex items-center gap-3">
                  <span className="text-2xl">🗺️</span>
                  Roadmap
                </h2>
                <p className="text-sm text-amber-200 mb-3">Roadmap sintetica di priorità (il codice è disponibile nella sezione AI Fixes).</p>
                {renderRoadmapFromFixes(normalizedFixes)}
              </div>
            )}
          </div>
        );
      };
export default ReportRenderer
