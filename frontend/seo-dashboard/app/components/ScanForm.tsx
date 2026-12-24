"use client";

import React from "react";
import { FiGlobe, FiLayers, FiTag, FiUsers, FiZap } from "react-icons/fi";
import { Button, FieldLabel, cn, inputClass } from "./ui";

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
  /** When set, shows "find competitors automatically if the field is empty". */
  autoCompetitors?: boolean;
  setAutoCompetitors?: (v: boolean) => void;
}

function IconInput({
  id,
  icon: Icon,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
      <input id={id} {...rest} className={cn(inputClass, "pl-9")} />
    </div>
  );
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
  autoCompetitors,
  setAutoCompetitors,
}: ScanFormProps) {
  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-surface p-5">
      <div className={cn("grid grid-cols-1 gap-4", showExtras && "md:grid-cols-3")}>
        <div>
          <FieldLabel htmlFor="scan-url">URL del sito</FieldLabel>
          <IconInput
            id="scan-url"
            icon={FiGlobe}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.miosito.it/"
            autoFocus
          />
        </div>
        {showExtras && (
          <>
            <div>
              <FieldLabel htmlFor="scan-competitor" hint="opzionale">
                Competitor
              </FieldLabel>
              <IconInput
                id="scan-competitor"
                icon={FiUsers}
                type="url"
                value={competitor}
                onChange={(e) => setCompetitor(e.target.value)}
                placeholder="https://competitor.it/"
              />
              {setAutoCompetitors && (
                <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    checked={!!autoCompetitors}
                    onChange={(e) => setAutoCompetitors(e.target.checked)}
                    disabled={!!competitor.trim()}
                    className="mt-0.5 h-3.5 w-3.5 accent-emerald-500"
                  />
                  <span className={cn(competitor.trim() && "opacity-50")}>Se vuoto, trova i competitor in automatico (richiede Tavily o Serper)</span>
                </label>
              )}
            </div>
            <div>
              <FieldLabel htmlFor="scan-keywords" hint="separate da virgola">
                Keyword target
              </FieldLabel>
              <IconInput
                id="scan-keywords"
                icon={FiTag}
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="scarpe da corsa, abbigliamento sportivo"
              />
            </div>
          </>
        )}
      </div>

      {(showQuickOption || showFullOption) && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {showQuickOption && (
            <Button
              type="submit"
              variant={showFullOption ? "secondary" : "primary"}
              icon={FiZap}
              loading={loading && scanType === "quick"}
              disabled={loading}
              onClick={() => setScanType("quick")}
            >
              {loading && scanType === "quick" ? "Scansione in corso…" : "Quick Scan"}
            </Button>
          )}
          {showFullOption && (
            <Button
              type="submit"
              variant="primary"
              icon={FiLayers}
              loading={loading && scanType === "full"}
              disabled={loading}
              onClick={() => setScanType("full")}
            >
              {loading && scanType === "full" ? "Audit in corso…" : "Avvia audit completo"}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
