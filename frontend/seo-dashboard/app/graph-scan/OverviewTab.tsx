import React from "react";

export function OverviewTab({ data }: { data: any }) {
  if (!data) {
    return (
      <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
        <p className="text-yellow-300">⚠️ OverviewTab: data è null/undefined</p>
      </div>
    );
  }
  
  return (
    <>
      <div className="space-y-6">
                {/* SEO SCORE */}
                <div className="bg-gradient-to-br from-slate-800/80 via-slate-800/50 to-slate-900/80 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-2xl">
                  <h2 className="text-2xl font-bold mb-6 text-cyan-400">🎯 SEO Score</h2>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="text-6xl sm:text-7xl font-bold bg-gradient-to-br from-cyan-400 to-blue-600 bg-clip-text text-transparent">
                      {data?.seo_score ?? "-"}
                    </div>
                    <div className="flex-1 w-full">
                      <div className="w-full bg-slate-900/50 rounded-full h-3 overflow-hidden border border-slate-700">
                        <div
                          className="bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 h-full transition-all duration-500"
                          style={{ width: `${data?.seo_score ?? 0}%` }}
                        />
                      </div>
                      <p className="text-sm text-slate-300 mt-3 font-medium">
                        {(data?.seo_score ?? 0) >= 80
                          ? "✅ Excellent SEO Health"
                          : (data?.seo_score ?? 0) >= 60
                          ? "🟡 Good, but can improve"
                          : (data?.seo_score ?? 0) >= 40
                          ? "⚠️ Needs attention"
                          : "🔴 Critical issues"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* PAGE STATS */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-xl">
                  <h2 className="text-2xl font-bold mb-6 text-cyan-400">📊 Page Statistics</h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {[
                      { label: "Words", value: data?.seo_data?.word_count ?? "-", icon: "📝", color: "from-blue-500 to-cyan-500" },
                      { label: "Title Length", value: `${data?.seo_data?.title?.length ?? "-"} chars`, icon: "📌", color: "from-green-500 to-emerald-500" },
                      { label: "H1 Tags", value: data?.seo_data?.headings?.h1?.length ?? 0, icon: "🏷️", color: "from-purple-500 to-pink-500" },
                      { label: "Images", value: data?.seo_data?.images_count ?? 0, icon: "🖼️", color: "from-orange-500 to-red-500" },
                      { label: "Internal Links", value: data?.seo_data?.internal_links ?? 0, icon: "🔗", color: "from-cyan-500 to-blue-500" },
                      { label: "External Links", value: data?.seo_data?.external_links ?? 0, icon: "🌐", color: "from-indigo-500 to-purple-500" },
                      { label: "H2 Tags", value: data?.seo_data?.headings?.h2?.length ?? 0, icon: "📋", color: "from-pink-500 to-rose-500" },
                      { label: "H3 Tags", value: data?.seo_data?.headings?.h3?.length ?? 0, icon: "📑", color: "from-amber-500 to-orange-500" },
                      { label: "Scripts", value: data?.seo_data?.scripts_count ?? 0, icon: "⚙️", color: "from-slate-500 to-gray-500" },
                      { label: "Page Size", value: data?.seo_data?.page_size_kb ? `${Math.round(data.seo_data.page_size_kb)}KB` : "-", icon: "💾", color: "from-red-500 to-pink-500" },
                      { label: "Missing ALT", value: data?.seo_data?.missing_alt_count ?? 0, icon: "⚠️", color: "from-yellow-500 to-orange-500" },
                      { label: "Text Ratio", value: data?.seo_data?.text_ratio ? `${Math.round(data.seo_data.text_ratio)}%` : "-", icon: "📄", color: "from-teal-500 to-cyan-500" },
                    ].map((stat, idx) => (
                      <div
                        key={idx}
                        className={`bg-gradient-to-br ${stat.color} border border-slate-600 rounded-xl p-4 hover:opacity-100 opacity-90 transition`}
                      >
                        <p className="text-sm text-slate-100 mb-2">{stat.label}</p>
                        <p className="text-3xl font-bold text-slate-100">{stat.value}</p>
                      </div>
                    ))}
                  </div>
                  
                  {/* META INFO */}
                  <div className="space-y-3">
                    <div className="bg-slate-900/50 border border-slate-600 rounded-lg p-4">
                      <p className="text-xs font-semibold text-slate-400 mb-2">📌 Title Tag</p>
                      <p className="text-sm text-slate-200">{data?.seo_data?.title || "No title found"}</p>
                    </div>
                    <div className="bg-slate-900/50 border border-slate-600 rounded-lg p-4">
                      <p className="text-xs font-semibold text-slate-400 mb-2">📝 Meta Description</p>
                      <p className="text-sm text-slate-200">{data?.seo_data?.meta_description || "No meta description found"}</p>
                    </div>
                    {data?.seo_data?.canonical && (
                      <div className="bg-slate-900/50 border border-slate-600 rounded-lg p-4">
                        <p className="text-xs font-semibold text-slate-400 mb-2">🔗 Canonical URL</p>
                        <p className="text-sm text-cyan-400 break-all">{data.seo_data.canonical}</p>
                      </div>
                    )}
                  </div>

                  {/* METADATA TAGS */}
                  <div className="mt-6 pt-6 border-t border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-300 mb-4">🏷️ Metadata & Configuration</h3>
                    <div className="flex flex-wrap gap-2">
                      {data?.seo_data?.robots && (
                        <span className="inline-block bg-slate-800 border border-slate-600 text-xs text-slate-300 px-3 py-1 rounded-full">robots: {data.seo_data.robots}</span>
                      )}
                      {data?.seo_data?.keywords && (
                        <span className="inline-block bg-slate-800 border border-slate-600 text-xs text-slate-300 px-3 py-1 rounded-full">keywords: {data.seo_data.keywords}</span>
                      )}
                      {data?.seo_data?.tech_stack && (
                        <span className="inline-block bg-blue-900 border border-blue-700 text-xs text-blue-300 px-3 py-1 rounded-full">Stack: {data.seo_data.tech_stack}</span>
                      )}
                      {data?.seo_data?.has_https && (
                        <span className="inline-block bg-green-900 border border-green-700 text-xs text-green-300 px-3 py-1 rounded-full">🔒 HTTPS</span>
                      )}
                      {data?.seo_data?.html_lang && (
                        <span className="inline-block bg-indigo-900 border border-indigo-700 text-xs text-indigo-300 px-3 py-1 rounded-full">Lang: {data.seo_data.html_lang}</span>
                      )}
                      {data?.seo_data?.favicon && (
                        <span className="inline-block bg-purple-900 border border-purple-700 text-xs text-purple-300 px-3 py-1 rounded-full">Favicon: ✓</span>
                      )}
                      {data?.seo_data?.social_tags && Object.keys(data.seo_data.social_tags).length > 0 && (
                        <span className="inline-block bg-rose-900 border border-rose-700 text-xs text-rose-300 px-3 py-1 rounded-full">Open Graph</span>
                      )}
                    </div>
                  </div>

                  {/* LINKS EXTRACTION */}
                  {Array.isArray(data?.seo_data?.links) && data.seo_data.links.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-slate-700">
                      <h3 className="text-lg font-semibold text-slate-300 mb-4">🔗 Links Extracted ({data.seo_data.links.length})</h3>
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-xs border border-slate-700 bg-slate-900/60 rounded-xl">
                          <thead>
                            <tr className="bg-slate-800/80">
                              <th className="p-2 text-left text-slate-300 font-semibold">URL</th>
                              <th className="p-2 text-left text-slate-300 font-semibold">Text</th>
                              <th className="p-2 text-left text-slate-300 font-semibold">Type</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.seo_data.links.slice(0, 20).map((link: any, idx: number) => (
                              <tr key={idx} className="border-b border-slate-800 last:border-b-0">
                                <td className="p-2 break-all text-cyan-300"><a href={link.href || link.url} target="_blank" rel="noopener noreferrer">{link.href || link.url}</a></td>
                                <td className="p-2 text-slate-200">{link.text || <span className="text-slate-500 italic">(no text)</span>}</td>
                                <td className="p-2 text-xs">
                                  {link.is_external ? <span className="text-indigo-400">External</span> : <span className="text-emerald-400">Internal</span>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {data.seo_data.links.length > 20 && (
                          <div className="text-xs text-slate-400 mt-2">...showing first 20 links out of {data.seo_data.links.length}</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TEXT SAMPLE */}
                  {data?.seo_data?.text_sample && (
                    <details className="mt-6 pt-6 border-t border-slate-700">
                      <summary className="cursor-pointer text-sm text-cyan-400 underline font-semibold">Show text sample</summary>
                      <div className="bg-slate-900/60 border border-slate-700 rounded p-3 mt-2 text-xs text-slate-200 whitespace-pre-line max-h-60 overflow-y-auto">
                        {data.seo_data.text_sample}
                      </div>
                    </details>
                  )}
                </div>

                {/* COMPETITOR ANALYSIS */}
                {Array.isArray(data?.competitors) && data.competitors.length > 0 && (
                  <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-xl">
                    <h2 className="text-2xl font-bold mb-6 text-cyan-400 flex items-center gap-3">
                      <span className="text-3xl">⚔️</span> Competitor Analysis
                    </h2>

                    <div className="overflow-x-auto border border-slate-700 rounded-xl">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-900/60">
                          <tr>
                            <th className="p-3 text-left text-slate-300 font-semibold border-b border-slate-700">Competitor</th>
                            <th className="p-3 text-left text-slate-300 font-semibold border-b border-slate-700">Source</th>
                            <th className="p-3 text-left text-slate-300 font-semibold border-b border-slate-700">Link</th>
                            <th className="p-3 text-left text-slate-300 font-semibold border-b border-slate-700">Insight</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.competitors.map((comp: any, idx: number) => (
                            <tr key={idx} className="border-b border-slate-800 last:border-b-0 hover:bg-slate-900/30">
                              <td className="p-3 text-slate-100 font-semibold whitespace-nowrap">{comp.name}</td>
                              <td className="p-3 text-slate-300 whitespace-nowrap">{comp.source}</td>
                              <td className="p-3">
                                <a
                                  href={comp.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-cyan-400 hover:text-cyan-300 break-all"
                                >
                                  {comp.url}
                                </a>
                              </td>
                              <td className="p-3 text-slate-400">
                                {comp.snippet || "No snippet available"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* SITEMAP ANALYSIS */}
                {data?.sitemap_analysis ? (
                  <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-xl">
                    <h2 className="text-2xl font-bold mb-4 text-cyan-400 flex items-center justify-between">
                      <span>🗺️ Sitemap Analysis</span>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-slate-300">Total: <b className="text-white">{data.sitemap_analysis.total_urls ?? 0}</b></span>
                        <span className="text-slate-300">Valid: <b className="text-emerald-300">{data.sitemap_analysis.urls?.length ?? 0}</b></span>
                        <span className="text-slate-300">Invalid: <b className="text-amber-300">{data.sitemap_analysis.invalid?.length ?? 0}</b></span>
                        {data.sitemap_analysis.errors?.length > 0 && (
                          <span className="text-red-400">Errors: <b>{data.sitemap_analysis.errors.length}</b></span>
                        )}
                      </div>
                    </h2>

                    <div className="mb-4 flex gap-2">
                      <button
                        onClick={() => {
                          const payload = JSON.stringify(data.sitemap_analysis, null, 2);
                          navigator.clipboard?.writeText(payload);
                        }}
                        className="px-3 py-1 rounded bg-slate-700 text-slate-100 text-sm hover:bg-slate-600"
                      >Copy JSON</button>
                      <button
                        onClick={() => {
                          const blob = new Blob([JSON.stringify(data.sitemap_analysis, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'sitemap_analysis.json';
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-3 py-1 rounded bg-slate-700 text-slate-100 text-sm hover:bg-slate-600"
                      >Export JSON</button>
                      <button
                        onClick={() => {
                          const urls = data.sitemap_analysis.urls || [];
                          const csv = ['url'].concat(urls).join('\n');
                          const blob = new Blob([csv], { type: 'text/csv' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'sitemap_urls.csv';
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-3 py-1 rounded bg-slate-700 text-slate-100 text-sm hover:bg-slate-600"
                      >Export CSV</button>
                    </div>

                    {data.sitemap_analysis.urls?.length > 0 ? (
                      <details className="bg-slate-900/50 border border-slate-700 rounded p-4 text-sm text-slate-200">
                        <summary className="cursor-pointer font-semibold text-emerald-300">Show URLs ({data.sitemap_analysis.urls.length})</summary>
                        <ul className="list-disc ml-6 mt-3 max-h-56 overflow-y-auto">
                          {data.sitemap_analysis.urls.slice(0, 200).map((u: string, i: number) => (
                            <li key={i} className="break-all text-xs py-0.5">{u}</li>
                          ))}
                          {data.sitemap_analysis.urls.length > 200 && <li className="text-slate-400">...and more</li>}
                        </ul>
                      </details>
                    ) : (
                      <p className="text-sm text-slate-400">No URLs extracted from sitemap.</p>
                    )}
                  </div>
                ) : (
                  <div className="bg-slate-900/40 border border-slate-700 rounded-2xl p-6 sm:p-8 shadow-inner">
                    <h3 className="text-xl font-bold text-slate-200 mb-2">🗺️ Sitemap</h3>
                    <p className="text-sm text-slate-400 mb-3">Nessuna sitemap trovata per questo sito o l&apos;analisi non è ancora completata.</p>
                    <ul className="text-sm text-slate-300 list-disc ml-5 space-y-1">
                      <li>Verifica che il sito abbia un file <span className="font-mono">/sitemap.xml</span> nella root.</li>
                      <li>Prova a eseguire nuovamente la scansione completa.</li>
                      <li>Se usi CMS, genera la sitemap dal plugin o dal servizio (es. WordPress, Shopify).</li>
                    </ul>
                    <div className="mt-4">
                      <button
                        onClick={() => window.location.reload()}
                        className="px-3 py-1 rounded bg-slate-700 text-slate-100 text-sm hover:bg-slate-600"
                      >Riprova scansione</button>
                    </div>
                  </div>
                )}
              </div>
    </>
  );
}
