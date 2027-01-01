"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Send,
  RefreshCw,
  AlertCircle,
  X,
} from "lucide-react";

interface ChatMessage {
  id: string;
  senderEmail: string;
  senderName: string;
  body: string;
  createdAt: string;
  isMine: boolean;
}

interface TwinChatProps {
  twinCode: string;
  partnerName: string;
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

const ICEBREAKERS = [
  "Hey Tech Twin! 👋",
  "Which section are you in?",
  "Let's meet on campus!",
];

export function TwinChat({ twinCode, partnerName }: TwinChatProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seenCount, setSeenCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  const loadMessages = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { messages: ChatMessage[] };
      setMessages(data.messages);
    } catch {
      // ignore silent polling errors
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages(true);
    const interval = setInterval(() => loadMessages(false), 4000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    if (open) {
      setSeenCount(messages.length);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 60);
    }
  }, [open, messages.length]);

  useEffect(() => {
    if (open && messages.length > prevCountRef.current) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
    prevCountRef.current = messages.length;
  }, [messages, open]);

  async function sendText(value: string) {
    const clean = value.trim();
    if (!clean || sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: ChatMessage;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to send message.");
        return;
      }
      if (data.message) {
        setMessages((prev) => {
          const next = [...prev, data.message!];
          setSeenCount(next.length);
          return next;
        });
      }
      setText("");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendText(text);
  }

  const unreadCount = open ? 0 : Math.max(0, messages.length - seenCount);

  return (
    <>
      {/* Fixed floating chat toggle button on the right side */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Tech Twin chat" : "Open Tech Twin chat"}
        className="fixed bottom-6 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#7aa2ff]/45 bg-[#0e1222]/95 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_36px_rgba(0,0,0,0.6),0_0_24px_rgba(122,162,255,0.22)] backdrop-blur-xl transition hover:scale-[1.03] hover:border-[#7aa2ff]/80 hover:bg-[#141a32] active:scale-[0.97]"
      >
        <span className="relative flex h-5 w-5 items-center justify-center">
          <MessageSquare className="h-5 w-5 text-[#7aa2ff]" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#a9edd0] animate-pulse" />
        </span>
        <span>Chat</span>
        {unreadCount > 0 && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#a9edd0] px-1.5 text-[11px] font-bold text-[#07070c]">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Slide-over full-height chat drawer on the right side */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop on mobile for easy tap-to-close */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] sm:bg-black/25"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-white/12 bg-[#090b14]/96 text-left shadow-2xl backdrop-blur-2xl sm:w-[390px]"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7aa2ff]/15 text-[#7aa2ff]">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {partnerName}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-[#9aa5c4]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#a9edd0] animate-pulse" />
                      Private Twin Chat • {twinCode}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => loadMessages(false)}
                    title="Refresh messages"
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-[#aeb7cf] transition hover:border-[#7aa2ff]/40 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close chat"
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-[#aeb7cf] transition hover:border-white/30 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Messages list */}
              <div
                ref={scrollRef}
                className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
              >
                {loading ? (
                  <div className="my-auto text-center text-xs text-[#8d97b3]">
                    Loading chat...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="my-auto flex flex-col items-center gap-3 text-center">
                    <p className="max-w-[240px] text-xs leading-relaxed text-[#9aa5c4]">
                      Say hi to your Tech Twin! Messages stay private to{" "}
                      <span className="font-semibold text-white">{twinCode}</span>.
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {ICEBREAKERS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendText(prompt)}
                          className="rounded-full border border-[#7aa2ff]/30 bg-[#7aa2ff]/10 px-3 py-1.5 text-[11px] font-medium text-[#d2e0ff] transition hover:border-[#7aa2ff]/60 hover:bg-[#7aa2ff]/20"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[82%] break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          msg.isMine
                            ? "rounded-br-sm border border-[#7aa2ff]/40 bg-[#7aa2ff]/20 text-white"
                            : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-[#eef1fa]"
                        }`}
                      >
                        {msg.body}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-[#7f8aa8]">
                        {msg.isMine ? "You" : msg.senderName.split(" ")[0]} •{" "}
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {error && (
                <div className="mx-4 mb-2 flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Message composer */}
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-white/10 bg-black/30 px-3.5 py-3"
              >
                <input
                  type="text"
                  maxLength={500}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Message ${partnerName.split(" ")[0]}...`}
                  className="glass-input flex-1 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/30"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#07070c] transition hover:bg-[#e5eeff] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
