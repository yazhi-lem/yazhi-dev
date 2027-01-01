"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import { Bubble, BubbleContent, Message, MessageContent, TypingDots } from "@yazhi/bubble/ui";
import { parseColor } from "@/components/home/fireworks";
import { runOcean } from "@/components/home/ocean";
import { YazhiMark } from "@/components/ui/YazhiMark";
import { AGENTS, getAgent } from "@/lib/chat/agents";
import { streamReply } from "@/lib/chat/stream";
import type { Message as ChatTurn } from "@/lib/chat/types";
import { useChatStore } from "@/lib/chat/useChatStore";
import { useLocale, useUiT } from "@/lib/i18n";
import { Markdown } from "./Markdown";

let counter = 0;
const uid = () => `m-${Date.now().toString(36)}-${(counter += 1).toString(36)}`;
const clock = () => Date.now();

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

/** Yazhi Chat: bubbles over the Blood ocean, and one box to write in.
    Replies stream from yazhi-api through /api/chat, or from a model on this
    device when offline. Threads stay in the browser's storage. */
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
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);

  const agent = getAgent(activeSession?.agentId ?? "") ?? AGENTS[0];
  const name = locale === "ta" ? agent.taName : agent.name;
  const messages: ChatTurn[] = activeSession?.messages ?? [
    { id: "greeting", role: "assistant", content: agent.greeting, createdAt: 0 },
  ];

  // keep the newest words in view while a reply streams
  const last = messages[messages.length - 1].content;
  useEffect(() => {
    if (messages.length > 1) end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, last]);

  const send = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || streaming) return;
    if (override === undefined) setDraft("");
    // transcribe an English/Tanglish prompt into Tamil before it is stored/sent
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
        // translation unavailable — send the original; server/harness still replies in Tamil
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
    store.reset();
    input.current?.focus();
  };

  return (
    <main className="home-experience yz-chat">
      <canvas ref={sea} className="home-ocean" aria-hidden="true" />
      <header className="yz-chat__bar">
        <Link href="/" className="yz-chat__pill" aria-label={t("chat.homeLabel")}>
          <YazhiMark size={24} />
          <span lang="ta">யாழி</span>
        </Link>
        <button type="button" className="yz-chat__pill" onClick={newThread}>
          {t("chat.newThread")}
        </button>
      </header>
      <h1 className="sr-only">{t("chat.pageTitle", { agent: name })}</h1>

      <div className="yz-chat__thread" role="log" aria-label={t("chat.messages")} aria-busy={streaming}>
        {messages.map((m) => {
          const align = m.role === "user" ? "end" : "start";
          return (
            <Message key={m.id} align={align}>
              <MessageContent>
                <span className="sr-only">{m.role === "user" ? t("chat.you") : `${name}:`} </span>
                <Bubble align={align}>
                  <BubbleContent>
                    {m.role === "user" ? (
                      m.content
                    ) : m.content ? (
                      <Markdown>{m.content}</Markdown>
                    ) : (
                      <TypingDots label={t("chat.agentIsThinking", { agent: name })} />
                    )}
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          );
        })}
        <div ref={end} className="yz-chat__end" />
      </div>

      <form className="yz-chat__composer" onSubmit={submit}>
        <textarea
          ref={input}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          aria-label={t("chat.placeholder", { agent: name })}
          placeholder={t("chat.placeholder", { agent: name })}
        />
        {streaming ? (
          <button type="button" className="yz-chat__send" onClick={() => abort.current?.abort()} aria-label={t("chat.stopReply")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
          </button>
        ) : (
          <button type="submit" className="yz-chat__send" disabled={!draft.trim()} aria-label={t("chat.send")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" /></svg>
          </button>
        )}
      </form>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
    </main>
  );
}
