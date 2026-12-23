/** Persists the last scans in localStorage so the AI Chat can use them as context. */

export interface StoredScan {
  scan_id: string;
  domain: string;
  url: string;
  seo_score?: number;
  timestamp?: string;
  type?: string;
}

const LAST_KEY = "seo_last_scan";
const HISTORY_KEY = "seo_scan_history";
const MAX_HISTORY = 20;

export function saveScanContext(scan: Omit<StoredScan, "timestamp">) {
  // Only scans stored by the backend (with a real scan_id) are useful to the chat
  if (!scan.scan_id) return;
  try {
    const entry: StoredScan = { ...scan, timestamp: new Date().toISOString() };
    localStorage.setItem(LAST_KEY, JSON.stringify(entry));
    const raw = localStorage.getItem(HISTORY_KEY);
    const history: StoredScan[] = raw ? JSON.parse(raw) : [];
    const deduped = history.filter((h) => h.scan_id !== entry.scan_id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...deduped].slice(0, MAX_HISTORY)));
  } catch {
    /* storage full or unavailable */
  }
}

export function loadLastScan(): StoredScan | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadScanHistory(): StoredScan[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setScanHistory(history: StoredScan[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
  } catch {
    /* storage full or unavailable */
  }
}

export function clearLastScan() {
  try {
    localStorage.removeItem(LAST_KEY);
  } catch {
    /* unavailable */
  }
}

export function clearScanHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(LAST_KEY);
  } catch {
    /* unavailable */
  }
}
