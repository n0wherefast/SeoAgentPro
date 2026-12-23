import React from "react";

export function IssuesTab({ data }: { data: any;}) {
  if (!data) {
    return (
      <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
        <p className="text-yellow-300">⚠️ IssuesTab: data è null/undefined</p>
      </div>
    );
  }
  
  const issuesArray = Array.isArray(data.issues) ? data.issues : [];
  
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-cyan-400">⚠️ Issues Found: {issuesArray.length}</h2>
                {issuesArray.length > 0 ? (
                  <div className="space-y-3">
                    {issuesArray.map((issue: any, idx: number) => {
                      const categoryConfig: Record<string, { border: string; accent: string; icon: string }> = {
                        critical: { border: "border-red-500/50", accent: "text-red-400", icon: "🔴" },
                        security: { border: "border-purple-500/50", accent: "text-purple-400", icon: "🔐" },
                        technical: { border: "border-orange-500/50", accent: "text-orange-400", icon: "⚙️" },
                        content: { border: "border-yellow-500/50", accent: "text-yellow-400", icon: "📝" },
                        accessibility: { border: "border-blue-500/50", accent: "text-blue-400", icon: "♿" },
                        performance: { border: "border-indigo-500/50", accent: "text-indigo-400", icon: "⚡" },
                        social: { border: "border-cyan-500/50", accent: "text-cyan-400", icon: "🔗" },
                        structure: { border: "border-amber-500/50", accent: "text-amber-400", icon: "🏗️" },
                      };
                      const config = categoryConfig[issue.category] || categoryConfig.critical;
                      return (
                        <div
                          key={idx}
                          className={`bg-slate-900/50 border-l-4 ${config.border} rounded-lg p-4 hover:bg-slate-900/70 transition`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-xl mt-1">{config.icon}</span>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-slate-100">{issue.description}</p>
                              <div className="flex gap-2 flex-wrap mt-2">
                                <span className={`text-xs font-semibold ${config.accent}`}>
                                  {issue.category}
                                </span>
                                {issue.penalty && (
                                  <span className="text-xs text-red-400">
                                    -{issue.penalty} pts
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-400 text-center py-8">🎉 No issues detected! Your site is in great shape.</p>
                )}
              </div>
  );
}
