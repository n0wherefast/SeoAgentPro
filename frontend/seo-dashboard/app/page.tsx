import Link from "next/link";
import { FiArrowRight, FiBookOpen, FiCode, FiCpu, FiLayers, FiMessageSquare, FiTrendingUp, FiZap } from "react-icons/fi";

const MODES = [
  {
    href: "/quick-scan",
    icon: FiZap,
    title: "Quick Scan",
    time: "~5 secondi",
    desc: "Problemi on-page, meta tag, struttura e controlli tecnici essenziali.",
  },
  {
    href: "/full-scan",
    icon: FiLayers,
    title: "Full Scan",
    time: "1–2 minuti",
    desc: "Performance, sitemap, fix AI, schema markup, roadmap e confronto con un competitor.",
  },
  {
    href: "/graph-scan",
    icon: FiCpu,
    title: "Audit avanzato AI",
    time: "2–4 minuti",
    desc: "Scoperta automatica dei competitor, keyword gap e report completo esportabile in PDF.",
  },
];

const FEATURES = [
  { icon: FiCode, title: "Fix pronti da copiare", desc: "Codice generato per lo stack rilevato del sito." },
  { icon: FiTrendingUp, title: "Analisi competitor", desc: "Radar, keyword gap e strategia AI." },
  { icon: FiMessageSquare, title: "AI Chat con RAG", desc: "Domande sulle tue scansioni e sui PDF caricati." },
  { icon: FiBookOpen, title: "Knowledge SEO", desc: "Glossario di concetti, Core Web Vitals e best practice." },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <header className="pt-2">
        <p className="text-xs font-medium uppercase tracking-wider text-accent">SEO Agent Pro</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Audit SEO con intelligenza artificiale</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Analisi tecnica e on-page, confronto con i competitor e correzioni generate dall&apos;AI. Scegli una modalità di
          scansione per iniziare.
        </p>
      </header>

      <section aria-labelledby="modes" className="space-y-3">
        <h2 id="modes" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
          Modalità di scansione
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {MODES.map(({ href, icon: Icon, title, time, desc }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-raised/40"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-raised text-accent">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-xs text-ink-subtle">{time}</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{desc}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                Avvia <FiArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="features" className="space-y-3">
        <h2 id="features" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
          Cosa ottieni
        </h2>
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-surface p-5">
              <Icon className="h-4 w-4 text-ink-subtle" />
              <h3 className="mt-3 text-sm font-medium text-ink">{title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Come iniziare</h2>
        <ol className="mt-3 space-y-2 text-sm text-ink-muted">
          {[
            <>Configura un provider AI in <Link href="/settings" className="text-accent hover:underline">Impostazioni</Link> (serve per fix, report e chat).</>,
            <>Avvia una <span className="text-ink">Quick Scan</span> per un controllo veloce o una <span className="text-ink">Full Scan</span> per il report completo.</>,
            <>Aggiungi l&apos;URL di un competitor per il confronto diretto.</>,
            <>Usa l&apos;<span className="text-ink">AI Chat</span> per approfondire i risultati delle scansioni.</>,
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong text-[11px] tabular-nums text-ink-muted">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
