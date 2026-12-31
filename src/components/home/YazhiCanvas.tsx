"use client";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { LOCALES, LOCALE_META, graphemes, isLocale } from "@yazhi/i18n";
import { FluidMarks } from "@/components/home/FluidMarks";
import { YazhiMark } from "@/components/ui/YazhiMark";
import { switcherText } from "@/components/ui/locale-switcher-strings";
import { parseColor } from "@/components/home/fireworks";
import { runOcean } from "@/components/home/ocean";
import { kurinjiHum, periYazh, vilYazh, wake } from "@/components/sound/yazhVoice";
import { bubbleT } from "@yazhi/bubble/locales";
import {
  HOME_COMPOSER_LABEL,
  HOME_COMPOSER_PLACEHOLDER,
  HOME_INTRO_LABEL,
  HOME_KICKER,
  HOME_MARK_LABEL,
  HOME_OPEN_CHAT,
  HOME_QUOTE,
  HOME_QUOTE_ATTRIBUTION,
  HOME_SCROLL,
  HOME_SEND,
  HOME_STATUS_LIVE,
  HOME_STATUS_OFFLINE,
  HOME_STATUS_THINKING,
  HOME_TALK_LINES,
  HOME_TALK_TITLE,
  homeReply,
  type TalkLine,
} from "@/lib/home-intro";
import {
  detectQueryLanguage,
  requestHomeHarnessReply,
  type HomeTurn,
} from "@/lib/home-harness";
import { useLocale } from "@/lib/i18n";

/** Each bubble of the mark is a yazh: small to large, the bees' Kurinji,
    the bow yazh, the great yazh (see yazhVoice). */
const VOICES = [
  { key: "kurinji", play: kurinjiHum, ms: 900 },
  { key: "vilyazh", play: vilYazh, ms: 1000 },
  { key: "periyazh", play: periYazh, ms: 1000 },
] as const;

type ReplySource = "script" | "yazhi-harness" | "offline-fallback";
type ConnectionCue = "idle" | "thinking" | "live" | "offline";

type ChatLine = {
  id: number;
  role: "mark" | "you";
  text: string;
  lang: string;
  source?: ReplySource;
};

type CurrentLine = TalkLine & {
  id: number;
  kind: "script" | "reply";
  lang: string;
  source: ReplySource;
  streaming: boolean;
};

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Counts graphemes forward — one Tamil akshara per step, never a code unit. */
function useTypedCount(total: number, speed: number, delay: number, reduced: boolean): number {
  const key = reduced ? `reduced:${total}` : `typing:${total}`;
  const [state, setState] = useState<{ key: string; count: number }>({
    key: reduced ? `reduced:${total}` : "idle",
    count: 0,
  });
  const count = state.key === key ? state.count : reduced ? total : 0;

  useEffect(() => {
    if (reduced || total === 0) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      i = Math.min(total, i + 1);
      setState({ key, count: i });
      if (i < total) timer = setTimeout(tick, speed);
    };
    timer = setTimeout(tick, delay);
    return () => clearTimeout(timer);
  }, [key, total, speed, delay, reduced]);

  return count;
}

/** The home experience: a deep-ocean background painted by Blood (ocean.ts)
    with two scroll stages on top.

    Intro starts with the Puranaanooru line, typed akshara by akshara, over
    the three fluid marks; a scroll cue leads down.
    Talk brings the same marks back as welcoming voices: they type their
    peaceful Tamil greeting one turn at a time, then answer visitors through
    `yazhi-harness` in Agam mode with an honest local fallback when offline. */
