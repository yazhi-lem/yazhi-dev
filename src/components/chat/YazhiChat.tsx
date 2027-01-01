"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import { parseColor } from "@/components/home/fireworks";
import { runOcean } from "@/components/home/ocean";
import { AGENTS, getAgent } from "@/lib/chat/agents";
import { streamReply } from "@/lib/chat/stream";
import type { Message as ChatTurn } from "@/lib/chat/types";
import { useChatStore } from "@/lib/chat/useChatStore";
import { useLocale, useUiT } from "@/lib/i18n";
import { YazhiMark } from "@/components/ui/YazhiMark";
import { Markdown } from "./Markdown";

let counter = 0;
const uid = () => `m-${Date.now().toString(36)}-${(counter += 1).toString(36)}`;
const clock = () => Date.now();

const SUGGESTIONS = [
  '"யாதும் ஊரே" பாடலின் ஆழம் என்ன?',
  "யாழி எதற்காக உருவாக்கப்பட்டது?",
  "இன்றைக்கு ஏற்ற ஒரு சங்கப் பாடல் கூறுங்கள்.",
  "நல்ல தமிழில் ஒரு சிறு மடல் எழுத உதவுங்கள்.",
];

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Paints the Blood ocean behind the page; the CSS gradient is the fallback. */
function useOcean() {
  const sea = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!sea.current) return;
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => parseColor(css.getPropertyValue(name));
    return runOcean(
      sea.current,
      { deep: token("--ocean-deep"), mid: token("--ocean-mid"), shallow: token("--ocean-shallow"), accent: token("--neytal") },
      { reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches },
    );
  }, []);
  return sea;
}

/** The greeting saved in chats from before /chat dropped the Pulavar name
    (packages/bubble agents, id "pulavar"). Only this exact text is shown as
    the current welcome; replies that mention Pulavar are left alone. */
const OLD_PULAVAR_GREETING =
  "வணக்கம். நான் புலவர். தமிழ் இலக்கியம், இலக்கணம், சொற்பொருள், வழக்கு — எதைக் கேட்டாலும் சான்றோடு சொல்வேன்; சான்று இல்லையென்றால் “தெரியவில்லை” என்பேன்.\n\nHello, I'm Pulavar. Ask me about Tamil literature, grammar, meaning and usage. I answer with a source, or I tell you I don't know.";

function isOldPulavarGreeting(content: string): boolean {
  return content.trim() === OLD_PULAVAR_GREETING;
}

/** Yazhi Chat: a focused two-pane workspace over the Blood ocean —
    persistent local threads on the left, a calm live conversation on the right. */
