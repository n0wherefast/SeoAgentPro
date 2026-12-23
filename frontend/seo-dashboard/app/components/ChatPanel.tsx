"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { API_BASE, adminHeaders } from "@/lib/api";
import { FiSend, FiTrash2, FiMessageCircle, FiX, FiLoader, FiDatabase, FiPaperclip } from "react-icons/fi";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface ScanContext {
  scan_id: string;
  domain: string;
  url: string;
  seo_score?: number;
  timestamp?: string;
}

// ── localStorage helpers ──
const STORAGE_KEYS = {
  messages: (id: string) => `seo_chat_messages_${id}`,
  lastScan: "seo_last_scan",
  scanHistory: "seo_scan_history",
};

function loadMessages(conversationId: string): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.messages(conversationId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMessages(conversationId: string, msgs: Message[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.messages(conversationId), JSON.stringify(msgs));
  } catch { /* quota exceeded */ }
}

function loadLastScan(): ScanContext | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lastScan);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadScanHistory(): ScanContext[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.scanHistory);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface ChatPanelProps {
  /** Optional scan_id to scope the chat to a specific scan */
  scanId?: string;
  /** Optional domain to scope the chat */
  domain?: string;
  /** Conversation ID for multi-conversation support */
  conversationId?: string;
  /** Whether to show as a floating button + drawer */
  floating?: boolean;
}

/**
 * Random per-browser id, prefixed to conversation ids sent to the backend so
 * that one user cannot read another user's history by guessing "default".
 */
