"use client";

import React, { useEffect, useMemo, useState } from "react";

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

const COLOR_MAP: Record<string, { border: string; bg: string; text: string; badge: string }> = {
  emerald: { border: "border-emerald-700/50", bg: "bg-emerald-500/10", text: "text-emerald-400", badge: "bg-emerald-500/20 text-emerald-300" },
  cyan:    { border: "border-cyan-700/50",    bg: "bg-cyan-500/10",    text: "text-cyan-400",    badge: "bg-cyan-500/20 text-cyan-300" },
  violet:  { border: "border-violet-700/50",  bg: "bg-violet-500/10",  text: "text-violet-400",  badge: "bg-violet-500/20 text-violet-300" },
  amber:   { border: "border-amber-700/50",   bg: "bg-amber-500/10",   text: "text-amber-400",   badge: "bg-amber-500/20 text-amber-300" },
  rose:    { border: "border-rose-700/50",     bg: "bg-rose-500/10",    text: "text-rose-400",    badge: "bg-rose-500/20 text-rose-300" },
  indigo:  { border: "border-indigo-700/50",   bg: "bg-indigo-500/10",  text: "text-indigo-400",  badge: "bg-indigo-500/20 text-indigo-300" },
  slate:   { border: "border-slate-600/50",    bg: "bg-slate-500/10",   text: "text-slate-400",   badge: "bg-slate-500/20 text-slate-300" },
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

  return (
    <main className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-emerald-400">📚 SEO Knowledge Base</h1>
          <p className="text-slate-400 max-w-2xl">
            Guida completa ai concetti SEO: dai fondamenti alla tecnica avanzata, performance, sicurezza e strumenti.
          </p>
        </header>

        {error && <p className="text-red-400 mb-4">{error}</p>}

        {!items ? (
          <div className="flex items-center gap-3 text-slate-400">
            <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            Caricamento…
          </div>
        ) : (
          <>
            {/* Search + Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Cerca concetti SEO…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-900/70 border border-slate-700 rounded-xl px-4 py-2.5 pl-10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 transition-colors"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveCategory("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeCategory === "all"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-600"
                      : "bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-slate-600"
                  }`}
                >
                  Tutti ({items.length})
                </button>
                {categories.map((cat) => {
                  const count = items.filter((i) => i.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        activeCategory === cat.id
                          ? `${COLOR_MAP[cat.color]?.badge ?? "bg-emerald-500/20 text-emerald-300"} border border-current/30`
                          : "bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-slate-600"
                      }`}
                    >
                      {cat.icon} {cat.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Results count */}
            <p className="text-xs text-slate-500 mb-4">
              {filtered.length} {filtered.length === 1 ? "risultato" : "risultati"}
              {search && ` per "${search}"`}
            </p>

            {/* Cards grid */}
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <span className="text-4xl block mb-3">🔎</span>
                Nessun risultato trovato. Prova a cambiare i filtri.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((item) => {
                  const catInfo = getCategoryInfo(item.category);
                  const colors = COLOR_MAP[catInfo?.color ?? "slate"] ?? COLOR_MAP.slate;
                  const isExpanded = expandedCard === item.title;

                  return (
                    <div
                      key={item.title}
                      className={`rounded-xl border ${colors.border} bg-slate-900/60 p-5 transition-all duration-200 hover:bg-slate-900/80 cursor-pointer ${
                        isExpanded ? "md:col-span-2 lg:col-span-2" : ""
                      }`}
                      onClick={() => setExpandedCard(isExpanded ? null : item.title)}
                    >
                      {/* Card header */}
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{item.icon}</span>
                          <h3 className={`text-base font-semibold ${colors.text}`}>{item.title}</h3>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap ${colors.badge}`}>
                          {catInfo?.label ?? item.category}
                        </span>
                      </div>

                      {/* Short description */}
                      <p className="text-sm text-slate-300 leading-relaxed mb-2">{item.description}</p>

                      {/* Expandable details */}
                      {isExpanded && item.details && (
                        <div className={`mt-3 pt-3 border-t ${colors.border}`}>
                          <p className="text-sm text-slate-400 leading-relaxed">{item.details}</p>
                        </div>
                      )}

                      {/* Expand hint */}
                      {item.details && (
                        <p className="text-[11px] text-slate-600 mt-2">
                          {isExpanded ? "▲ Chiudi dettagli" : "▼ Leggi approfondimento"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
