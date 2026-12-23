"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getAdminKey,
  getLLMConfig,
  listProviderModels,
  saveProviderSettings,
  setAdminKey,
  setLLMConfig,
  testProvider,
  type LLMConfig,
  type LLMProviderInfo,
} from "@/lib/api";

type Note = { type: "ok" | "error"; text: string };

const MAIN_PROVIDERS = ["anthropic", "openai", "google", "omniroute"];

export default function SettingsPage() {
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adminKey, setAdminKeyDraft] = useState("");
  const [adminSaved, setAdminSaved] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setConfig(await getLLMConfig());
      setLoadError(null);
    } catch (e: any) {
      setLoadError(e?.message || "Impossibile leggere la configurazione.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getLLMConfig()
      .then((c) => !cancelled && setConfig(c))
      .catch((e: any) => !cancelled && setLoadError(e?.message || "Impossibile leggere la configurazione."));
    const t = setTimeout(() => !cancelled && setAdminKeyDraft(getAdminKey()), 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  // Update one provider locally after a save, without losing what the user typed in other cards
  const applyProvider = (id: string, info: LLMProviderInfo) =>
    setConfig((prev) => (prev ? { ...prev, providers: { ...prev.providers, [id]: info } } : prev));

  const saveAdminKey = () => {
    setAdminKey(adminKey.trim());
    setAdminSaved(true);
    setTimeout(() => setAdminSaved(false), 2000);
  };

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Impostazioni AI</h1>
        <p className="rounded-xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {loadError}
        </p>
        <button
          onClick={refresh}
          className="mt-4 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-100"
        >
          Riprova
        </button>
      </div>
    );
  }

  if (!config) return <p className="text-sm text-slate-400">Caricamento…</p>;

  const providerIds = Object.keys(config.providers);
  const main = MAIN_PROVIDERS.filter((id) => providerIds.includes(id));
  const others = providerIds.filter((id) => !MAIN_PROVIDERS.includes(id));
  const active = config.providers[config.current_provider];

  const renderCard = (id: string) => (
    <ProviderCard
      key={id}
      id={id}
      info={config.providers[id]}
      isActive={config.current_provider === id}
      onProviderChange={(info) => applyProvider(id, info)}
      onActivated={refresh}
    />
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header>
        <h1 className="text-2xl font-bold">Impostazioni AI</h1>
        <p className="text-sm text-slate-300 mt-1">
          Scegli il provider AI e inserisci la tua API key. Le funzioni AI (fix, report, roadmap, strategia, chat)
          useranno il provider attivo.
        </p>
      </header>

      <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-wrap items-center gap-3">
        <span className="text-2xl">{active?.icon ?? "⚙️"}</span>
        <div>
          <div className="text-sm text-slate-400">Provider attivo</div>
          <div className="font-semibold text-slate-100">
            {active?.label ?? config.current_provider}{" "}
            <span className="font-mono text-sm text-emerald-300">/ {config.current_model || "—"}</span>
          </div>
        </div>
        {!active?.configured && (
          <span className="ml-auto text-xs px-2 py-1 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Non configurato: le sezioni AI non funzioneranno finché non completi questa scheda
          </span>
        )}
      </section>

      {config.config_locked && (
        <section className="rounded-2xl border border-rose-500/40 bg-rose-500/5 p-4 text-sm text-rose-200">
          <h2 className="font-semibold">Modifiche bloccate da questo dispositivo</h2>
          <p className="text-xs text-rose-200/80 mt-1">
            Il backend accetta modifiche alle impostazioni AI solo dal computer su cui è in esecuzione. Per
            gestirle da remoto imposta <code>ADMIN_API_KEY</code> nel backend e riavvialo.
          </p>
        </section>
      )}

      {config.admin_key_required && (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
          <h2 className="text-sm font-semibold text-amber-200">Chiave amministratore richiesta</h2>
          <p className="text-xs text-slate-400 mt-1">
            Questo server protegge le modifiche con <code className="text-slate-300">ADMIN_API_KEY</code>. Inseriscila
            qui (resta solo in questo browser).
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKeyDraft(e.target.value)}
              autoComplete="off"
              aria-label="Chiave amministratore"
              placeholder="ADMIN_API_KEY"
              className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={saveAdminKey}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-100"
            >
              {adminSaved ? "Salvata ✓" : "Salva"}
            </button>
          </div>
        </section>
      )}

      <section className="space-y-4">{main.map(renderCard)}</section>

      {others.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Altri provider</h2>
          {others.map(renderCard)}
        </section>
      )}

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400 space-y-2">
        <p>
          <strong className="text-slate-300">RAG e AI Chat:</strong> funzionano con qualsiasi provider. Gli
          embedding usano automaticamente la chiave <strong className="text-slate-300">OpenAI</strong> se
          presente, altrimenti quella <strong className="text-slate-300">Google</strong>, altrimenti un modello
          locale offline (nessuna chiave, qualità più lessicale che semantica). Cambiando l&apos;embedder la
          cronologia scansioni e i PDF indicizzati con quello precedente non sono più consultabili.
        </p>
        <p>
          <strong className="text-slate-300">Dove vengono salvate le chiavi:</strong> sul computer che esegue il
          backend, nella cartella dati dell&apos;utente (Windows: <code>%LOCALAPPDATA%\SeoAgentPro</code>), fuori
          dal progetto: non finiscono in git né in OneDrive. Non vengono mai rimandate al browser. Senza{" "}
          <code>ADMIN_API_KEY</code> si possono modificare solo da quel computer.
        </p>
      </section>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

