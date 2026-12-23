/**
 * Shared client for the backend's Server-Sent Events scan streams.
 *
 * Protocol (backend/app/utils/sse.py):
 *  - named events carry JSON; plain strings arrive as {"content": "..."}
 *  - `done` ends a successful scan, `scan_error` ends a failed one ({"message": "..."})
 *  - the stream is always closed by the client on done/scan_error, so the browser
 *    never auto-reconnects (which would restart the whole scan)
 */

export function parseEventData(raw: string): any {
  let value: any;
  try {
    value = JSON.parse(raw);
  } catch {
    return raw;
  }
  // {"content": "<json>"} → unwrap when the content itself is JSON
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    typeof value.content === "string"
  ) {
    const content = value.content.trim();
    if (content.startsWith("{") || content.startsWith("[")) {
      try {
        return JSON.parse(content);
      } catch {
        /* keep the wrapper */
      }
    }
  }
  return value;
}

export interface ScanStreamHandlers {
  onEvent?: (name: string, data: any) => void;
  onDone?: (data: any) => void;
  onError?: (message: string) => void;
}

/** Opens a scan stream. Returns a function that cancels it. */
export function openScanStream(url: string, events: string[], handlers: ScanStreamHandlers): () => void {
  const es = new EventSource(url);
  let finished = false;

  const finish = () => {
    finished = true;
    es.close();
  };

  for (const name of events) {
    es.addEventListener(name, (evt) => {
      handlers.onEvent?.(name, parseEventData((evt as MessageEvent).data));
    });
  }

  es.addEventListener("done", (evt) => {
    finish();
    handlers.onDone?.(parseEventData((evt as MessageEvent).data));
  });

  es.addEventListener("scan_error", (evt) => {
    finish();
    const data = parseEventData((evt as MessageEvent).data);
    handlers.onError?.(data?.message || "Scansione non riuscita.");
  });

  es.onerror = () => {
    if (finished) return;
    finish();
    handlers.onError?.(
      "Connessione al backend interrotta. Verifica che FastAPI sia avviato, che l'URL sia valido e i log del backend."
    );
  };

  return finish;
}
