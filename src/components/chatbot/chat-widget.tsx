"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/features/analytics/client";
type Message = {
  id: string;
  from: "user" | "bot";
  text: string;
  suggestions?: string[];
};
const messagesKey = "twinkle-heart:chatbot-messages";
const sessionKey = "twinkle-heart:chatbot-session";
const maximumStoredMessages = 50;
const maximumVisibleMessages = 20;
const minimumThinkingMs = 1_000;
const suggestedQuestions = [
  "Phí giao hàng là bao nhiêu?",
  "Shop hỗ trợ thanh toán thế nào?",
  "Shop có nhận làm theo yêu cầu không?",
];

function readSessionId() {
  if (typeof window === "undefined") return crypto.randomUUID();
  const current = sessionStorage.getItem(sessionKey);
  if (current) return current;
  const created = crypto.randomUUID();
  sessionStorage.setItem(sessionKey, created);
  return created;
}

function readMessages(): Message[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(sessionStorage.getItem(messagesKey) ?? "[]");
    return Array.isArray(value)
      ? value
          .filter(
            (item): item is Message =>
              typeof item?.id === "string" &&
              (item?.from === "user" || item?.from === "bot") &&
              typeof item?.text === "string" &&
              (item?.suggestions === undefined ||
                (Array.isArray(item.suggestions) &&
                  item.suggestions.every(
                    (suggestion: unknown) => typeof suggestion === "string",
                  ))),
          )
          .slice(-maximumStoredMessages)
      : [];
  } catch {
    return [];
  }
}

export function ChatWidget() {
  const pagePath = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(readMessages);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [failedQuestion, setFailedQuestion] = useState<string>();
  const [sessionId] = useState(readSessionId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const visibleMessages = messages.slice(-maximumVisibleMessages);
  const hiddenMessageCount = messages.length - visibleMessages.length;

  useEffect(() => {
    sessionStorage.setItem(
      messagesKey,
      JSON.stringify(messages.slice(-maximumStoredMessages)),
    );
  }, [messages]);

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, open, sending]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;
    await send(text);
  }

  async function send(text: string, appendUser = true) {
    trackEvent("chatbot_question_submitted");
    setFailedQuestion(undefined);
    if (appendUser)
      setMessages((value) =>
        [
          ...value,
          { id: crypto.randomUUID(), from: "user" as const, text },
        ].slice(-maximumStoredMessages),
      );
    setQuestion("");
    setSending(true);
    const minimumThinking = new Promise<void>((resolve) =>
      window.setTimeout(resolve, minimumThinkingMs),
    );
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4_000);
    try {
      const response = await fetch("/api/chatbot/query", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text, sessionId, pagePath }),
        signal: controller.signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message);
      await minimumThinking;
      setMessages((value) =>
        [
          ...value,
          {
            id: crypto.randomUUID(),
            from: "bot" as const,
            text: body.data.answer,
            suggestions: Array.isArray(body.data.suggestions)
              ? body.data.suggestions.slice(0, 5)
              : undefined,
          },
        ].slice(-maximumStoredMessages),
      );
    } catch {
      await minimumThinking;
      setFailedQuestion(text);
      setMessages((value) =>
        [
          ...value,
          {
            id: crypto.randomUUID(),
            from: "bot" as const,
            text: "Mình đang gặp lỗi kết nối. Bạn thử gửi lại nhé.",
          },
        ].slice(-maximumStoredMessages),
      );
    } finally {
      window.clearTimeout(timeout);
      setSending(false);
    }
  }
  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <section
          aria-label="Trợ lý Twinkle Heart"
          className="mb-3 flex h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-pink-200 bg-white shadow-2xl"
        >
          <header className="bg-[var(--pink-dark)] p-4 font-bold text-white">
            Trợ lý Twinkle Heart
          </header>
          <div
            className="flex-1 space-y-3 overflow-y-auto p-4"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-stone-600">
                  Hỏi mình về giao hàng, thanh toán hoặc sản phẩm nhé!
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  aria-label="Câu hỏi gợi ý"
                >
                  {suggestedQuestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={sending}
                      className="rounded-full border border-pink-200 bg-pink-50 px-3 py-2 text-left text-xs font-semibold text-[var(--pink-dark)] transition hover:border-[var(--pink-dark)] hover:bg-pink-100 disabled:opacity-50"
                      onClick={() => void send(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {hiddenMessageCount > 0 && (
              <p className="text-center text-xs text-stone-500">
                Đang hiển thị 20 tin nhắn gần nhất.
              </p>
            )}
            {visibleMessages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[88%] rounded-2xl p-3 text-sm ${message.from === "user" ? "ml-auto bg-pink-100" : "bg-stone-100"}`}
              >
                <p>{message.text}</p>
                {message.from === "bot" &&
                  Boolean(message.suggestions?.length) && (
                    <div className="mt-3 flex flex-col gap-2">
                      {message.suggestions?.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          disabled={sending}
                          className="rounded-xl border border-pink-200 bg-white px-3 py-2 text-left text-xs font-semibold text-[var(--pink-dark)] transition hover:border-[var(--pink-dark)] hover:bg-pink-50 disabled:opacity-50"
                          onClick={() => void send(suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}
            {sending && (
              <div
                aria-label="Trợ lý đang suy nghĩ"
                className="flex w-fit items-center gap-1 rounded-2xl bg-stone-100 px-4 py-3"
              >
                <span className="sr-only">Đang suy nghĩ…</span>
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    aria-hidden="true"
                    className="h-2 w-2 animate-pulse rounded-full bg-stone-400"
                  />
                ))}
              </div>
            )}
            {failedQuestion && !sending && (
              <button
                type="button"
                className="text-sm font-bold text-[var(--pink-dark)] underline"
                onClick={() => void send(failedQuestion, false)}
              >
                Thử gửi lại
              </button>
            )}
            <div ref={messagesEndRef} />
          </div>
          <form
            onSubmit={submit}
            className="flex gap-2 border-t border-pink-100 p-3"
          >
            <input
              aria-label="Câu hỏi"
              className="form-input"
              maxLength={500}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
            <button className="button-primary rounded-full" disabled={sending}>
              Gửi
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        aria-expanded={open}
        className="button-primary ml-auto flex h-14 w-14 rounded-full text-xl shadow-lg"
        onClick={() =>
          setOpen((value) => {
            const next = !value;
            if (next) trackEvent("chatbot_opened");
            return next;
          })
        }
      >
        {open ? "×" : "💬"}
        <span className="sr-only">{open ? "Đóng trợ lý" : "Mở trợ lý"}</span>
      </button>
    </div>
  );
}
