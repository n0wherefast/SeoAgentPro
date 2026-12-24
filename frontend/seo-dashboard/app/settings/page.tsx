"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getAdminKey,
  getLLMConfig,
  listProviderModels,
  saveProviderSettings,
  saveServiceKey,
  setAdminKey,
  setLLMConfig,
  testProvider,
  testService,
  type LLMConfig,
  type LLMProviderInfo,
  type ServiceInfo,
} from "@/lib/api";
import { FiActivity, FiCheck, FiExternalLink, FiEye, FiEyeOff, FiPlay, FiRefreshCw, FiSave, FiSettings, FiTrash2, FiZap } from "react-icons/fi";
import { Alert, Badge, Button, Card, FieldLabel, PageHeader, SectionLabel, cn, inputClass } from "../components/ui";

/** Provider monogram: the backend presets ship emoji icons, the UI uses a neutral mark. */
function ProviderMark({ label, active }: { label: string; active?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold",
        active ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-raised text-ink-muted"
      )}
      aria-hidden
    >
      {label.trim().charAt(0).toUpperCase()}
    </span>
  );
}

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
  const applyService = (id: string, info: ServiceInfo) =>
    setConfig((prev) => (prev ? { ...prev, services: { ...(prev.services ?? {}), [id]: info } } : prev));

  const saveAdminKey = () => {
    setAdminKey(adminKey.trim());
    setAdminSaved(true);
    setTimeout(() => setAdminSaved(false), 2000);
  };

  const header = (
    <PageHeader
      icon={FiSettings}
      title="Impostazioni"
      description="Scegli il provider AI e inserisci le tue API key. Fix, report, roadmap, strategia e chat usano il provider attivo; PageSpeed calcola la performance."
    />
  );

  if (loadError) {
    return (
      <div className="max-w-4xl">
        {header}
        <Alert tone="danger" title="Configurazione non disponibile">
          {loadError}
        </Alert>
        <Button className="mt-4" icon={FiRefreshCw} onClick={refresh}>
          Riprova
        </Button>
      </div>
    );
  }

  if (!config)
    return (
      <div className="max-w-4xl">
        {header}
        <p className="text-sm text-ink-muted">Caricamento…</p>
      </div>
    );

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
    <div className="max-w-4xl space-y-6">
      {header}

      <Card bodyClassName="flex flex-wrap items-center gap-3">
        <ProviderMark label={active?.label ?? config.current_provider} active />
        <div className="min-w-0">
          <p className="text-xs text-ink-muted">Provider attivo</p>
          <p className="text-sm font-medium text-ink">
            {active?.label ?? config.current_provider}
            <span className="ml-2 font-mono text-xs text-ink-muted">{config.current_model || "–"}</span>
          </p>
        </div>
        <div className="ml-auto">
          {active?.configured ? <Badge tone="success">Pronto</Badge> : <Badge tone="warning">Da configurare</Badge>}
        </div>
        {!active?.configured && (
          <p className="w-full text-xs text-amber-300">Le funzioni AI non sono disponibili finché non completi la configurazione di questo provider.</p>
        )}
      </Card>

      {config.config_locked && (
        <Alert tone="danger" title="Modifiche bloccate da questo dispositivo">
          Il backend accetta modifiche alle impostazioni AI solo dal computer su cui è in esecuzione. Per gestirle da remoto imposta{" "}
          <code className="font-mono text-ink">ADMIN_API_KEY</code> nel backend e riavvialo.
        </Alert>
      )}

      {config.admin_key_required && (
        <Card title="Chiave amministratore" description="Il server protegge le modifiche con ADMIN_API_KEY. Resta salvata solo in questo browser.">
          <div className="flex gap-2">
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKeyDraft(e.target.value)}
              autoComplete="off"
              aria-label="Chiave amministratore"
              placeholder="ADMIN_API_KEY"
              className={inputClass}
            />
            <Button icon={adminSaved ? FiCheck : FiSave} onClick={saveAdminKey}>
              {adminSaved ? "Salvata" : "Salva"}
            </Button>
          </div>
        </Card>
      )}

      <section className="space-y-3">
        <SectionLabel>Provider principali</SectionLabel>
        {main.map(renderCard)}
      </section>

      {others.length > 0 && (
        <section className="space-y-3">
          <SectionLabel>Altri provider</SectionLabel>
          {others.map(renderCard)}
        </section>
      )}

      {config.services && Object.keys(config.services).length > 0 && (
        <section className="space-y-3">
          <SectionLabel>Servizi</SectionLabel>
          {Object.entries(config.services).map(([id, info]) => (
            <ServiceCard key={id} id={id} info={info} onChange={(next) => applyService(id, next)} />
          ))}
        </section>
      )}

      <Card title="Note">
        <div className="space-y-3 text-xs leading-relaxed text-ink-muted">
          <p>
            <span className="font-medium text-ink">RAG e AI Chat</span> funzionano con qualsiasi provider. Gli embedding usano la chiave
            OpenAI se presente, altrimenti quella Google, altrimenti un modello locale offline (nessuna chiave, qualità più lessicale che
            semantica). Cambiando embedder, la cronologia delle scansioni e i PDF indicizzati con quello precedente non sono più consultabili.
          </p>
          <p>
            <span className="font-medium text-ink">Dove vengono salvate le chiavi:</span> sul computer che esegue il backend, nella cartella
            dati dell&apos;utente (Windows: <code className="font-mono text-ink">%LOCALAPPDATA%\SeoAgentPro</code>), fuori dal progetto: non
            finiscono in git né in OneDrive e non vengono mai rimandate al browser. Senza <code className="font-mono text-ink">ADMIN_API_KEY</code>{" "}
            si possono modificare solo da quel computer.
          </p>
        </div>
      </Card>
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

  return (
    <article className={cn("rounded-xl border bg-surface", isActive ? "border-accent/40" : "border-line")}>
      <div className="flex flex-wrap items-start gap-3 border-b border-line px-5 py-4">
        <ProviderMark label={info.label} active={isActive} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">{info.label}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">{info.description}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {isActive && <Badge tone="accent">Attivo</Badge>}
          <Badge tone={info.configured ? "success" : "warning"}>{info.configured ? "Pronto" : "Da configurare"}</Badge>
        </div>
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${id}-key`} className="text-xs font-medium text-ink-muted">
              API key <span className="font-normal text-ink-subtle">· {keyStatus}</span>
            </label>
            <a href={info.key_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-accent">
              {info.requires_key ? "Ottieni una chiave" : "Sito del provider"}
              <FiExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="relative">
            <input
              id={`${id}-key`}
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoComplete="new-password"
              spellCheck={false}
              placeholder={info.has_key ? "Lascia vuoto per mantenere la chiave attuale" : "Incolla qui la tua API key"}
              className={cn(inputClass, "pr-10")}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-subtle hover:bg-raised hover:text-ink"
              aria-label={showKey ? "Nascondi chiave" : "Mostra chiave"}
              title={showKey ? "Nascondi chiave" : "Mostra chiave"}
            >
              {showKey ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {info.base_url_editable && (
          <div>
            <FieldLabel htmlFor={`${id}-url`} hint={info.default_base_url ? "vuoto = predefinito" : undefined}>
              Indirizzo (base URL)
            </FieldLabel>
            <input
              id={`${id}-url`}
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={info.default_base_url ?? "https://…"}
              spellCheck={false}
              className={cn(inputClass, "font-mono")}
            />
          </div>
        )}

        <div className={info.base_url_editable ? "" : "md:col-span-2"}>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor={`${id}-model`} className="text-xs font-medium text-ink-muted">
              Modello
            </label>
            {info.supports_model_listing && (
              <button
                type="button"
                onClick={handleLoadModels}
                disabled={busy !== null || (info.requires_key && !info.has_key && !apiKey.trim())}
                className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiRefreshCw className={cn("h-3 w-3", busy === "models" && "animate-spin")} />
                {busy === "models" ? "Caricamento…" : "Carica modelli"}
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
            className={cn(inputClass, "font-mono")}
          />
          <datalist id={`${id}-models`}>
            {modelOptions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
        <Button size="sm" variant="primary" icon={FiSave} loading={busy === "save"} onClick={handleSave} disabled={busy !== null || !dirty}>
          Salva
        </Button>
        <Button size="sm" icon={FiPlay} loading={busy === "test"} onClick={handleTest} disabled={busy !== null}>
          {dirty ? "Salva e testa" : "Testa connessione"}
        </Button>
        <Button
          size="sm"
          icon={isActive ? FiCheck : FiZap}
          loading={busy === "activate"}
          onClick={handleActivate}
          disabled={busy !== null || dirty || !info.configured || isActive}
          title={dirty ? "Salva prima le modifiche" : !info.configured ? "Completa prima la configurazione" : undefined}
        >
          {isActive ? "Già attivo" : "Usa questo provider"}
        </Button>
        {info.key_source === "settings" && (
          <Button size="sm" variant="ghost" icon={FiTrash2} className="ml-auto hover:text-rose-300" onClick={handleClearKey} disabled={busy !== null}>
            Rimuovi chiave
          </Button>
        )}
      </div>

      {note && (
        <div className="px-5 pb-4">
          <Alert tone={note.type === "ok" ? "success" : "danger"}>{note.text}</Alert>
        </div>
      )}
    </article>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

/** Key of a non-LLM service (PageSpeed). Anchored as #<id> so scan pages can link here. */
function ServiceCard({ id, info, onChange }: { id: string; info: ServiceInfo; onChange: (info: ServiceInfo) => void }) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "test" | "clear">(null);
  const [note, setNote] = useState<Note | null>(null);

  const fail = (e: any) => setNote({ type: "error", text: e?.message || "Operazione non riuscita." });

  async function save(): Promise<boolean> {
    try {
      const res = await saveServiceKey(id, { api_key: apiKey.trim() });
      setApiKey("");
      onChange(res.service);
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  async function handleSave() {
    setBusy("save");
    setNote(null);
    if (await save()) setNote({ type: "ok", text: "Chiave salvata: le prossime scansioni la useranno." });
    setBusy(null);
  }

  async function handleTest() {
    setBusy("test");
    setNote(null);
    try {
      if (apiKey.trim() && !(await save())) return;
      const result = await testService(id);
      setNote(
        result.ok
          ? { type: "ok", text: `Chiave valida. ${result.reply} (${Math.round((result.latency_ms ?? 0) / 1000)} s).` }
          : { type: "error", text: result.error || "Test non riuscito." }
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function handleClear() {
    if (!window.confirm(`Rimuovere la chiave salvata di ${info.label}?`)) return;
    setBusy("clear");
    setNote(null);
    try {
      const res = await saveServiceKey(id, { clear_api_key: true });
      onChange(res.service);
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
    : "Chiave mancante";

  return (
    <article id={id} className="scroll-mt-6 rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-start gap-3 border-b border-line px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-ink-muted" aria-hidden>
          <FiActivity className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">{info.label}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">{info.description}</p>
        </div>
        <Badge tone={info.has_key ? "success" : "warning"}>{info.has_key ? "Pronto" : "Da configurare"}</Badge>
      </div>

      <div className="space-y-3 p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`${id}-key`} className="text-xs font-medium text-ink-muted">
              API key <span className="font-normal text-ink-subtle">· {keyStatus}</span>
            </label>
            <a href={info.key_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-accent">
              Ottieni una chiave gratuita
              <FiExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="relative">
            <input
              id={`${id}-key`}
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoComplete="new-password"
              spellCheck={false}
              placeholder={info.has_key ? "Lascia vuoto per mantenere la chiave attuale" : "Incolla qui la chiave (inizia con AIza…)"}
              className={cn(inputClass, "pr-10")}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-subtle hover:bg-raised hover:text-ink"
              aria-label={showKey ? "Nascondi chiave" : "Mostra chiave"}
              title={showKey ? "Nascondi chiave" : "Mostra chiave"}
            >
              {showKey ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-subtle">
          Su Google Cloud crea un progetto, abilita la «PageSpeed Insights API» e genera una chiave API. Con la chiave la quota è di
          25.000 analisi al giorno, gratis. Il test esegue un&apos;analisi reale di example.com e richiede fino a 30 secondi.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
        <Button size="sm" variant="primary" icon={FiSave} loading={busy === "save"} onClick={handleSave} disabled={busy !== null || !apiKey.trim()}>
          Salva
        </Button>
        <Button size="sm" icon={FiPlay} loading={busy === "test"} onClick={handleTest} disabled={busy !== null || (!info.has_key && !apiKey.trim())}>
          {apiKey.trim() ? "Salva e testa" : "Testa chiave"}
        </Button>
        {info.key_source === "settings" && (
          <Button size="sm" variant="ghost" icon={FiTrash2} className="ml-auto hover:text-rose-300" onClick={handleClear} disabled={busy !== null}>
            Rimuovi chiave
          </Button>
        )}
      </div>

      {note && (
        <div className="px-5 pb-4">
          <Alert tone={note.type === "ok" ? "success" : "danger"}>{note.text}</Alert>
        </div>
      )}
    </article>
  );
}
