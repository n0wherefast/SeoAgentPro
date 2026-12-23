import React from "react";

export function FixesTab({ data }: { data: any }) {
  if (!data) {
    return (
      <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
        <p className="text-yellow-300">⚠️ FixesTab: data è null/undefined</p>
      </div>
    );
  }
  
  const fixesArray = Array.isArray(data.fixes) ? data.fixes : [];
  
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-cyan-400">🤖 AI-Generated Fixes: {fixesArray.length}</h2>
                {fixesArray.length > 0 ? (
                  <div className="space-y-4">
                    {fixesArray.map((fix: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden shadow-xl hover:border-slate-600 transition"
                      >
                        <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-b border-slate-700 p-4 flex items-start gap-3">
                          <span className="text-2xl">🤖</span>
                          <div className="flex-1">
                            <h3 className="font-bold text-slate-100">{idx + 1}. {fix.issue_id}</h3>
                            <p className="text-sm text-slate-400 mt-1">{fix.explanation}</p>
                          </div>
                          <span className="text-xs bg-green-500/20 text-green-400 border border-green-500/50 px-3 py-1 rounded-full whitespace-nowrap">
                            AI Generated
                          </span>
                        </div>
                        {fix.code_snippet && (
                          <div className="p-4 overflow-x-auto">
                            <pre className="font-mono text-xs text-green-400 bg-slate-950 p-4 rounded border border-slate-700">
                              {fix.code_snippet}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-center py-8">No fixes generated yet.</p>
                )}
              </div>
  );
}