function getClientId(): string {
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

function serverConversationId(conversationId: string): string {
  return `${getClientId()}:${conversationId}`;
}

// Memoised so already-finished messages are not re-parsed while a new one streams in
const MarkdownBody = React.memo(function MarkdownBody({ content }: { content: string }) {
  return <ReactMarkdown>{content}</ReactMarkdown>;
});

export default function ChatPanel({
  scanId: propScanId,
  domain: propDomain,
  conversationId = "default",
  floating = false,
}: ChatPanelProps) {
  // Scan context: props > localStorage
  const [activeScan, setActiveScan] = useState<ScanContext | null>(null);
  const [scanHistory, setScanHistory] = useState<ScanContext[]>([]);
  const [showScanPicker, setShowScanPicker] = useState(false);

  const effectiveScanId = propScanId || activeScan?.scan_id || undefined;
  const effectiveDomain = propDomain || activeScan?.domain || undefined;

  const [messages, setMessages] = useState<Message[]>([]);
  const flushRef = useRef<(() => void) | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isOpen, setIsOpen] = useState(!floating);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load persisted data on mount
  useEffect(() => {
    setMessages(loadMessages(conversationId));
    const lastScan = loadLastScan();
    if (lastScan) setActiveScan(lastScan);
    setScanHistory(loadScanHistory());
  }, [conversationId]);

  // Persist messages whenever they change
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    if (isStreaming) return; // persist once the reply is complete, not on every token
    saveMessages(conversationId, messages);
  }, [messages, conversationId, isStreaming]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
  }, [isStreaming]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsStreaming(true);

    const assistantId = `assistant-${Date.now()}`;
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, assistantMsg]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          conversation_id: serverConversationId(conversationId),
          scan_id: effectiveScanId || null,
          domain: effectiveDomain || null,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      // Tokens arrive far faster than React can re-render Markdown: batch them
      // so the UI updates at most once per animation frame.
      let pendingTokens = "";
      let rafId = 0;
      const flushTokens = () => {
        rafId = 0;
        if (!pendingTokens) return;
        const chunk = pendingTokens;
        pendingTokens = "";
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m))
        );
      };
      flushRef.current = () => {
        if (rafId) cancelAnimationFrame(rafId);
        flushTokens();
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);
            if (data.done) break;
            if (data.error) {
              pendingTokens = "";
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: `❌ Errore: ${data.error}` }
                    : m
                )
              );
              break;
            }
            if (data.token) {
              pendingTokens += data.token;
              if (!rafId) rafId = requestAnimationFrame(flushTokens);
            }
          } catch {
            // skip invalid JSON
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `❌ Errore di connessione: ${err.message}` }
              : m
          )
        );
      }
    } finally {
      flushRef.current?.();
      flushRef.current = null;
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const clearChat = async () => {
    try {
      await fetch(`${API_BASE}/chat/clear`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: serverConversationId(conversationId) }),
      });
    } catch {
      // ignore
    }
    setMessages([]);
    saveMessages(conversationId, []);
  };

  // PDF Upload
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadStatus("❌ Solo file PDF accettati");
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }
    setUploading(true);
    setUploadStatus(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("label", file.name);
      const res = await fetch(`${API_BASE}/chat/upload-pdf`, {
        method: "POST",
        headers: adminHeaders(),
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Errore upload" }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setUploadStatus(`✅ ${data.filename} indicizzato (${data.pages} pagine, ${data.chunks} chunk)`);
      // Add a system message about the upload
      const sysMsg: Message = {
        id: `system-${Date.now()}`,
        role: "assistant",
        content: `📄 **Documento caricato:** ${data.filename}\n\n${data.pages} pagine indicizzate. Ora puoi farmi domande su questo documento!`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, sysMsg]);
    } catch (err: any) {
      setUploadStatus(`❌ ${err.message}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const chatContent = (
    <div className="flex flex-col h-full ">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <FiMessageCircle className="text-emerald-400 text-sm" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">SEO AI Chat</h3>
            <p className="text-xs text-slate-400">
              {effectiveDomain ? `Contesto: ${effectiveDomain}` : "Knowledge base SEO"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {/* Scan context picker */}
          <button
            onClick={() => setShowScanPicker(!showScanPicker)}
            className={`p-1.5 rounded-lg transition-colors ${
              effectiveScanId
                ? "text-emerald-400 hover:bg-emerald-900/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
            }`}
            title={effectiveScanId ? `Scansione attiva: ${effectiveDomain}` : "Seleziona scansione"}
          >
            <FiDatabase className="text-sm" />
          </button>
          <button
            onClick={clearChat}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-700/50 transition-colors"
            title="Cancella conversazione"
          >
            <FiTrash2 className="text-sm" />
          </button>
          {floating && (
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
            >
              <FiX className="text-sm" />
            </button>
          )}
        </div>
      </div>

      {/* Scan context badge */}
      {effectiveScanId && !showScanPicker && (
        <div className="px-4 py-2 bg-emerald-950/30 border-b border-emerald-900/40 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-300 flex-1 truncate">
            📊 Scansione attiva: <strong>{effectiveDomain}</strong>
            {activeScan?.seo_score ? ` — Score: ${activeScan.seo_score}` : ""}
          </span>
          <button
            onClick={() => { setActiveScan(null); setShowScanPicker(false); }}
            className="text-xs text-slate-500 hover:text-red-400 transition-colors"
            title="Rimuovi contesto scansione"
          >
            ✕
          </button>
        </div>
      )}

      {/* Scan picker dropdown */}
      {showScanPicker && (
        <div className="px-4 py-3 bg-slate-800/80 border-b border-slate-700 space-y-2 max-h-48 overflow-y-auto">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-slate-400 font-medium">Seleziona scansione per contesto:</p>
            {scanHistory.length > 0 && (
              <button
                onClick={() => {
                  localStorage.removeItem(STORAGE_KEYS.scanHistory);
                  localStorage.removeItem(STORAGE_KEYS.lastScan);
                  setScanHistory([]);
                  setActiveScan(null);
                  setShowScanPicker(false);
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-red-950/40 text-red-400 hover:bg-red-900/50 transition-colors"
                title="Elimina tutti i contesti salvati"
              >
                Elimina tutti
              </button>
            )}
          </div>
          {scanHistory.length === 0 ? (
            <p className="text-xs text-slate-500 italic">Nessuna scansione trovata. Esegui un Full Scan prima.</p>
          ) : (
            scanHistory.map((scan, i) => (
              <div
                key={`${scan.scan_id}-${i}`}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                  effectiveScanId === scan.scan_id
                    ? "bg-emerald-900/40 border border-emerald-700/50 text-emerald-200"
                    : "bg-slate-900/60 hover:bg-slate-700/60 text-slate-300"
                }`}
              >
                <button
                  onClick={() => { setActiveScan(scan); setShowScanPicker(false); }}
                  className="flex-1 text-left"
                >
                  <div className="font-medium truncate">{scan.domain || scan.url}</div>
                  <div className="text-slate-500 mt-0.5">
                    {scan.seo_score ? `Score: ${scan.seo_score} · ` : ""}
                    {scan.timestamp ? new Date(scan.timestamp).toLocaleDateString("it-IT") : ""}
                  </div>
                </button>
                <button
                  onClick={() => {
                    const updated = scanHistory.filter((_, idx) => idx !== i);
                    setScanHistory(updated);
                    localStorage.setItem(STORAGE_KEYS.scanHistory, JSON.stringify(updated));
                    if (activeScan?.scan_id === scan.scan_id) {
                      setActiveScan(null);
                      localStorage.removeItem(STORAGE_KEYS.lastScan);
                    }
                  }}
                  className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-950/30 transition-colors shrink-0"
                  title="Elimina questo contesto"
                >
                  <FiTrash2 className="text-xs" />
                </button>
              </div>
            ))
          )}
          {effectiveScanId && (
            <button
              onClick={() => { setActiveScan(null); localStorage.removeItem(STORAGE_KEYS.lastScan); setShowScanPicker(false); }}
              className="w-full text-left px-3 py-2 rounded-lg text-xs bg-red-950/30 hover:bg-red-900/40 text-red-300 transition-colors"
            >
              ✕ Rimuovi contesto attivo
            </button>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <FiMessageCircle className="text-emerald-400 text-2xl" />
            </div>
            <h4 className="text-lg font-medium text-white mb-2">
              Ciao! Sono il tuo assistente SEO 🚀
            </h4>
            <p className="text-sm text-slate-400 max-w-sm mx-auto">
              Chiedimi qualsiasi cosa su SEO, performance, sicurezza, o analizza
              i risultati delle tue scansioni.
            </p>
            {effectiveDomain && (
              <p className="mt-2 text-xs text-emerald-400">
                📊 Ho accesso ai dati della scansione di <strong>{effectiveDomain}</strong>
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {(effectiveDomain
                ? [
                    `Analizza gli errori di ${effectiveDomain}`,
                    `Come migliorare il SEO di ${effectiveDomain}?`,
                    "Quali sono le priorità?",
                    "Genera un piano d'azione",
                  ]
                : [
                    "Come migliorare il mio LCP?",
                    "Cos'è lo schema markup?",
                    "Analizza gli errori del mio sito",
                    "Come fare keyword research?",
                  ]
              ).map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-700 text-slate-300 hover:text-emerald-300 hover:border-emerald-500/50 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "user" ? (
              <div className="max-w-[85%] rounded-2xl px-4 py-2.5 bg-emerald-600 text-white rounded-br-md">
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
            ) : (
              <div className="max-w-[90%] px-1 py-1 text-slate-100">
                <div className="prose prose-invert prose-sm max-w-none [&_pre]:bg-slate-900 [&_pre]:rounded-lg [&_pre]:p-3 [&_code]:text-emerald-300 [&_a]:text-emerald-400">
                  <MarkdownBody content={msg.content || "🧠"} />
                </div>
                {isStreaming && msg.id === messages[messages.length - 1]?.id && (
                  <span className="inline-block w-4 h-4 bg-emerald-400 animate-pulse ml-0.5 rounded-full" />
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Upload status banner */}
      {uploadStatus && (
        <div className={`px-4 py-2 text-xs border-t ${
          uploadStatus.startsWith("✅")
            ? "bg-emerald-950/30 border-emerald-900/40 text-emerald-300"
            : uploadStatus.startsWith("❌")
            ? "bg-red-950/30 border-red-900/40 text-red-300"
            : "bg-slate-800/50 border-slate-700 text-slate-300"
        }`}>
          {uploadStatus}
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-slate-700 bg-slate-800/30">
        <div className="flex items-end gap-2">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handlePdfUpload}
            className="hidden"
          />
          {/* PDF upload button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || isStreaming}
            className="p-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
            title="Carica un PDF per l'analisi AI"
          >
            {uploading ? (
              <FiLoader className="text-lg animate-spin" />
            ) : (
              <FiPaperclip className="text-lg" />
            )}
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              effectiveDomain
                ? `Chiedi qualcosa su ${effectiveDomain}...`
                : "Chiedi qualcosa al tuo assistente SEO..."
            }
            rows={1}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/25 resize-none overflow-hidden"
            disabled={isStreaming}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isStreaming}
            className="p-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {isStreaming ? (
              <FiLoader className="text-lg animate-spin" />
            ) : (
              <FiSend className="text-lg" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  // Floating mode: FAB + drawer
  if (floating) {
    return (
      <>
        {/* FAB Button */}
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 hover:bg-emerald-500 transition-all flex items-center justify-center"
          >
            <FiMessageCircle className="text-xl" />
          </button>
        )}

        {/* Drawer */}
        {isOpen && (
          <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] max-h-[80vh] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl shadow-black/40 flex flex-col overflow-hidden">
            {chatContent}
          </div>
        )}
      </>
    );
  }

  // Inline mode
  return (
    <div className="h-full rounded-2xl bg-slate-900 border border-slate-700 flex flex-col overflow-hidden">
      {chatContent}
    </div>
  );
}