export function YazhiChat() {
  const t = useUiT();
  const { locale } = useLocale();
  const store = useChatStore();
  const { activeSession } = store;
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const sea = useOcean();

  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);

  const baseAgent = getAgent(activeSession?.agentId ?? "") ?? AGENTS[0];
  const name = locale === "ta" ? "யாழி" : "Yazhi";
  const welcome =
    locale === "ta"
      ? "வணக்கம், அன்புடன் வாருங்கள். நான் யாழி; உங்களுடன் இயல்பாக உரையாட இங்கே இருக்கிறேன். தமிழ், தமிங்கிலம், ஆங்கிலம் என எதிலும் எதைப் பற்றியும் தயங்காமல் வினவுங்கள்."
      : "Hello, welcome with love. I'm Yazhi — here to talk with you naturally. Ask me anything, in Tamil, Tanglish or English, without hesitation.";
  const placeholder =
    locale === "ta"
      ? "தமிழ், தமிங்கிலம், ஆங்கிலம் — எதிலும் வினவுங்கள்…"
      : t("chat.placeholder", { agent: name });
  const agent = { ...baseAgent, name: "Yazhi", taName: "யாழி", greeting: welcome };
  const messages: ChatTurn[] = activeSession?.messages ?? [
    { id: "greeting", role: "assistant", content: welcome, createdAt: 0 },
  ];
  const hasUserMessage = messages.some((m) => m.role === "user");

  // keep the newest words in view while a reply streams
  const last = messages[messages.length - 1].content;
  useEffect(() => {
    if (messages.length > 1) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, last]);

  const formatTime = (ts: number) => {
    if (!ts) return "";
    try {
      return new Intl.DateTimeFormat(locale === "ta" ? "ta-IN" : locale === "hi" ? "hi-IN" : "en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(ts));
    } catch {
      return "";
    }
  };

  const send = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || streaming) return;
    if (override === undefined) setDraft("");
    let tamilText = text;
    if (/[A-Za-z]/.test(text)) {
      try {
        const tr = await fetch("/api/yazhi/tamil", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (tr.ok) {
          const data = (await tr.json()) as { text?: string };
          if (data.text?.trim()) tamilText = data.text.trim();
        }
      } catch {
        // translation unavailable — send the original; harness still replies in Tamil
      }
    }
    const session = override !== undefined ? store.createSession(agent) : activeSession ?? store.createSession(agent);
    const now = clock();
    const runtime = online ? "cloud" : "device";
    const user: ChatTurn = { id: uid(), role: "user", content: tamilText, createdAt: now };
    const reply: ChatTurn = { id: uid(), role: "assistant", content: "", createdAt: now + 1, via: runtime };
    store.addMessage(session.id, user);
    store.addMessage(session.id, reply);

    const controller = new AbortController();
    abort.current = controller;
    setStreaming(true);
    setSidebarOpen(false);
    let acc = "";
    try {
      await streamReply({
        agent,
        history: [...session.messages, user],
        runtime,
        signal: controller.signal,
        onText: (chunk) => {
          acc += chunk;
          store.setMessageContent(session.id, reply.id, acc);
        },
      });
      if (!acc) store.setMessageContent(session.id, reply.id, "_No reply came back._");
      setAnnounce(acc ? `${agent.name}: ${acc}` : `${agent.name} sent no reply.`);
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        if (!acc) store.setMessageContent(session.id, reply.id, "_Stopped._");
      } else {
        const msg = (err as Error).message;
        store.setMessageContent(session.id, reply.id, `**Couldn't reach ${agent.name}.** ${msg}`);
        setAnnounce(`Error: ${msg}`);
      }
    } finally {
      setStreaming(false);
      abort.current = null;
    }
  };

  // a question handed off from the home composer (?q=…) is sent once here
  const queryHandled = useRef(false);
  useEffect(() => {
    if (!store.loaded || queryHandled.current) return;
    const q = new URLSearchParams(window.location.search).get("q");
    if (!q || !q.trim()) return;
    queryHandled.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete("q");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    const timer = setTimeout(() => void send(q), 0);
    return () => clearTimeout(timer);
    // send closes over the current store/agent; the guard keeps this one-shot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.loaded]);

  // auto-grow the composer textarea
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draft]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send();
  };

  // Tamil keyboards confirm letters with Enter; never send half a word.
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      void send();
    }
  };

  const newThread = () => {
    abort.current?.abort();
    store.createSession(agent);
    setSidebarOpen(false);
    setTimeout(() => input.current?.focus(), 0);
  };

  const copyMessage = async (m: ChatTurn) => {
    try {
      await navigator.clipboard.writeText(m.content);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId((id) => (id === m.id ? null : id)), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const sessions = store.sessions;

  return (
    <main className="home-experience yz-chat">
      <canvas ref={sea} className="home-ocean" aria-hidden="true" />
      <div className="yz-chat__shell">
        {sidebarOpen && (
          <button
            type="button"
            className="yz-chat__overlay"
            aria-label={t("chat.closePanel")}
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside className={`yz-chat__sidebar${sidebarOpen ? " is-open" : ""}`}>
          <Link href="/" className="yz-chat__brand" aria-label={t("chat.homeLabel")}>
            <span className="yz-chat__brand-mark">
              <YazhiMark size={26} />
            </span>
            <span className="yz-chat__brand-text">
              <strong lang="ta">{t("chat.brand")}</strong>
              <span>{t("chat.brandSuffix")}</span>
            </span>
          </Link>

          <button type="button" className="yz-chat__new" onClick={newThread}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {t("chat.newThread")}
          </button>

          <div className="yz-chat__threads-head">
            <span>{t("chat.threads")}</span>
            <span className="yz-chat__count">{sessions.length}</span>
          </div>
          <div className="yz-chat__threads">
            {sessions.length === 0 ? (
              <p className="yz-chat__threads-empty">{t("chat.noThreads")}</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`yz-chat__thread-item${s.id === store.activeId ? " is-active" : ""}`}
                >
                  <button
                    type="button"
                    className="yz-chat__thread-select"
                    onClick={() => {
                      store.selectSession(s.id);
                      setSidebarOpen(false);
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
                    </svg>
                    <span className="yz-chat__thread-title">{s.title}</span>
                  </button>
                  <button
                    type="button"
                    className="yz-chat__thread-delete"
                    aria-label={t("chat.deleteThread", { title: s.title })}
                    onClick={(e) => {
                      e.stopPropagation();
                      store.deleteSession(s.id);
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="yz-chat__sidebar-foot">
            <span className="yz-chat__agent-avatar">
              <YazhiMark size={22} />
            </span>
            <span className="yz-chat__agent-meta">
              <strong>{name}</strong>
              <span>
                <span className={`yz-chat__dot${online ? "" : " is-offline"}`} aria-hidden="true" />
                {online ? (locale === "ta" ? "இணைப்பில் · தமிழ்" : "Connected · Tamil") : t("chat.offlineSuffix")}
              </span>
            </span>
          </div>
        </aside>

        <section className="yz-chat__main">
          <header className="yz-chat__topbar">
            <button
              type="button"
              className="yz-chat__menu-btn"
              aria-label={t("chat.threads")}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <div className="yz-chat__heading">
              <span className="yz-chat__heading-mark">
                <YazhiMark size={26} />
              </span>
              <div>
                <h1>{name}</h1>
                <span className="yz-chat__subhead">
                  <span className={`yz-chat__dot${online ? "" : " is-offline"}`} aria-hidden="true" />
                  {online ? "யாழி • இணைப்பில் • தமிழ்" : t("chat.offlineSuffix")}
                </span>
              </div>
            </div>
            <div className="yz-chat__top-actions">
              <Link href="/" className="yz-chat__ghost-btn">
                {t("chat.homeLabel").split("—")[0].trim()}
              </Link>
              <button type="button" className="yz-chat__ghost-btn yz-chat__ghost-btn--icon" onClick={newThread} aria-label={t("chat.newThread")} title={t("chat.newThread")}>
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
            </div>
          </header>

          <div className="yz-chat__thread" role="log" aria-label={t("chat.messages")} aria-busy={streaming}>
            {!hasUserMessage && (
              <section className="yz-chat__welcome" aria-label={t("chat.welcomeStarts")}>
                <div className="yz-chat__welcome-mark">
                  <YazhiMark size={38} />
                </div>
                <h2>யாழி உரையாடல்</h2>
                <p>{welcome}</p>
                <div className="yz-chat__suggestions">
                  {SUGGESTIONS.map((q) => (
                    <button key={q} type="button" className="yz-chat__suggestion" onClick={() => void send(q)}>
                      <span lang="ta">{q}</span>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {messages.map((m) => {
              const isUser = m.role === "user";
              const isInitialGreeting = !isUser && m.id === "greeting";
              if (isInitialGreeting && !hasUserMessage) return null;
              const displayContent =
                !isUser && isOldPulavarGreeting(m.content) ? welcome : m.content;
              return (
                <article key={m.id} className={`yz-chat__msg${isUser ? " is-user" : " is-agent"}`}>
                  <span className="yz-chat__msg-avatar" aria-hidden="true">
                    {isUser ? (
                      <svg viewBox="0 0 20 20" width="18" height="18">
                        <circle cx="10" cy="6.5" r="3.2" fill="currentColor" />
                        <path d="M3.8 17c.5-3.4 3-5 6.2-5s5.7 1.6 6.2 5" fill="currentColor" />
                      </svg>
                    ) : (
                      <YazhiMark size={20} />
                    )}
                  </span>
                  <div className="yz-chat__msg-body">
                    <div className="yz-chat__msg-meta">
                      <strong>{isUser ? "User" : name}</strong>
                      <time>{formatTime(m.createdAt)}</time>
                      {!isUser && displayContent && !streaming && (
                        <button
                          type="button"
                          className="yz-chat__copy"
                          onClick={() => void copyMessage(m)}
                          aria-label={t("chat.copy")}
                        >
                          {copiedId === m.id ? t("chat.copied") : t("chat.copy")}
                        </button>
                      )}
                    </div>
                    <div className={`yz-chat__bubble${isUser ? " yz-chat__bubble--user" : ""}`}>
                      {isUser ? (
                        <p>{m.content}</p>
                      ) : displayContent ? (
                        <Markdown>{displayContent}</Markdown>
                      ) : (
                        <span className="yz-chat__typing" aria-label={t("chat.agentIsThinking", { agent: name })}>
                          <i /><i /><i />
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            <div ref={end} className="yz-chat__end" />
          </div>

          <div className="yz-chat__composer-wrap">
            <form className="yz-chat__composer" onSubmit={submit}>
              <label htmlFor="yz-chat-input" className="sr-only">
                {t("chat.composerLabel")}
              </label>
              <textarea
                id="yz-chat-input"
                ref={input}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKey}
                aria-label={placeholder}
                placeholder={placeholder}
                lang="ta"
              />
              {streaming ? (
                <button type="button" className="yz-chat__send yz-chat__send--stop" onClick={() => abort.current?.abort()} aria-label={t("chat.stopReply")}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /></svg>
                </button>
              ) : (
                <button type="submit" className="yz-chat__send" disabled={!draft.trim()} aria-label={t("chat.send")}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
                  </svg>
                </button>
              )}
            </form>
            <p className="yz-chat__hint">{t("chat.hintEnter")}</p>
          </div>
        </section>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </main>
  );
}