function ProviderCard({
  id,
  info,
  isActive,
  onProviderChange,
  onActivated,
}: {
  id: string;
  info: LLMProviderInfo;
  isActive: boolean;
  onProviderChange: (info: LLMProviderInfo) => void;
  onActivated: () => Promise<void> | void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState(info.base_url ?? "");
  const [model, setModel] = useState(info.model);
  const [modelOptions, setModelOptions] = useState<string[]>(info.models);
  const [busy, setBusy] = useState<null | "save" | "test" | "models" | "activate" | "clear">(null);
  const [note, setNote] = useState<Note | null>(null);

  const dirty =
    apiKey.trim() !== "" ||
    model.trim() !== info.model ||
    (info.base_url_editable && baseUrl.trim() !== (info.base_url ?? ""));

  const fail = (e: any) => setNote({ type: "error", text: e?.message || "Operazione non riuscita." });

  /** Saves pending edits; returns the updated provider info (or null when it failed). */
  async function save(): Promise<LLMProviderInfo | null> {
    try {
      const res = await saveProviderSettings(id, {
        api_key: apiKey.trim() || undefined,
        base_url: info.base_url_editable ? baseUrl.trim() : undefined,
        model: model.trim(),
      });
      setApiKey("");
      setBaseUrl(res.provider.base_url ?? "");
      setModel(res.provider.model);
      onProviderChange(res.provider);
      return res.provider;
    } catch (e) {
      fail(e);
      return null;
    }
  }

  async function handleSave() {
    setBusy("save");
    setNote(null);
    const saved = await save();
    if (saved) setNote({ type: "ok", text: "Impostazioni salvate." });
    setBusy(null);
  }

  async function handleTest() {
    setBusy("test");
    setNote(null);
    try {
      if (dirty && !(await save())) return;
      const result = await testProvider(id, model.trim() || undefined);
      setNote(
        result.ok
          ? { type: "ok", text: `Connessione riuscita con ${result.model} in ${result.latency_ms} ms (risposta: «${result.reply}»).` }
          : { type: "error", text: result.error || "Test non riuscito." }
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function handleLoadModels() {
    setBusy("models");
    setNote(null);
    try {
      if (dirty && !(await save())) return;
      const { models } = await listProviderModels(id);
      setModelOptions(models);
      setNote({
        type: models.length ? "ok" : "error",
        text: models.length ? `${models.length} modelli disponibili: scegli dal campo «Modello».` : "Il provider non ha restituito modelli.",
      });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function handleActivate() {
    setBusy("activate");
    setNote(null);
    try {
      await setLLMConfig(id, model.trim() || info.model || undefined);
      await onActivated();
      setNote({ type: "ok", text: "Ora è il provider attivo." });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function handleClearKey() {
    if (!window.confirm(`Rimuovere la chiave salvata di ${info.label}?`)) return;
    setBusy("clear");
    setNote(null);
    try {
      const res = await saveProviderSettings(id, { clear_api_key: true });
      onProviderChange(res.provider);
      setNote({ type: "ok", text: "Chiave rimossa." });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  const keyStatus = info.has_key
    ? info.key_source === "env"
      ? `Chiave da .env (${info.key_hint})`
      : `Chiave salvata (${info.key_hint})`
    : info.requires_key
    ? "Chiave mancante"
    : "Chiave opzionale";

  const inputClass =
    "w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500";
  const buttonClass =
    "px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <article
      className={`rounded-2xl border p-5 bg-slate-900/60 ${
        isActive ? "border-emerald-500/50 shadow-lg shadow-emerald-500/5" : "border-slate-800"
      }`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <span className="text-2xl">{info.icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-slate-100">{info.label}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{info.description}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          {isActive && (
            <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Attivo</span>
          )}
          <span
            className={`px-2 py-1 rounded border ${
              info.configured
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-300 border-amber-500/20"
            }`}
          >
            {info.configured ? "Pronto" : "Da configurare"}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`${id}-key`} className="text-xs font-medium text-slate-300">
              API key <span className="text-slate-500">· {keyStatus}</span>
            </label>
            <a
              href={info.key_url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-sky-400 hover:text-sky-300"
            >
              {info.requires_key ? "Ottieni una chiave ↗" : "Sito del provider ↗"}
            </a>
          </div>
          <div className="flex gap-2">
            <input
              id={`${id}-key`}
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoComplete="new-password"
              spellCheck={false}
              placeholder={info.has_key ? "Lascia vuoto per mantenere la chiave attuale" : "Incolla qui la tua API key"}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className={`${buttonClass} bg-slate-800 hover:bg-slate-700 text-slate-200`}
              aria-label={showKey ? "Nascondi chiave" : "Mostra chiave"}
            >
              {showKey ? "Nascondi" : "Mostra"}
            </button>
          </div>
        </div>

        {info.base_url_editable && (
          <div>
            <label htmlFor={`${id}-url`} className="block text-xs font-medium text-slate-300 mb-1">
              Indirizzo (base URL)
            </label>
            <input
              id={`${id}-url`}
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={info.default_base_url ?? "https://…"}
              spellCheck={false}
              className={`${inputClass} font-mono`}
            />
            <p className="text-[11px] text-slate-500 mt-1">Vuoto = predefinito ({info.default_base_url}).</p>
          </div>
        )}

        <div className={info.base_url_editable ? "" : "md:col-span-2"}>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`${id}-model`} className="text-xs font-medium text-slate-300">
              Modello
            </label>
            {info.supports_model_listing && (
              <button
                type="button"
                onClick={handleLoadModels}
                disabled={busy !== null || (info.requires_key && !info.has_key && !apiKey.trim())}
                className="text-xs text-sky-400 hover:text-sky-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy === "models" ? "Carico…" : "Carica modelli"}
              </button>
            )}
          </div>
          <input
            id={`${id}-model`}
            list={`${id}-models`}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={info.free_text_model ? "Nome del modello o combo configurato" : info.default_model}
            spellCheck={false}
            className={`${inputClass} font-mono`}
          />
          <datalist id={`${id}-models`}>
            {modelOptions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={handleSave}
          disabled={busy !== null || !dirty}
          className={`${buttonClass} bg-emerald-500 hover:bg-emerald-400 text-slate-950`}
        >
          {busy === "save" ? "Salvo…" : "Salva"}
        </button>
        <button
          onClick={handleTest}
          disabled={busy !== null}
          className={`${buttonClass} bg-slate-800 hover:bg-slate-700 text-slate-100`}
        >
          {busy === "test" ? "Testo…" : dirty ? "Salva e testa" : "Testa connessione"}
        </button>
        <button
          onClick={handleActivate}
          disabled={busy !== null || dirty || !info.configured || isActive}
          title={dirty ? "Salva prima le modifiche" : !info.configured ? "Completa prima la configurazione" : undefined}
          className={`${buttonClass} bg-sky-600 hover:bg-sky-500 text-white`}
        >
          {busy === "activate" ? "Attivo…" : isActive ? "Già attivo" : "Usa questo provider"}
        </button>
        {info.key_source === "settings" && (
          <button
            onClick={handleClearKey}
            disabled={busy !== null}
            className={`${buttonClass} ml-auto text-rose-300 hover:bg-rose-950/40`}
          >
            Rimuovi chiave
          </button>
        )}
      </div>

      {note && (
        <p
          role="status"
          className={`mt-3 rounded-lg px-3 py-2 text-xs border ${
            note.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
              : "bg-rose-500/10 border-rose-500/30 text-rose-200"
          }`}
        >
          {note.text}
        </p>
      )}
    </article>
  );
}
