/** Chat persistence in the browser: messages per conversation and the per-browser client id. */

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export type { StoredScan as ScanContext } from "./scanHistory";

// ── localStorage helpers ──
const STORAGE_KEYS = {
  messages: (id: string) => `seo_chat_messages_${id}`,
};

export function loadMessages(conversationId: string): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.messages(conversationId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMessages(conversationId: string, msgs: Message[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.messages(conversationId), JSON.stringify(msgs));
  } catch { /* quota exceeded */ }
}

/**
 * Random per-browser id, prefixed to conversation ids sent to the backend so
 * that one user cannot read another user's history by guessing "default".
 */
export function getClientId(): string {
  const KEY = "seo_chat_client_id";
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "anonymous";
  }
}

export function serverConversationId(conversationId: string): string {
  return `${getClientId()}:${conversationId}`;
}
