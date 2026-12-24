import { openScanStream } from "./sse";

// Single source of truth for the backend URL.
// NEXT_PUBLIC_API_BASE is preferred; NEXT_PUBLIC_BACKEND_API is kept for backward compatibility.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.trim() ||
  process.env.NEXT_PUBLIC_BACKEND_API?.trim() ||
  "http://127.0.0.1:8000/api";

async function fetchJson(url: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    // Browser network error / CORS / backend down
    throw new Error(`Backend non raggiungibile su ${API_BASE}. Avvia FastAPI (uvicorn) e riprova.`);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = text;
    try {
      detail = JSON.parse(text)?.detail ?? text;
    } catch {
      /* not JSON */
    }
    throw new Error(typeof detail === "string" && detail ? detail : `HTTP ${res.status}`);
  }
  return res.json();
}

// ==============================================================================
// ADVANCED AI AUDIT (graph-scan) — SSE stream
// ==============================================================================

const GRAPH_EVENTS = [
  "scrape", "technical", "onpage_errors", "sitemap_analysis", "performance",
  "authority", "seo_score", "competitors", "fixes", "report",
];

export function graphScanStream(
  url: string,
  competitorCount: number = 3,
  onLog?: (entry: any) => void,
  onSitemapAnalysis?: (data: any) => void
) {
  const params = new URLSearchParams({ url, competitor_count: String(competitorCount) });
  const logs: any[] = [];
  const partial: Record<string, any> = {};
  let cancel: () => void = () => {};

  const promise = new Promise<any>((resolve, reject) => {
    cancel = openScanStream(`${API_BASE}/agent-scan/stream?${params.toString()}`, [...GRAPH_EVENTS, "log"], {
      onEvent: (name, data) => {
        if (name === "log") {
          logs.push(data);
          onLog?.(data);
          return;
        }
        partial[name] = data;
        if (name === "sitemap_analysis") onSitemapAnalysis?.(data);
      },
      onDone: (final) => {
        // The final payload is complete; intermediate events fill any gap
        resolve({
          ...final,
          seo_data: final?.seo_data ?? partial.scrape,
          issues: final?.issues ?? partial.onpage_errors ?? [],
          seo_score: final?.seo_score ?? partial.seo_score?.score ?? 0,
          technical_data: final?.technical_data ?? partial.technical,
          performance_data: final?.performance_data ?? partial.performance,
          authority_data: final?.authority_data ?? partial.authority,
          fixes: final?.fixes ?? partial.fixes ?? [],
          competitors: final?.competitors ?? partial.competitors ?? [],
          report: final?.report ?? partial.report?.content ?? "",
          sitemap_analysis: final?.sitemap_analysis ?? partial.sitemap_analysis,
          logs,
        });
      },
      onError: (message) => reject(new Error(message)),
    });
  });

  return { promise, cancel: () => cancel() };
}

// ==============================================================================
// LLM PROVIDER SETTINGS API
// ==============================================================================

export interface LLMProviderInfo {
  label: string;
  icon: string;
  description: string;
  kind: string;
  models: string[];
  default_model: string;
  /** model currently saved for this provider */
  model: string;
  free_text_model: boolean;
  requires_key: boolean;
  has_key: boolean;
  /** masked, e.g. "••••1234" — the real key is never sent to the browser */
  key_hint: string | null;
  key_source: "settings" | "env" | null;
  key_url: string;
  base_url: string | null;
  default_base_url: string | null;
  base_url_editable: boolean;
  supports_model_listing: boolean;
  configured: boolean;
}

export interface LLMConfig {
  current_provider: string;
  current_model: string;
  admin_key_required: boolean;
  /** true when ADMIN_API_KEY is unset and this browser is not on the backend machine */
  config_locked?: boolean;
  providers: Record<string, LLMProviderInfo>;
  /** External services such as PageSpeed: same masking rules as the providers */
  services?: Record<string, ServiceInfo>;
}

export interface ServiceInfo {
  label: string;
  description: string;
  has_key: boolean;
  key_hint: string | null;
  key_source: "settings" | "env" | null;
  key_url: string;
}

export interface ProviderUpdate {
  api_key?: string;
  clear_api_key?: boolean;
  base_url?: string;
  model?: string;
}

export interface ProviderTestResult {
  ok: boolean;
  error?: string;
  model?: string;
  latency_ms?: number;
  reply?: string;
}

// The admin key (backend ADMIN_API_KEY) is only needed when the server sets one.
const ADMIN_KEY_STORAGE = "seo_admin_key";

export function getAdminKey(): string {
  try {
    return localStorage.getItem(ADMIN_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setAdminKey(value: string) {
  try {
    if (value) localStorage.setItem(ADMIN_KEY_STORAGE, value);
    else localStorage.removeItem(ADMIN_KEY_STORAGE);
  } catch {
    /* storage unavailable */
  }
}

/** Headers for requests the backend may protect with ADMIN_API_KEY. */
export function adminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const key = getAdminKey();
  return key ? { ...extra, "X-API-Key": key } : extra;
}

const jsonAdmin = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: adminHeaders({ "Content-Type": "application/json" }),
  body: body === undefined ? undefined : JSON.stringify(body),
});

export async function getLLMConfig(): Promise<LLMConfig> {
  return fetchJson(`${API_BASE}/llm/config`);
}

export async function setLLMConfig(
  provider: string,
  model?: string
): Promise<{ status: string; provider: string; model: string }> {
  return fetchJson(`${API_BASE}/llm/config`, jsonAdmin("POST", { provider, model: model || undefined }));
}

export async function saveProviderSettings(
  provider: string,
  update: ProviderUpdate
): Promise<{ status: string; provider: LLMProviderInfo }> {
  return fetchJson(`${API_BASE}/llm/providers/${encodeURIComponent(provider)}`, jsonAdmin("PUT", update));
}

export async function testProvider(provider: string, model?: string): Promise<ProviderTestResult> {
  return fetchJson(
    `${API_BASE}/llm/providers/${encodeURIComponent(provider)}/test`,
    jsonAdmin("POST", { model: model || undefined })
  );
}

export async function listProviderModels(provider: string): Promise<{ models: string[] }> {
  return fetchJson(`${API_BASE}/llm/providers/${encodeURIComponent(provider)}/models`, jsonAdmin("POST", {}));
}

export async function saveServiceKey(
  service: string,
  update: { api_key?: string; clear_api_key?: boolean }
): Promise<{ status: string; service: ServiceInfo }> {
  return fetchJson(`${API_BASE}/llm/services/${encodeURIComponent(service)}`, jsonAdmin("PUT", update));
}

export async function testService(service: string): Promise<ProviderTestResult> {
  return fetchJson(`${API_BASE}/llm/services/${encodeURIComponent(service)}/test`, jsonAdmin("POST", {}));
}
