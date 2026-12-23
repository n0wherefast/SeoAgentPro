"use client";


import React from "react";
import { FiGlobe, FiUser, FiSearch } from "react-icons/fi";

interface ScanFormProps {
  url: string;
  setUrl: (v: string) => void;
  competitor: string;
  setCompetitor: (v: string) => void;
  keywords: string;
  setKeywords: (v: string) => void;
  loading: boolean;
  scanType: "quick" | "full";
  setScanType: (v: "quick" | "full") => void;
  onSubmit: (e: React.FormEvent) => void;
  showFullOption?: boolean;
  showExtras?: boolean;
  showQuickOption?: boolean;
}

export function ScanForm({
  url,
  setUrl,
  competitor,
  setCompetitor,
  keywords,
  setKeywords,
  loading,
  scanType,
  setScanType,
  onSubmit,
  showFullOption = true,
  showExtras = true,
  showQuickOption = true,
}: ScanFormProps) {
  const colsClass = showExtras ? "md:grid-cols-3" : "md:grid-cols-1";
  return (
    <>
      <div className="mb-4 flex flex-col items-center text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-linear-to-br from-blue-500 to-emerald-500 shadow-lg mb-2">
          <FiSearch className="text-3xl text-white" />
        </div>
        <h2 className="text-xl font-bold text-slate-100">Avvia una nuova scansione SEO</h2>
        <p className="text-slate-400 text-sm mt-1 max-w-xl">
          Inserisci l&apos;URL del tuo sito, un competitor opzionale e le keyword target. Scegli tra scansione rapida o completa.
        </p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-6 mb-4 bg-slate-950/70 rounded-2xl shadow-xl p-6 border border-slate-800">
        <div className={`grid grid-cols-1 ${colsClass} gap-4`}>
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">URL</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <FiGlobe />
              </span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.miosito.com/"
                className="pl-10 mt-0 w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-700 transition"
                autoFocus
              />
            </div>
          </div>
          {showExtras && (
            <>
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Competitor (opzionale)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <FiUser />
                  </span>
                  <input
                    type="url"
                    value={competitor}
                    onChange={(e) => setCompetitor(e.target.value)}
                    placeholder="https://sitocompetitor.it/"
                    className="pl-10 mt-0 w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-700 transition"
                  />
                </div>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Keyword target (comma separated)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <FiSearch />
                  </span>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="es. 'scarpe da corsa, abbigliamento sportivo'"
                    className="pl-10 mt-0 w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-700 transition"
                  />
                </div>
              </div>
            </>
          )}
        </div>
        <div className="flex flex-row  gap-3 mt-2">
          {showQuickOption ? (
            <button
              type="submit"
              disabled={loading}
              onClick={() => setScanType("quick")}
              className={`h-12 w-96 rounded-full bg-linear-to-r from-blue-500 to-sky-400 px-6 text-base font-bold text-white shadow-md hover:scale-[1.03] hover:from-blue-400 hover:to-sky-300 focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60 transition-all duration-200 ${scanType === "quick" ? "ring-2 ring-blue-300" : ""}`}
            >
              {loading && scanType === "quick" ? "Quick Scan..." : "⚡ Quick Scan"}
            </button>
          ) : (
            <div />
          )}

          {showFullOption ? (
            <button
              type="submit"
              disabled={loading}
              onClick={() => setScanType("full")}
              className={`h-12 w-96  rounded-full bg-linear-to-r from-emerald-500 to-green-400 px-6 text-base font-bold text-slate-950 shadow-md hover:scale-[1.03] hover:from-emerald-400 hover:to-green-300 focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 transition-all duration-200 ${scanType === "full" ? "ring-2 ring-emerald-300" : ""}`}
            >
              {loading && scanType === "full" ? "Full Scan..." : "🔍 Full Scan"}
            </button>
          ) : (
            <div />
          )}
        </div>
      </form>
    </>
  );
}
