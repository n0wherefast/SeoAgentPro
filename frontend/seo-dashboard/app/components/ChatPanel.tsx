"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { API_BASE, adminHeaders } from "@/lib/api";
import { loadMessages, saveMessages, serverConversationId, type Message, type ScanContext } from "@/lib/chatStorage";
import {
  clearLastScan,
  clearScanHistory,
  loadLastScan,
  loadScanHistory,
  setScanHistory as saveScanHistory,
} from "@/lib/scanHistory";
import { FiDatabase, FiLoader, FiMessageCircle, FiPaperclip, FiSend, FiTrash2, FiX } from "react-icons/fi";
import { Badge, cn } from "./ui";
import { Markdown } from "./ui/Markdown";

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

// Memoised so already-finished messages are not re-parsed while a new one streams in
const MarkdownBody = React.memo(function MarkdownBody({ content }: { content: string }) {
  return <Markdown>{content}</Markdown>;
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
                    ? { ...m, content: `**Errore:** ${data.error}` }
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
              ? { ...m, content: `**Errore di connessione:** ${err.message}` }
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
  const [uploadStatus, setUploadStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadStatus({ ok: false, text: "Sono accettati solo file PDF" });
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
      setUploadStatus({ ok: true, text: `${data.filename} indicizzato (${data.pages} pagine, ${data.chunks} frammenti)` });
      // Add a system message about the upload
      const sysMsg: Message = {
        id: `system-${Date.now()}`,
        role: "assistant",
        content: `**Documento caricato:** ${data.filename}\n\n${data.pages} pagine indicizzate. Ora puoi farmi domande su questo documento!`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, sysMsg]);
    } catch (err: any) {
      setUploadStatus({ ok: false, text: err.message });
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

  const iconButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-raised hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";

  const suggestions = effectiveDomain
    ? [`Analizza gli errori di ${effectiveDomain}`, `Come migliorare la SEO di ${effectiveDomain}?`, "Quali sono le priorità?", "Genera un piano d'azione"]
    : ["Come migliorare il mio LCP?", "Cos'è lo schema markup?", "Analizza gli errori del mio sito", "Come fare keyword research?"];

  const chatContent = (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-accent">
            <FiMessageCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">Assistente SEO</h2>
            <p className="truncate text-xs text-ink-muted">{effectiveDomain ? `Contesto: ${effectiveDomain}` : "Knowledge base SEO e documenti caricati"}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowScanPicker(!showScanPicker)}
            className={cn(iconButton, (effectiveScanId || showScanPicker) && "text-accent")}
            title={effectiveScanId ? `Scansione attiva: ${effectiveDomain}` : "Scegli una scansione come contesto"}
            aria-expanded={showScanPicker}
          >
            <FiDatabase className="h-4 w-4" />
          </button>
          <button type="button" onClick={clearChat} className={cn(iconButton, "hover:text-rose-300")} title="Cancella conversazione">
            <FiTrash2 className="h-4 w-4" />
          </button>
          {floating && (
            <button type="button" onClick={() => setIsOpen(false)} className={iconButton} title="Chiudi">
              <FiX className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Active scan context */}
      {effectiveScanId && !showScanPicker && (
        <div className="flex items-center gap-2 border-b border-line bg-raised/30 px-4 py-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <span className="flex-1 truncate text-xs text-ink-muted">
            Scansione attiva: <span className="font-medium text-ink">{effectiveDomain}</span>
            {activeScan?.seo_score ? ` · punteggio ${activeScan.seo_score}` : ""}
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveScan(null);
              setShowScanPicker(false);
            }}
            className="rounded p-0.5 text-ink-subtle transition-colors hover:text-rose-300"
            title="Rimuovi contesto scansione"
          >
            <FiX className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Scan picker */}
      {showScanPicker && (
        <div className="max-h-56 space-y-1.5 overflow-y-auto border-b border-line bg-raised/20 px-4 py-3">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Scansione da usare come contesto</p>
            {scanHistory.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearScanHistory();
                  setScanHistory([]);
                  setActiveScan(null);
                  setShowScanPicker(false);
                }}
                className="text-[11px] text-ink-subtle transition-colors hover:text-rose-300"
                title="Elimina tutti i contesti salvati"
              >
                Elimina tutti
              </button>
            )}
          </div>
          {scanHistory.length === 0 ? (
            <p className="text-xs italic text-ink-subtle">Nessuna scansione salvata: esegui prima una scansione.</p>
          ) : (
            scanHistory.map((scan, i) => {
              const active = effectiveScanId === scan.scan_id;
              return (
                <div
                  key={`${scan.scan_id}-${i}`}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
                    active ? "border-accent/40 bg-accent/10" : "border-line bg-surface hover:bg-raised/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScan(scan);
                      setShowScanPicker(false);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-medium text-ink">{scan.domain || scan.url}</div>
                    <div className="mt-0.5 text-ink-subtle">
                      {scan.seo_score ? `Punteggio ${scan.seo_score} · ` : ""}
                      {scan.timestamp ? new Date(scan.timestamp).toLocaleDateString("it-IT") : ""}
                    </div>
                  </button>
                  {active && <Badge tone="accent">Attiva</Badge>}
                  <button
                    type="button"
                    onClick={() => {
                      const updated = scanHistory.filter((_, idx) => idx !== i);
                      setScanHistory(updated);
                      saveScanHistory(updated);
                      if (activeScan?.scan_id === scan.scan_id) {
                        setActiveScan(null);
                        clearLastScan();
                      }
                    }}
                    className="shrink-0 rounded p-1 text-ink-subtle transition-colors hover:text-rose-300"
                    title="Elimina questo contesto"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
          {effectiveScanId && (
            <button
              type="button"
              onClick={() => {
                setActiveScan(null);
                clearLastScan();
                setShowScanPicker(false);
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-xs text-ink-muted transition-colors hover:bg-raised hover:text-rose-300"
            >
              Rimuovi contesto attivo
            </button>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 && (
          <div className="mx-auto max-w-md py-10 text-center">
            <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-raised text-accent">
              <FiMessageCircle className="h-5 w-5" />
            </span>
            <h3 className="text-base font-medium text-ink">Come posso aiutarti?</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Domande su SEO, performance e sicurezza, oppure sui risultati delle tue scansioni e sui PDF caricati.
            </p>
            {effectiveDomain && (
              <p className="mt-2 text-xs text-ink-muted">
                Ho accesso alla scansione di <span className="font-medium text-ink">{effectiveDomain}</span>.
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="rounded-full border border-line-strong px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isLast = msg.id === messages[messages.length - 1]?.id;
          return (
            <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              {msg.role === "user" ? (
                <div className="max-w-[85%] rounded-xl rounded-br-sm border border-line-strong bg-raised px-4 py-2.5">
                  <p className="whitespace-pre-wrap text-sm text-ink">{msg.content}</p>
                </div>
              ) : (
                <div className="max-w-[92%] min-w-0">
                  {msg.content ? (
                    <MarkdownBody content={msg.content} />
                  ) : (
                    <span className="inline-flex items-center gap-2 text-sm text-ink-subtle">
                      <FiLoader className="h-4 w-4 animate-spin" /> Sto pensando…
                    </span>
                  )}
                  {isStreaming && isLast && msg.content && (
                    <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-accent align-middle" />
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {uploadStatus && (
        <div
          role="status"
          className={cn("border-t px-4 py-2 text-xs", uploadStatus.ok ? "border-line bg-emerald-500/5 text-emerald-300" : "border-line bg-rose-500/5 text-rose-300")}
        >
          {uploadStatus.text}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-line p-3">
        <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-canvas p-1.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <input ref={fileInputRef} type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || isStreaming}
            className={cn(iconButton, "h-9 w-9 shrink-0")}
            title="Carica un PDF da analizzare"
          >
            {uploading ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiPaperclip className="h-4 w-4" />}
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={effectiveDomain ? `Chiedi qualcosa su ${effectiveDomain}…` : "Scrivi un messaggio…"}
            rows={1}
            aria-label="Messaggio"
            className="flex-1 resize-none overflow-hidden bg-transparent px-1 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
            disabled={isStreaming}
          />
          <button
            type="button"
            onClick={sendMessage}
            disabled={!input.trim() || isStreaming}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
            title="Invia"
          >
            {isStreaming ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiSend className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[11px] text-ink-subtle">Invio per inviare, Maiusc+Invio per andare a capo</p>
      </div>
    </div>
  );

  // Floating mode: FAB + drawer
  if (floating) {
    return (
      <>
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lg shadow-black/40 transition-colors hover:bg-accent-strong"
            title="Apri la chat"
          >
            <FiMessageCircle className="h-5 w-5" />
          </button>
        )}
        {isOpen && (
          <div className="fixed bottom-6 right-6 z-50 flex h-[600px] max-h-[80vh] w-[400px] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/50">
            {chatContent}
          </div>
        )}
      </>
    );
  }

  return <div className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface">{chatContent}</div>;
}
