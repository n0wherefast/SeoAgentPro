"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { getLLMConfig, setLLMConfig, type LLMConfig } from "@/lib/api";

export function LLMSelector() {
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Fetch config on mount
  useEffect(() => {
    getLLMConfig()
      .then(setConfig)
      .catch(() => setConfig(null));
  }, []);

  async function handleSelect(provider: string, model: string) {
    setLoading(true);
    setError(null);
    try {
      await setLLMConfig(provider, model);
      // Refetch full config to update UI
      const updated = await getLLMConfig();
      setConfig(updated);
      setOpen(false);
    } catch (e: any) {
      setError(e?.message || "Errore nel cambio provider");
    } finally {
      setLoading(false);
    }
  }

  if (!config) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="animate-pulse">●</span> LLM…
      </div>
    );
  }

  const active = config.current_provider;
  const activeModel = config.current_model;

  return (
    <div className="relative" ref={ref}>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/70 border border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800 transition-all text-sm cursor-pointer"
      >
        <span>{config.providers[active]?.icon || "⚙️"}</span>
        <span className="text-slate-200 font-medium">
          {config.providers[active]?.label || active}
        </span>
        <span className="text-slate-500 text-xs hidden sm:inline">
          / {activeModel}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-[70vh] overflow-y-auto rounded-xl bg-slate-900 border border-slate-700 shadow-2xl shadow-black/40 z-50">
          <div className="p-3 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-slate-200">
              🧠 Selettore LLM Provider
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Scegli il provider e modello AI da utilizzare
            </p>
          </div>

          {error && (
            <div className="mx-3 mt-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {error}
            </div>
          )}

          <div className="p-2">
            {Object.entries(config.providers).map(([providerName, info]) => (
              <div key={providerName} className="mb-1">
                {/* Provider header */}
                <div className="flex items-center gap-2 px-3 py-2">
                  <span className="text-base">{info.icon || "⚙️"}</span>
                  <span className="text-sm font-medium text-slate-200">
                    {info.label || providerName}
                  </span>
                  {!info.configured && (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/20">
                      API key mancante
                    </span>
                  )}
                  {info.configured && (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                      Configurato
                    </span>
                  )}
                </div>

                {/* Model list */}
                <div className="ml-8 space-y-0.5">
                  {(info.models.length ? info.models : info.model ? [info.model] : []).map((model) => {
                    const isActive =
                      providerName === active && model === activeModel;
                    return (
                      <button
                        key={model}
                        disabled={loading || !info.configured}
                        onClick={() => handleSelect(providerName, model)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-all ${
                          isActive
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : info.configured
                            ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                            : "text-slate-600 cursor-not-allowed"
                        }`}
                      >
                        <span className="font-mono">{model}</span>
                        {model === info.default_model && (
                          <span className="ml-2 text-[10px] text-slate-500">
                            default
                          </span>
                        )}
                        {isActive && (
                          <span className="ml-2 text-emerald-400">✓</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-slate-800">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-lg text-xs text-sky-400 hover:bg-slate-800"
            >
              ⚙️ Gestisci provider e API key
            </Link>
          </div>

          {loading && (
            <div className="p-3 border-t border-slate-800 text-center">
              <span className="text-xs text-slate-400 animate-pulse">
                Switching provider…
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
