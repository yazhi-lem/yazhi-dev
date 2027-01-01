"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { YazhiMark } from "@/components/ui/YazhiMark";
import { FluidMarks } from "@/components/home/FluidMarks";
import { switcherText } from "@/components/ui/locale-switcher-strings";
import { parseColor } from "@/components/home/fireworks";
import { runOcean } from "@/components/home/ocean";
import {
  HOME_COMPOSER_LABEL,
  HOME_COMPOSER_PLACEHOLDER,
  HOME_MARK_LABEL,
  HOME_QUOTE,
  HOME_QUOTE_ATTRIBUTION,
  HOME_SCROLL,
  HOME_SEND,
  HOME_TALK_LINES,
  HOME_TALK_TITLE,
  type TalkLine,
} from "@/lib/home-intro";
import { useLocale } from "@/lib/i18n";

type ChatLine = { id: number; role: "mark" | "you"; text: string };
type CurrentLine = TalkLine & { id: number; kind: "script" | "reply" };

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
    Talk brings the same marks back as feeling characters: they type their
    Tamil greeting one turn at a time, then wait behind a long pill composer
    to type a question. Each bubble still sounds its yazh when tapped. */
export function YazhiCanvas() {
  const { locale, setLocale } = useLocale();
  const router = useRouter();
  const experienceRef = useRef<HTMLElement>(null);
  const sea = useRef<HTMLCanvasElement>(null);
  const talkRef = useRef<HTMLElement>(null);
  const dialogueRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const composingRef = useRef(false);

  // intro quote typing
  const reduced = useReducedMotion();
  const quoteChars = useMemo(() => graphemes(HOME_QUOTE), []);
  const quoteCount = useTypedCount(quoteChars.length, 78, 550, reduced);
  const quoteDone = quoteCount >= quoteChars.length;

  // talk stage
  const [talkSeen, setTalkSeen] = useState(false);
  const [history, setHistory] = useState<ChatLine[]>([]);
  const [current, setCurrent] = useState<CurrentLine | null>(null);
  const [queueIndex, setQueueIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [typed, setTyped] = useState<{ id: number; count: number }>({ id: -1, count: 0 });
  const [leaving, setLeaving] = useState(false);
  const [poppedMini, setPoppedMini] = useState<Record<string, boolean>>({});
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const miniTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      for (const timer of miniTimers.current) clearTimeout(timer);
    },
    [],
  );

  const popMini = (key: string) => {
    setPoppedMini((prev) => ({ ...prev, [key]: true }));
    miniTimers.current.push(
      setTimeout(() => {
        setPoppedMini((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, 450),
    );
  };

  const currentChars = useMemo(() => (current ? graphemes(current.text) : []), [current]);
  const shown =
    current === null
      ? 0
      : typed.id === current.id
        ? typed.count
        : reduced
          ? currentChars.length
          : 0;
  const busy = current !== null || !talkSeen || queueIndex < HOME_TALK_LINES.length || leaving;
  let lastMarkId: number | null = null;
  if (!current) {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "mark") {
        lastMarkId = history[i].id;
        break;
      }
    }
  }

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

  // one wheel gesture moves to the next section, never scrolling through both
  useEffect(() => {
    const root = experienceRef.current;
    if (!root) return;
    let locked = false;
    let unlock: ReturnType<typeof setTimeout> | null = null;
    const scheduleUnlock = (ms: number) => {
      if (unlock) clearTimeout(unlock);
      unlock = setTimeout(() => {
        locked = false;
      }, ms);
    };
    const onWheel = (e: WheelEvent) => {
      if (leaving) return;
      const target = e.target as Element | null;
      const dialogue = target?.closest(".home-dialogue") as HTMLElement | null;
      if (dialogue) {
        const canDown = dialogue.scrollTop + dialogue.clientHeight < dialogue.scrollHeight - 1;
        const canUp = dialogue.scrollTop > 0;
        if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) return;
      }
      const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
      if (dir === 0) return;
      e.preventDefault();
      if (locked) {
        scheduleUnlock(260);
        return;
      }
      locked = true;
      scheduleUnlock(900);
      const talk = talkRef.current;
      if (!talk) return;
      const vh = window.innerHeight || 1;
      const atTalk = window.scrollY >= talk.offsetTop - vh * 0.35;
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
      if (dir > 0 && !atTalk) window.scrollTo({ top: talk.offsetTop, behavior });
      else if (dir < 0) window.scrollTo({ top: 0, behavior });
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      root.removeEventListener("wheel", onWheel);
      if (unlock) clearTimeout(unlock);
    };
  }, [reduced, leaving]);

  // start the next scripted turn when the stage is free
  useEffect(() => {
    if (!talkSeen || current || queueIndex >= HOME_TALK_LINES.length) return;
    const line = HOME_TALK_LINES[queueIndex];
    const id = nextId.current++;
    const start = setTimeout(() => {
      setCurrent({ id, kind: "script", ...line });
    }, 0);
    return () => clearTimeout(start);
  }, [talkSeen, current, queueIndex]);

  // type the current turn, grapheme by grapheme
  useEffect(() => {
    if (!current || reduced) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      i = Math.min(currentChars.length, i + 1);
      setTyped({ id: current.id, count: i });
      if (i < currentChars.length) timer = setTimeout(tick, 42);
    };
    timer = setTimeout(tick, current.kind === "reply" ? 520 : 260);
    return () => clearTimeout(timer);
  }, [current, currentChars, reduced]);

  // finish the turn after the last akshara lands
  useEffect(() => {
    if (!current || shown < currentChars.length) return;
    const done = setTimeout(
      () => {
        const finished = current;
        setHistory((h) => [...h, { id: finished.id, role: "mark", text: finished.text }]);
        setCurrent(null);
        if (finished.kind === "script") setQueueIndex((i) => i + 1);
      },
      reduced ? 0 : 480,
    );
    return () => clearTimeout(done);
  }, [current, currentChars.length, shown, reduced]);

  // keep the newest line in view
  useEffect(() => {
    const el = dialogueRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [history.length, current, shown, reduced]);

  const scrollToTalk = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    talkRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy || composingRef.current) return;
    setDraft("");
    setLeaving(true);
    const target = `/chat?q=${encodeURIComponent(text)}`;
    const delay = reduced ? 0 : 1100;
    leaveTimer.current = setTimeout(() => router.push(target), delay);
  };

  const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Tamil keyboards confirm letters with Enter; never send half a word.
    if (e.key === "Enter" && (e.nativeEvent.isComposing || composingRef.current)) {
      e.preventDefault();
    }
  };

  return (
    <main ref={experienceRef} className="home-experience">
      <canvas ref={sea} className="home-ocean" aria-hidden="true" />
      <div className="home-depth" aria-hidden="true" />
      <div className={`home-bubbles${talkSeen ? " is-active" : ""}`} aria-hidden={!talkSeen}>
        {Array.from({ length: 12 }, (_, i) => {
          const key = `ocean-${i}`;
          return (
            <button
              key={key}
              type="button"
              className={`mini-bubble${poppedMini[key] ? " is-popped" : ""}`}
              aria-label={`குமிழி ${i + 1}`}
              tabIndex={talkSeen ? 0 : -1}
              onClick={() => popMini(key)}
            >
              <span className="mini-bubble__core" />
            </button>
          );
        })}
      </div>
      <header className={`home-nav${talkSeen ? " is-visible" : ""}`}>
        <Link href="/" className="home-nav__brand" aria-label={HOME_MARK_LABEL}>
          <YazhiMark size={28} />
          <span lang="ta">யாழி</span>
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
        <div className="home-cosmos">
          {Array.from({ length: 18 }, (_, i) => {
            const key = `cosmos-${i}`;
            return (
              <button
                key={key}
                type="button"
                className={`mini-bubble${poppedMini[key] ? " is-popped" : ""}`}
                aria-label={`குமிழி ${i + 1}`}
                onClick={() => popMini(key)}
              >
                <span className="mini-bubble__core" />
              </button>
            );
          })}
        </div>
        <div className="home-intro__marks">
          <FluidMarks
            variant="intro"
            labels={[HOME_MARK_LABEL, HOME_MARK_LABEL, HOME_MARK_LABEL]}
            markLabel={HOME_MARK_LABEL}
          />
        </div>
        <h1 id="home-quote" className="home-quote" lang="ta" aria-label={HOME_QUOTE}>
          <span aria-hidden="true">{quoteChars.slice(0, quoteCount).join("")}</span>
          {!quoteDone && <span className="home-cursor" aria-hidden="true" />}
        </h1>
        <p className={`home-quote-attr${quoteDone ? " is-visible" : ""}`} lang="ta">
          — {HOME_QUOTE_ATTRIBUTION}
        </p>
        <a className="home-scroll-cue" href="#chat" onClick={scrollToTalk}>
          <span lang="ta">{HOME_SCROLL}</span>
          <span className="home-scroll-cue__arrows" aria-hidden="true">
            <svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7" /></svg>
            <svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7" /></svg>
          </span>
        </a>
      </section>

      <section
        id="chat"
        ref={talkRef}
        className={`home-talk${talkSeen ? " is-ready" : ""}`}
        aria-labelledby="talk-title"
      >
        <h2 id="talk-title" className="sr-only" lang="ta">{HOME_TALK_TITLE}</h2>
        <div className="home-chat-panel">
          <div
            ref={dialogueRef}
            className="home-dialogue"
            role="log"
            aria-live="polite"
            aria-label={HOME_TALK_TITLE}
          >
            {history.map((line) =>
              line.role === "mark" ? (
                <div key={line.id} className="home-line-row">
                  {line.id === lastMarkId && (
                    <YazhiMark size={22} className="home-line__avatar" />
                  )}
                  <p className="home-line home-line--mark" lang="ta">
                    {line.text}
                  </p>
                </div>
              ) : (
                <p key={line.id} className="home-line home-line--you" lang="ta">
                  {line.text}
                </p>
              ),
            )}
            {current && (
              <div className="home-line-row">
                <YazhiMark size={22} className="home-line__avatar" />
                <p className="home-line home-line--mark" lang="ta">
                  {currentChars.slice(0, shown).join("")}
                  <span className="home-cursor" aria-hidden="true" />
                </p>
              </div>
            )}
          </div>
          <form className="home-composer" onSubmit={submit}>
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
              <YazhiMark size={18} tone="currentColor" />
            </button>
          </form>
        </div>
      </section>

      {leaving && (
        <div className="home-transition" aria-hidden="true">
          <div className="home-transition__cosmos">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="mini-bubble">
                <span className="mini-bubble__core" />
              </span>
            ))}
          </div>
          <div className="home-transition__marks">
            <FluidMarks
              variant="intro"
              interactive={false}
              labels={[HOME_MARK_LABEL, HOME_MARK_LABEL, HOME_MARK_LABEL]}
            />
          </div>
        </div>
      )}
    </main>
  );
}
