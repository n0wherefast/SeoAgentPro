"use client";

import { useEffect, useMemo, useState } from "react";
import type { IconType } from "react-icons";
import {
  FiActivity, FiBookOpen, FiChevronDown, FiEdit3, FiHash, FiLoader, FiSearch, FiSettings, FiShield, FiTarget, FiTool,
} from "react-icons/fi";
import { Alert, Badge, EmptyState, PageHeader, cn, inputClass } from "../components/ui";

interface KnowledgeItem {
  title: string;
  description: string;
  details: string;
  icon: string;
  category: string;
}

interface KnowledgeCategory {
  id: string;
  label: string;
  icon: string;
  color: string;
}

const CATEGORY_ICONS: Record<string, IconType> = {
  fundamentals: FiBookOpen,
  technical: FiSettings,
  content: FiEdit3,
  performance: FiActivity,
  security: FiShield,
  advanced: FiTarget,
  tools: FiTool,
};

export default function KnowledgeSEOPage() {
  const [items, setItems] = useState<KnowledgeItem[] | null>(null);
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/seo-knowledge")
      .then((res) => res.json())
      .then((data) => {
        if (mounted) {
          setItems(data.items ?? data);
          setCategories(data.categories ?? []);
        }
      })
      .catch(() => {
        if (mounted) setError("Impossibile caricare i dati");
      });
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    if (!items) return [];
    let result = items;
    if (activeCategory !== "all") {
      result = result.filter((i) => i.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.details?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [items, activeCategory, search]);

  const getCategoryInfo = (catId: string) => categories.find((c) => c.id === catId);

  const filterButton = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors",
      active ? "border-line-strong bg-raised text-ink" : "border-line text-ink-muted hover:border-line-strong hover:text-ink"
    );

  return (
    <div>
      <PageHeader
        icon={FiBookOpen}
        title="Knowledge SEO"
        description="Guida ai concetti SEO: fondamenti, tecnica, contenuti, performance, sicurezza e strumenti."
      />

      {error && (
        <Alert tone="danger" className="mb-4">
          {error}
        </Alert>
      )}

      {!items ? (
        !error && (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <FiLoader className="h-4 w-4 animate-spin" /> Caricamento…
          </p>
        )
      ) : (
        <>
          <div className="mb-4 space-y-3">
            <div className="relative max-w-md">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                placeholder="Cerca un concetto…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Cerca nella knowledge base"
                className={cn(inputClass, "pl-9")}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setActiveCategory("all")} className={filterButton(activeCategory === "all")}>
                Tutti <span className="tabular-nums text-ink-subtle">{items.length}</span>
              </button>
              {categories.map((cat) => {
                const count = items.filter((i) => i.category === cat.id).length;
                const Icon = CATEGORY_ICONS[cat.id] ?? FiHash;
                const active = activeCategory === cat.id;
                return (
                  <button type="button" key={cat.id} onClick={() => setActiveCategory(cat.id)} className={filterButton(active)}>
                    <Icon className={cn("h-3.5 w-3.5", active ? "text-accent" : "text-ink-subtle")} />
                    {cat.label} <span className="tabular-nums text-ink-subtle">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mb-3 text-xs text-ink-subtle">
            {filtered.length} {filtered.length === 1 ? "risultato" : "risultati"}
            {search && ` per «${search}»`}
          </p>

          {filtered.length === 0 ? (
            <EmptyState icon={FiSearch} title="Nessun risultato">
              Prova a cambiare la ricerca o la categoria.
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => {
                const catInfo = getCategoryInfo(item.category);
                const Icon = CATEGORY_ICONS[item.category] ?? FiHash;
                const isExpanded = expandedCard === item.title;
                return (
                  <button
                    type="button"
                    key={item.title}
                    onClick={() => setExpandedCard(isExpanded ? null : item.title)}
                    aria-expanded={item.details ? isExpanded : undefined}
                    className={cn(
                      "flex flex-col rounded-xl border bg-surface p-5 text-left transition-colors hover:border-line-strong",
                      isExpanded ? "border-line-strong md:col-span-2" : "border-line"
                    )}
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-ink-subtle" />
                        <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                      </div>
                      <Badge>{catInfo?.label ?? item.category}</Badge>
                    </div>
                    <p className="text-sm leading-relaxed text-ink-muted">{item.description}</p>
                    {isExpanded && item.details && (
                      <p className="mt-3 border-t border-line pt-3 text-sm leading-relaxed text-ink-muted">{item.details}</p>
                    )}
                    {item.details && (
                      <span className="mt-3 inline-flex items-center gap-1 text-xs text-ink-subtle">
                        <FiChevronDown className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")} />
                        {isExpanded ? "Chiudi" : "Approfondisci"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
