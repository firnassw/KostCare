"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

export interface ChatMessage {
  id: number;
  senderRole: string;
  message: string;
  jam: string;
}

interface ChatWidgetProps {
  role: "mahasiswa" | "orang_tua";
  isOpen: boolean;
  onToggle: () => void;
  incomingSignal?: number;
}

export function ChatWidget({
  role,
  isOpen,
  onToggle,
  incomingSignal = 0,
}: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const lastSeenIdRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat?role=${role}`);
      if (!res.ok) return;
      const json = (await res.json()) as {
        status: string;
        messages?: ChatMessage[];
      };
      if (json.status === "success" && json.messages) {
        const list = json.messages;
        const latest = list[list.length - 1];
        if (latest) {
          if (
            !isOpen &&
            lastSeenIdRef.current !== null &&
            latest.id > lastSeenIdRef.current &&
            latest.senderRole !== role
          ) {
            setHasUnread(true);
          }
          if (isOpen || lastSeenIdRef.current === null) {
            lastSeenIdRef.current = latest.id;
          }
        }
        setMessages(list);
      }
    } catch {
      // ignore transient network errors
    }
  }, [isOpen, role]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages, incomingSignal]);

  useEffect(() => {
    if (isOpen) {
      setHasUnread(false);
      const latest = messages[messages.length - 1];
      if (latest) lastSeenIdRef.current = latest.id;
      if (listRef.current) {
        listRef.current.scrollTop = listRef.current.scrollHeight;
      }
    }
  }, [isOpen, messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setText("");

    try {
      const res = await fetch(`/api/chat?role=${role}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      if (res.ok) {
        await fetchMessages();
      } else {
        setText(trimmed);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={hasUnread ? "Buka obrolan keluarga, ada pesan baru" : "Buka obrolan keluarga"}
          className="fixed bottom-6 right-6 z-40 h-12 px-4 rounded-full flex items-center gap-2 text-sm font-medium bg-[var(--c-surface)] text-[var(--c-text)] border border-[var(--c-border-strong)] shadow-[var(--shadow-float)] hover:bg-[var(--c-raised)] transition-colors"
        >
          <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
          Obrolan
          {hasUnread && <span className="w-2 h-2 rounded-full bg-teal" />}
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[360px] rounded-2xl overflow-hidden border border-[var(--c-border)] bg-[var(--c-surface)] shadow-[var(--shadow-float)] kos-rise">
          <div className="flex items-center justify-between px-4 h-14 border-b border-[var(--c-border)]">
            <div className="text-[15px] font-medium">Obrolan keluarga</div>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Tutup obrolan"
              className="btn btn-ghost btn-icon w-8 h-8 -mr-1"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          <div ref={listRef} className="h-80 overflow-y-auto p-4 space-y-2">
            {messages.length === 0 ? (
              <p className="text-center text-[13px] text-[var(--c-muted)] pt-28">
                Belum ada pesan
              </p>
            ) : (
              messages.map((m) => {
                const isMe = m.senderRole === role;
                return (
                  <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] px-3.5 py-2 text-sm break-words rounded-2xl ${
                        isMe
                          ? "bg-teal text-[var(--on-accent)] rounded-br-md"
                          : "bg-[var(--c-raised)] rounded-bl-md"
                      }`}
                    >
                      <div>{m.message}</div>
                      <div className="font-mono text-[11px] opacity-70 text-right mt-0.5 tabular-nums">
                        {m.jam}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t border-[var(--c-border)] flex items-center gap-2"
          >
            <input
              type="text"
              aria-label="Pesan"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan"
              className="kos-input"
              required
            />
            <button
              type="submit"
              disabled={sending}
              aria-label="Kirim pesan"
              className="btn btn-primary btn-icon h-10 w-10 flex-shrink-0"
            >
              <Send className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
