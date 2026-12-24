import { PerformanceNotice } from "./PerformanceNotice";
import { Card, ScoreRing } from "./ui";

type Props = {
  /** Any scan: { seo_score, performance, authority } as streamed by quick, full and advanced audit. */
  data: any;
};

function num(v: unknown): number | null {
  return typeof v === "number" && !Number.isNaN(v) ? v : null;
}

export function ScoreCards({ data }: Props) {
  const seoScore = num(
    typeof data?.seo_score === "number" ? data.seo_score : data?.seo_score?.final_score ?? data?.seo_score?.score
  );
  const perfScore = num(data?.performance?.performance_score ?? data?.performance?.score);
  const authority = num(
    typeof data?.authority === "number" ? data.authority : data?.authority?.your_authority ?? data?.authority?.score
  );
  const perfMissingHint =
    data?.performance?.reason === "no_key" || data?.performance?.reason === "invalid_key"
      ? "Serve una chiave PageSpeed"
      : "Dato non disponibile";

  const cards = [
    { label: "Punteggio SEO", value: seoScore, hint: "On-page, tecnica, sicurezza e contenuti", missing: "Dato non disponibile" },
    { label: "Performance", value: perfScore, hint: "PageSpeed mobile e Core Web Vitals", missing: perfMissingHint },
    { label: "Segnali di fiducia", value: authority, hint: "HTTPS, dati strutturati, social e link", missing: "Dato non disponibile" },
  ];

  return (
    <div className="space-y-3">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} bodyClassName="flex items-center gap-5">
            <ScoreRing score={card.value} size={84} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{card.label}</p>
              <p className="mt-1 text-xs text-ink-muted">{card.value === null ? card.missing : card.hint}</p>
            </div>
          </Card>
        ))}
      </div>
      <PerformanceNotice performance={data?.performance} />
    </div>
  );
}
