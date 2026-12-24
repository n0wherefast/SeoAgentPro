"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FiCheck, FiChevronDown, FiCpu, FiSettings } from "react-icons/fi";
import { getLLMConfig, setLLMConfig, type LLMConfig } from "@/lib/api";
import { Badge, cn, Dot } from "./ui";

export function LLMSelector() {
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click / Escape
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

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
      setConfig(await getLLMConfig());
      setOpen(false);
    } catch (e: any) {
      setError(e?.message || "Errore nel cambio provider");
    } finally {
      setLoading(false);
    }
  }

  if (!config) {
    return (
      <div className="flex items-center gap-2 text-xs text-ink-subtle">
        <FiCpu className="h-3.5 w-3.5 animate-pulse" /> Modello AI…
      </div>
    );
  }

  const active = config.current_provider;
  const activeModel = config.current_model;
  const activeInfo = config.providers[active];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs transition-colors hover:border-line-strong hover:bg-raised"
      >
        <Dot tone={activeInfo?.configured ? "success" : "warning"} />
        <span className="font-medium text-ink">{activeInfo?.label || active}</span>
        <span className="hidden max-w-40 truncate font-mono text-ink-subtle sm:inline">{activeModel}</span>
        <FiChevronDown className={cn("h-3.5 w-3.5 text-ink-subtle transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 max-h-[70vh] w-80 overflow-y-auto rounded-xl border border-line-strong bg-surface shadow-2xl shadow-black/50"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-medium text-ink">Modello AI</p>
            <p className="mt-0.5 text-xs text-ink-muted">Provider e modello usati da report, fix e chat.</p>
          </div>

          {error && <p className="mx-3 mt-3 rounded-md border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

          <div className="p-2">
            {Object.entries(config.providers).map(([providerName, info]) => {
              const models = info.models.length ? info.models : info.model ? [info.model] : [];
              return (
                <div key={providerName} className="mb-1">
                  <div className="flex items-center gap-2 px-2 py-2">
                    <span className="text-sm font-medium text-ink">{info.label || providerName}</span>
                    <span className="ml-auto">
                      {info.configured ? <Badge tone="success">Pronto</Badge> : <Badge tone="warning">Da configurare</Badge>}
                    </span>
                  </div>
                  <div className="space-y-0.5 pl-2">
                    {models.map((model) => {
                      const isActive = providerName === active && model === activeModel;
                      return (
                        <button
                          key={model}
                          type="button"
                          role="menuitem"
                          disabled={loading || !info.configured}
                          onClick={() => handleSelect(providerName, model)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                            isActive
                              ? "bg-emerald-500/10 text-emerald-300"
                              : info.configured
                                ? "text-ink-muted hover:bg-raised hover:text-ink"
                                : "cursor-not-allowed text-ink-subtle/60"
                          )}
                        >
                          <span className="truncate font-mono">{model}</span>
                          {model === info.default_model && <span className="text-[10px] text-ink-subtle">predefinito</span>}
                          {isActive && <FiCheck className="ml-auto h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-line p-2">
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-ink-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <FiSettings className="h-3.5 w-3.5" /> Gestisci provider e API key
            </Link>
          </div>

          {loading && <p className="border-t border-line px-4 py-2 text-center text-xs text-ink-subtle">Cambio modello…</p>}
        </div>
      )}
    </div>
  );
}
