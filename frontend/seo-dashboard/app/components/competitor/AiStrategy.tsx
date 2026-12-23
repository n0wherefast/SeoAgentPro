"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

interface Props {
  content: string;
}

export function AiStrategy({ content }: Props) {
  const [isOpen, setIsOpen] = useState(true);

  const downloadReport = () => {
    // Scarica come file di testo leggibile
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "strategia-seo.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(content);
  };

  return (
    <section className="rounded-2xl border border-purple-500/40 bg-linear-to-br from-slate-900 via-slate-900 to-purple-950/20 overflow-hidden shadow-xl">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-all duration-300"
      >
        <div className="flex items-center gap-4">
          <span className="text-3xl">🚀</span>
          <div className="text-left">
            <h3 className="text-xl font-bold text-purple-400">Strategia AI Personalizzata</h3>
            <p className="text-sm text-slate-500">Piano d&apos;azione per superare il competitor</p>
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
        <div className="p-6 pt-2 border-t border-slate-700/30 space-y-6">
          {/* Info Banner */}
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 flex items-start gap-4">
            <span className="text-2xl">🤖</span>
            <div>
              <p className="text-sm text-purple-200 leading-relaxed">
                Questa strategia è stata generata dall&apos;AI analizzando il tuo sito e quello del competitor. 
                <strong className="text-purple-300"> Segui il piano d&apos;azione passo dopo passo</strong> per migliorare il tuo posizionamento.
              </p>
            </div>
          </div>

          {/* Markdown Content */}
          <article className="prose prose-invert prose-lg max-w-none max-h-[700px] overflow-y-auto pr-2 
            scrollbar-thin scrollbar-track-slate-800 scrollbar-thumb-purple-500/50">
            <ReactMarkdown
              components={{
                h2: ({ children }) => (
                  <h2 className="text-2xl font-bold text-purple-400 mb-4 mt-8 pb-2 border-b border-purple-500/30 flex items-center gap-2">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-xl font-semibold text-purple-300 mb-3 mt-6">
                    {children}
                  </h3>
                ),
                p: ({ children }) => {
                  // Colora le priorità
                  const text = String(children);
                  if (text.includes("Alta") || text.includes("ALTA")) {
                    return (
                      <p className="text-base text-slate-300 mb-4 leading-8">
                        {String(children).split(/(Alta|ALTA)/).map((part, i) => 
                          part === "Alta" || part === "ALTA" 
                            ? <span key={i} className="bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-semibold">{part}</span>
                            : part
                        )}
                      </p>
                    );
                  }
                  if (text.includes("Media") || text.includes("MEDIA")) {
                    return (
                      <p className="text-base text-slate-300 mb-4 leading-8">
                        {String(children).split(/(Media|MEDIA)/).map((part, i) => 
                          part === "Media" || part === "MEDIA" 
                            ? <span key={i} className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-semibold">{part}</span>
                            : part
                        )}
                      </p>
                    );
                  }
                  if (text.includes("Bassa") || text.includes("BASSA")) {
                    return (
                      <p className="text-base text-slate-300 mb-4 leading-8">
                        {String(children).split(/(Bassa|BASSA)/).map((part, i) => 
                          part === "Bassa" || part === "BASSA" 
                            ? <span key={i} className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-semibold">{part}</span>
                            : part
                        )}
                      </p>
                    );
                  }
                  return (
                    <p className="text-base text-slate-300 mb-4 leading-8">
                      {children}
                    </p>
                  );
                },
                ul: ({ children }) => (
                  <ul className="mb-5 space-y-3 pl-1">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-5 space-y-3 pl-1 list-decimal list-inside marker:text-purple-400 marker:font-bold">
                    {children}
                  </ol>
                ),
                li: ({ children }) => {
                  // Colora le priorità anche nei list item
                  const text = String(children);
                  
                  // Check for priority keywords
                  const hasAlta = text.includes("Alta") || text.includes("ALTA");
                  const hasMedia = text.includes("Media") || text.includes("MEDIA");
                  const hasBassa = text.includes("Bassa") || text.includes("BASSA");
                  
                  if (hasAlta || hasMedia || hasBassa) {
                    return (
                      <li className="text-base text-slate-300 leading-8 pl-2 py-1">
                        {text.split(/(Alta|ALTA|Media|MEDIA|Bassa|BASSA)/).map((part, i) => {
                          if (part === "Alta" || part === "ALTA") {
                            return <span key={i} className="bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-semibold">{part}</span>;
                          }
                          if (part === "Media" || part === "MEDIA") {
                            return <span key={i} className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-semibold">{part}</span>;
                          }
                          if (part === "Bassa" || part === "BASSA") {
                            return <span key={i} className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-semibold">{part}</span>;
                          }
                          return part;
                        })}
                      </li>
                    );
                  }
                  
                  return (
                    <li className="text-base text-slate-300 leading-8 pl-2 py-1">
                      {children}
                    </li>
                  );
                },
                strong: ({ children }) => (
                  <strong className="text-purple-300 font-bold">
                    {children}
                  </strong>
                ),
                em: ({ children }) => (
                  <em className="text-slate-400 italic">
                    {children}
                  </em>
                ),
                code: ({ children }) => (
                  <code className="bg-slate-800/80 text-emerald-400 px-2 py-1 rounded text-sm font-mono">
                    {children}
                  </code>
                ),
                hr: () => (
                  <hr className="border-slate-700/50 my-6" />
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-purple-500 pl-4 py-2 my-4 bg-purple-500/5 rounded-r-lg text-base">
                    {children}
                  </blockquote>
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          </article>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-5 border-t border-slate-700/50">
            <button
              onClick={downloadReport}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition-all duration-300 hover:scale-105"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Scarica Strategia
            </button>
            <button
              onClick={copyToClipboard}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold text-sm transition-all duration-300"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copia negli Appunti
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
