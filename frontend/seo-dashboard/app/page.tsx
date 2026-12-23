import React from 'react'

function page() {
  return (
   <main className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50">
       <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 py-6 sm:py-8">

        {/* Hero */}
        <section className="mb-10 text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/20 mb-4">
            <span className="text-3xl">🚀</span>
          </div>
          <h1 className="text-4xl font-bold mb-3 bg-linear-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            SEO Agent Pro
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto">
            Piattaforma AI-powered per audit SEO completi, competitor analysis e fix automatici.
            Seleziona una modalità di scansione dal menu laterale per iniziare.
          </p>
        </section>

        {/* Features overview */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {[
            { icon: "⚡", title: "Quick Scan", desc: "Analisi SEO rapida in ~5 secondi. Identifica problemi critici di on-page, meta tag e struttura." },
            { icon: "🔍", title: "Full Scan", desc: "Scansione completa con performance, autorità, AI fixes, schema markup e roadmap strategica." },
            { icon: "🕸️", title: "Advanced Audit AI", desc: "Audit avanzato con competitor analysis, keyword gap, clustering e report AI generato." },
            { icon: "🤖", title: "AI Autofix", desc: "Suggerimenti di codice pronti da copiare, generati specificamente per lo stack del sito analizzato." },
            { icon: "📊", title: "Competitor Analysis", desc: "Confronto diretto con competitor: radar chart, keyword gap, authority score e strategia." },
            { icon: "📚", title: "SEO Knowledge", desc: "Glossario completo di concetti SEO, Core Web Vitals, technical SEO e best practice." },
          ].map((feat) => (
            <div key={feat.title} className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
              <span className="text-2xl mb-2 block">{feat.icon}</span>
              <h3 className="text-base font-semibold text-slate-100 mb-1">{feat.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </section>

        {/* Quick tips */}
        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-6">
          <h2 className="text-lg font-semibold text-slate-200 mb-4">💡 Come iniziare</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-300">
            <li>Seleziona <span className="text-emerald-400 font-medium">Quick Scan</span> per un&apos;analisi veloce o <span className="text-emerald-400 font-medium">Full Scan</span> per un report completo.</li>
            <li>Inserisci l&apos;URL del sito da analizzare e, opzionalmente, un competitor per il confronto.</li>
            <li>Attendi il completamento: i risultati appariranno automaticamente con score, fix e roadmap.</li>
            <li>Usa <span className="text-emerald-400 font-medium">Advanced Audit AI</span> per un&apos;analisi approfondita con competitor discovery automatico.</li>
          </ol>
        </section>

        <footer className="mt-10 text-center text-xs text-slate-600">
          v1.0.0 — Multi-LLM: OpenAI · Anthropic · Mistral/Devstral · Llama (Ollama) — LangChain, Tavily &amp; Next.js
        </footer>
      </div>
    </main>
  )
}

export default page