export function YazhiCanvas() {
  const { locale, setLocale } = useLocale();
  const voiceLabels = useMemo(() => VOICES.map((v) => bubbleT(`bubble.sound.${v.key}`, locale)), [locale]);
  const experienceRef = useRef<HTMLElement>(null);
  const sea = useRef<HTMLCanvasElement>(null);
  const talkRef = useRef<HTMLElement>(null);
  const dialogueRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const composingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  // intro quote typing
  const reduced = useReducedMotion();
  const quoteChars = useMemo(() => graphemes(HOME_QUOTE), []);
  const quoteCount = useTypedCount(quoteChars.length, 84, 550, reduced);
  const quoteDone = quoteCount >= quoteChars.length;

  // talk stage
  const [talkSeen, setTalkSeen] = useState(false);
  const [speaker, setSpeaker] = useState<number | null>(null);
  const [thinking, setThinking] = useState(false);
  const [connectionCue, setConnectionCue] = useState<ConnectionCue>("idle");
  const [history, setHistory] = useState<ChatLine[]>([]);
  const [current, setCurrent] = useState<CurrentLine | null>(null);
  const [queueIndex, setQueueIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [typed, setTyped] = useState<{ id: number; count: number }>({ id: -1, count: 0 });

  const currentChars = useMemo(() => (current ? graphemes(current.text) : []), [current]);
  const currentId = current?.id ?? null;
  const currentKind = current?.kind ?? null;
  const currentStreaming = current?.streaming ?? false;
  const currentTotal = currentChars.length;

  const shown =
    current === null
      ? 0
      : reduced
        ? currentTotal
        : typed.id === current.id
          ? Math.min(typed.count, currentTotal)
          : 0;
  const typing = current !== null && (currentStreaming || shown < currentTotal);
  const busy = thinking || current !== null || !talkSeen || queueIndex < HOME_TALK_LINES.length;

  // abort any in-flight yazhi-harness call cleanly on unmount
  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  // scroll depth: 0 at Intro, 1 at Talk — darkens the ocean and wakes the bubbles
  useEffect(() => {
    const root = experienceRef.current;
    if (!root) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 1;
      const progress = Math.min(1, Math.max(0, window.scrollY / vh));
      root.style.setProperty("--home-depth", progress.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!sea.current) return;
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => parseColor(css.getPropertyValue(name));
    return runOcean(
      sea.current,
      {
        deep: token("--ocean-deep"),
        mid: token("--ocean-mid"),
        shallow: token("--ocean-shallow"),
        accent: token("--neytal"),
      },
      { reducedMotion: reduced },
    );
  }, [reduced]);

  useEffect(() => {
    const el = talkRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const fallback = setTimeout(() => setTalkSeen(true), 0);
      return () => clearTimeout(fallback);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setTalkSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // start the next scripted turn when the stage is free
  useEffect(() => {
    if (!talkSeen || thinking || current || queueIndex >= HOME_TALK_LINES.length) return;
    const line = HOME_TALK_LINES[queueIndex];
    const id = nextId.current++;
    const start = setTimeout(() => {
      setCurrent({
        id,
        kind: "script",
        lang: "ta",
        source: "script",
        streaming: false,
        ...line,
      });
      setSpeaker(line.speaker);
    }, 0);
    return () => clearTimeout(start);
  }, [talkSeen, thinking, current, queueIndex]);

  // advance typed akshara count peacefully without restarting on streamed deltas
  useEffect(() => {
    if (currentId === null || reduced) return;
    if (shown >= currentTotal) return;
    const pace = currentKind === "script" ? 50 : 34;
    const initialPause = currentKind === "script" ? 380 : currentStreaming ? 120 : 340;
    const wait = shown === 0 ? initialPause : pace;
    const timer = setTimeout(() => {
      setTyped((prev) => ({
        id: currentId,
        count: prev.id === currentId ? Math.min(currentTotal, prev.count + 1) : 1,
      }));
    }, wait);
    return () => clearTimeout(timer);
  }, [currentId, currentKind, currentStreaming, currentTotal, shown, reduced]);

  // finish the turn after streaming ends and the last akshara lands
  useEffect(() => {
    if (!current || current.streaming || shown < currentTotal) return;
    const pause = reduced ? 0 : current.kind === "script" ? 720 : 520;
    const done = setTimeout(() => {
      const finished = current;
      setHistory((h) => [
        ...h,
        {
          id: finished.id,
          role: "mark",
          text: finished.text,
          lang: finished.lang,
          source: finished.source,
        },
      ]);
      setSpeaker(null);
      setCurrent(null);
      if (finished.kind === "script") setQueueIndex((i) => i + 1);
    }, pause);
    return () => clearTimeout(done);
  }, [current, currentTotal, shown, reduced]);

  // keep the newest line in view
  useEffect(() => {
    const el = dialogueRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [history.length, thinking, current, shown, reduced]);

  const sound = async (i: number) => {
    // the AudioContext must be made inside this press, or the browser blocks it
    if (!(await wake())) return;
    VOICES[i].play();
  };

  const scrollToTalk = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    talkRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy || composingRef.current) return;

    setDraft("");
    const userContract = detectQueryLanguage(text, locale);
    const userLine: ChatLine = {
      id: nextId.current++,
      role: "you",
      text,
      lang: userContract.scriptLanguage,
    };
    const priorTurns: HomeTurn[] = history
      .filter((line) => line.text.trim().length > 0)
      .map((line) => ({
        role: line.role === "you" ? "user" : "assistant",
        content: line.text,
      }));

    setHistory((h) => [...h, userLine]);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setThinking(true);
    setConnectionCue("thinking");
    setSpeaker(1);

    let streamLineId: number | null = null;
    try {
      const result = await requestHomeHarnessReply(text, {
        history: priorTurns,
        preferredLanguage: locale,
        signal: controller.signal,
        onDelta: (_delta, accumulated) => {
          if (controller.signal.aborted || !accumulated.trim()) return;
          if (streamLineId === null) {
            streamLineId = nextId.current++;
            setThinking(false);
            setConnectionCue("live");
          }
          const activeId = streamLineId;
          setCurrent({
            id: activeId,
            kind: "reply",
            speaker: 1,
            emotion: "calm",
            text: accumulated,
            lang: userContract.answerLanguage.code,
            source: "yazhi-harness",
            streaming: true,
          });
        },
      });

      if (controller.signal.aborted) return;

      setThinking(false);
      if (result.source === "yazhi-harness") {
        setConnectionCue("live");
        setSpeaker(1);
        setCurrent({
          id: streamLineId ?? nextId.current++,
          kind: "reply",
          speaker: 1,
          emotion: "calm",
          text: result.text,
          lang: result.contract.answerLanguage.code,
          source: "yazhi-harness",
          streaming: false,
        });
      } else {
        setConnectionCue("offline");
        setSpeaker(result.reply.speaker);
        setCurrent({
          id: nextId.current++,
          kind: "reply",
          lang: "ta",
          source: "offline-fallback",
          streaming: false,
          ...result.reply,
        });
      }
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
        return;
      }
      const fallback = homeReply(text);
      setThinking(false);
      setConnectionCue("offline");
      setSpeaker(fallback.speaker);
      setCurrent({
        id: nextId.current++,
        kind: "reply",
        lang: "ta",
        source: "offline-fallback",
        streaming: false,
        ...fallback,
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Tamil keyboards confirm letters with Enter; never send half a word.
    if (e.key === "Enter" && (e.nativeEvent.isComposing || composingRef.current)) {
      e.preventDefault();
    }
  };

  const statusText =
    connectionCue === "thinking"
      ? HOME_STATUS_THINKING
      : connectionCue === "live"
        ? HOME_STATUS_LIVE
        : connectionCue === "offline"
          ? HOME_STATUS_OFFLINE
          : null;

  return (
    <main ref={experienceRef} className="home-experience">
      <canvas ref={sea} className="home-ocean" aria-hidden="true" />
      <div className="home-depth" aria-hidden="true" />
      <div className="home-bubbles" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <header className={`home-nav${talkSeen ? " is-visible" : ""}`}>
        <Link href="/" className="home-nav__brand" aria-label={HOME_MARK_LABEL}>
          <YazhiMark size={28} />
          <span lang="ta">யாழி</span>
        </Link>
        <Link href="/chat" className="home-nav__link" lang="ta">
          {HOME_OPEN_CHAT}
        </Link>
      </header>
      <div className={`home-lang${talkSeen ? " is-visible" : ""}`}>
        <label className="sr-only" htmlFor="home-lang-select" lang={locale}>
          {switcherText("locale.regionLabel", locale)}
        </label>
        <select
          id="home-lang-select"
          className="home-lang__select"
          value={locale}
          onChange={(e) => {
            if (isLocale(e.target.value)) setLocale(e.target.value);
          }}
          aria-label={switcherText("locale.regionLabel", locale)}
        >
          {LOCALES.map((option) => (
            <option key={option} value={option} lang={option}>
              {LOCALE_META[option].nativeName}
            </option>
          ))}
        </select>
        <svg className="home-lang__caret" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </div>

      <section className="home-intro" aria-labelledby="home-quote">
        <div className="home-intro__marks">
          <FluidMarks
            variant="intro"
            speaker={typing || thinking ? speaker : null}
            thinking={thinking}
            labels={voiceLabels}
            markLabel={HOME_MARK_LABEL}
            onBubble={(i) => void sound(i)}
          />
        </div>
        <p className="home-kicker">
          <span className="home-kicker__ta" lang="ta">{HOME_KICKER}</span>
          <span className="home-kicker__en" lang="en">{HOME_INTRO_LABEL}</span>
        </p>
        <h1 id="home-quote" className="home-quote" lang="ta" aria-label={HOME_QUOTE}>
          <span aria-hidden="true">{quoteChars.slice(0, quoteCount).join("")}</span>
          {!quoteDone && <span className="home-cursor" aria-hidden="true" />}
        </h1>
        <p className={`home-quote-attr${quoteDone ? " is-visible" : ""}`} lang="ta">
          — {HOME_QUOTE_ATTRIBUTION}
        </p>
        <a className="home-scroll-cue" href="#talk" onClick={scrollToTalk}>
          <span lang="ta">{HOME_SCROLL}</span>
          <span className="home-scroll-cue__arrows" aria-hidden="true">
            <svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7" /></svg>
            <svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7" /></svg>
          </span>
        </a>
      </section>

      <section
        id="talk"
        ref={talkRef}
        className={`home-talk${talkSeen ? " is-ready" : ""}`}
        aria-labelledby="talk-title"
      >
        <h2 id="talk-title" className="sr-only" lang="ta">{HOME_TALK_TITLE}</h2>
        <FluidMarks
          variant="talk"
          speaker={typing || thinking ? speaker : null}
          thinking={thinking}
          labels={voiceLabels}
          markLabel={HOME_MARK_LABEL}
          onBubble={(i) => void sound(i)}
        />
        <div
          ref={dialogueRef}
          className="home-dialogue"
          role="log"
          aria-live="polite"
          aria-label={HOME_TALK_TITLE}
        >
          {history.map((line) => (
            <p
              key={line.id}
              className={`home-line home-line--${line.role}`}
              lang={line.lang}
            >
              {line.text}
            </p>
          ))}
          {thinking && !current && (
            <p className="home-line home-line--mark home-line--thinking" lang="ta">
              {HOME_STATUS_THINKING}
            </p>
          )}
          {current && (
            <p className="home-line home-line--mark" lang={current.lang}>
              {currentChars.slice(0, shown).join("")}
              <span className="home-cursor" aria-hidden="true" />
            </p>
          )}
        </div>
        <form className="home-composer" onSubmit={(e) => void submit(e)}>
          <label className="sr-only" htmlFor="home-composer-input" lang="ta">
            {HOME_COMPOSER_LABEL}
          </label>
          <input
            id="home-composer-input"
            lang="ta"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onInputKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            placeholder={HOME_COMPOSER_PLACEHOLDER}
            autoComplete="off"
            enterKeyHint="send"
            aria-busy={busy}
          />
          <button
            type="submit"
            className="home-composer__send"
            disabled={busy || !draft.trim()}
            aria-label={HOME_SEND}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
        <div className="home-talk-footer">
          {statusText && (
            <p
              className={`home-status home-status--${connectionCue}`}
              role="status"
              aria-live="polite"
              lang="ta"
            >
              <span className="home-status__dot" aria-hidden="true" />
              <span>{statusText}</span>
            </p>
          )}
          <Link href="/chat" className="home-full-chat" lang="ta">
            {HOME_OPEN_CHAT} →
          </Link>
        </div>
      </section>
    </main>
  );
}
