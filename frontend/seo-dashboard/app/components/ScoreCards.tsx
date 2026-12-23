
import React from "react";

type Props = {
  data: any;
};

export function ScoreCards({ data }: Props) {
  // 🛡️ SAFE ACCESS OVUNQUE
  const seoScore =
    data?.seo_score?.final_score ??
    data?.seo_score?.score ??
    null;

  const perfScore =
    data?.performance?.performance_score ??
    data?.performance?.score ??
    null;

  const authority =
    typeof data?.authority === "number"
      ? data.authority
      : data?.authority?.your_authority ??
        data?.authority?.score ??
        null;

  const cards = [
    {
      label: "SEO Score",
      value: seoScore,
      color: "text-emerald-400",
      icon: "📊",
    },
    {
      label: "Performance",
      value: perfScore,
      color: "text-sky-400",
      icon: "⚡",
    },
    {
      label: "Authority",
      value: authority,
      color: "text-violet-400",
      icon: "👑",
    },
  ];

  //   seoScore,
  //   perfScore,
  //   authority,
  //   rawPerformance: data?.performance,
  //   rawAuthority: data?.authority,
  // });

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-slate-800 bg-slate-950/40 p-6 hover:border-slate-700 transition"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">{card.label}</p>
            <span className="text-xl">{card.icon}</span>
          </div>

          <p className={`mt-4 text-4xl font-bold ${card.color}`}>
            {card.value !== null && card.value !== undefined
              ? typeof card.value === "number"
                ? Math.round(card.value)
                : card.value
              : "—"}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            {card.value === null || card.value === undefined ? (
              <span className="text-slate-400">Non ci sono dati disponibili</span>
            ) : (
              <span className="text-emerald-400">✓ Ricevuto</span>
            )}
          </p>
        </div>
      ))}
    </div>
  );
}
