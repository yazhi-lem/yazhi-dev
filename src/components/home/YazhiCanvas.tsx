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
  const [mode, setMode] = useState<"gui" | "tui">("gui");
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [poppedMini, setPoppedMini] = useState<Record<string, boolean>>({});
  const miniTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const [recording, setRecording] = useState(false);
  const [sttBusy, setSttBusy] = useState(false);
  const [sttNote, setSttNote] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const micStreamRef = useRef<MediaStream | null>(null);
  const stopTracks = () => {
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
  };

  useEffect(
    () => () => {
      for (const timer of miniTimers.current) clearTimeout(timer);
      abortRef.current?.abort();
      try {
        recorderRef.current?.stop();
      } catch {
        // already stopped
      }
      stopTracks();
    },
    [],
  );

  const appendSpeech = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setDraft((prev) => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
  };

  const startBrowserSpeech = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setSttNote("STT unavailable — set HF_TOKEN for TinyASR");
      setSttBusy(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = "ta-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      appendSpeech(transcript);
      setSttNote(transcript.trim() ? "" : "Heard nothing");
    };
    rec.onerror = (event) => setSttNote(`Browser STT: ${event.error}`);
    rec.onend = () => setSttBusy(false);
    setSttBusy(true);
    setSttNote("Listening (browser STT fallback)…");
    rec.start();
  };

  const toggleMic = async () => {
    if (sttBusy) return;
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      startBrowserSpeech();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        recorderRef.current = null;
        stopTracks();
        setRecording(false);
        if (!blob.size) return;
        setSttBusy(true);
        setSttNote("TinyASR · transcribing…");
        try {
          const form = new FormData();
          form.append("audio", blob, "speech.webm");
          const res = await fetch("/api/yazhi/stt", { method: "POST", body: form });
          const data = (await res.json()) as { text?: string; error?: string };
          if (!res.ok) throw new Error(data.error || `STT failed (${res.status})`);
          const text = data.text?.trim();
          if (text) {
            setDraft((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
            setSttNote("");
          } else {
            setSttNote("TinyASR heard nothing");
          }
        } catch (err) {
          setSttNote(`${(err as Error).message} — trying browser STT`);
          startBrowserSpeech();
          return;
        }
        setSttBusy(false);
      };
      recorder.start();
      setRecording(true);
      setSttNote("Listening… tap mic to stop");
    } catch {
      stopTracks();
      setSttNote("Microphone permission needed");
    }
  };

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
  const busy = current !== null || streaming || !talkSeen || queueIndex < HOME_TALK_LINES.length;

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
  }, [reduced]);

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

  const toTamilPrompt = async (raw: string): Promise<string> => {
    if (!/[A-Za-z]/.test(raw)) return raw;
    try {
      const res = await fetch("/api/yazhi/tamil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: raw }),
      });
      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        if (data.text?.trim()) return data.text.trim();
      }
    } catch {
      // fall back to the original; the harness still answers in Tamil
    }
    return raw;
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = draft.trim();
    if (!raw || busy || composingRef.current) return;
    setDraft("");
    const text = await toTamilPrompt(raw);
    const userLine: ChatLine = { id: nextId.current++, role: "you", text };
    const turns = [...history, userLine].map((line) => ({
      role: line.role === "mark" ? ("assistant" as const) : ("user" as const),
      content: line.text,
    }));
    setHistory((h) => [...h, userLine]);
    setStreaming(true);
    setStreamText("");
    const controller = new AbortController();
    abortRef.current = controller;
    let acc = "";
    try {
      const res = await fetch("/api/yazhi/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: turns }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => "");
        let message = detail;
        try {
          message = JSON.parse(detail).error ?? detail;
        } catch {
          // plain-text body
        }
        throw new Error(message || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const chunk = JSON.parse(trimmed) as { text?: string; error?: string; done?: boolean };
          if (chunk.error) throw new Error(chunk.error);
          if (chunk.text) {
            acc += chunk.text;
            setStreamText(acc);
          }
        }
      }
      if (!acc.trim()) acc = "மன்னிக்கவும் — பதில் இல்லாமல் போனது.";
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        acc = acc || `மன்னிக்கவும் — ${(err as Error).message}`;
        setStreamText(acc);
      }
    } finally {
      if (acc.trim()) {
        const reply: ChatLine = { id: nextId.current++, role: "mark", text: acc };
        setHistory((h) => [...h, reply]);
      }
      setStreamText("");
      setStreaming(false);
      abortRef.current = null;
    }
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
        <div className="home-os-window" data-mode={mode}>
          <div className="home-os-titlebar">
            <span className="home-os-title">
              <YazhiMark size={16} />
              <span lang="ta">யாழி — உரையாடல் (Yazhi — Chat dialog)</span>
            </span>
            <span className="home-os-controls" aria-hidden="true">
              <i>—</i>
              <i>▢</i>
              <i>✕</i>
            </span>
          </div>
          <div className="home-os-menubar">
            <span className="home-os-menuitem" aria-hidden="true">File</span>
            <span className="home-os-menuitem" aria-hidden="true">Edit</span>
            <span className="home-os-menuitem" aria-hidden="true">View</span>
            <span className="home-os-menuitem" aria-hidden="true">Apex TUI</span>
            <span className="home-os-menuitem" aria-hidden="true">Help</span>
            <div className="home-os-tabs" role="tablist" aria-label="Chat view">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "gui"}
                className={`home-os-tab${mode === "gui" ? " is-active" : ""}`}
                onClick={() => setMode("gui")}
              >
                GUI (Active)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "tui"}
                className={`home-os-tab${mode === "tui" ? " is-active" : ""}`}
                onClick={() => setMode("tui")}
              >
                APEX TUI (Terminal Mode)
              </button>
            </div>
          </div>
          <div className="home-os-subbar">
            <YazhiMark size={14} />
            <span lang="ta">யாழி • இணைப்பில் • தமிழ்</span>
          </div>

          {mode === "gui" ? (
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
                    <div key={line.id} className="home-msg home-msg--mark">
                      <span className="home-msg__name">
                        <YazhiMark size={16} />
                        <span lang="ta">யாழி (Yazhi)</span>
                      </span>
                      <div className="home-line-row">
                        <p className="home-line home-line--mark" lang="ta">
                          {line.text}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={line.id} className="home-msg home-msg--you">
                      <span className="home-msg__name" lang="ta">
                        பயனர்
                        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                          <circle cx="10" cy="6.5" r="3.2" fill="currentColor" />
                          <path d="M3.8 17c.5-3.4 3-5 6.2-5s5.7 1.6 6.2 5" fill="currentColor" />
                        </svg>
                      </span>
                      <p className="home-line home-line--you" lang="ta">
                        {line.text}
                      </p>
                    </div>
                  ),
                )}
                {current && (
                  <div className="home-msg home-msg--mark">
                    <span className="home-msg__name">
                      <YazhiMark size={16} />
                      <span lang="ta">
                        யாழி (Yazhi) <em>[டைப் செய்கிறது... / Typing...]</em>
                      </span>
                    </span>
                    <div className="home-line-row">
                      <p className="home-line home-line--mark" lang="ta">
                        {currentChars.slice(0, shown).join("")}
                        <span className="home-cursor" aria-hidden="true" />
                      </p>
                    </div>
                  </div>
                )}
                {streaming && (
                  <div className="home-msg home-msg--mark">
                    <span className="home-msg__name">
                      <YazhiMark size={16} />
                      <span lang="ta">
                        யாழி (Yazhi) <em>[டைப் செய்கிறது... / Typing...]</em>
                      </span>
                    </span>
                    <div className="home-line-row">
                      <p className="home-line home-line--mark" lang="ta">
                        {streamText}
                        <span className="home-cursor" aria-hidden="true" />
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <form className="home-composer" onSubmit={submit}>
                <label className="sr-only" htmlFor="home-composer-input" lang="ta">
                  {HOME_COMPOSER_LABEL}
                </label>
                <div className="home-composer__field">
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
                    placeholder="உங்கள் கேள்வியைத் தமிழில் எழுதுங்கள்... (Type your question in Tamil...)"
                    autoComplete="off"
                    enterKeyHint="send"
                    aria-busy={busy}
                  />
                  <button
                    type="button"
                    className={`home-composer__icon${recording ? " is-recording" : ""}${sttBusy ? " is-busy" : ""}`}
                    onClick={() => void toggleMic()}
                    disabled={sttBusy}
                    aria-label={recording ? "குரல் பதிவை நிறுத்து" : "குரல் மூலம் எழுது (TinyASR)"}
                    title={recording ? "Stop recording" : "Voice input · TinyASR"}
                  >
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="9" y="3" width="6" height="11" rx="3" />
                      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
                    </svg>
                  </button>
                  <span className="home-composer__icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 11.5l-8.2 8.2a4.2 4.2 0 0 1-6-6l8.6-8.6a2.8 2.8 0 0 1 4 4l-8.6 8.6a1.4 1.4 0 0 1-2-2l7.9-7.9" />
                    </svg>
                  </span>
                </div>
                <button
                  type="submit"
                  className="home-composer__send"
                  disabled={busy || !draft.trim()}
                  aria-label={HOME_SEND}
                >
                  அனுப்பு / Send
                </button>
              </form>
            </div>
          ) : (
            <div className="home-tui">
              <div
                ref={dialogueRef}
                className="home-tui__body"
                role="log"
                aria-live="polite"
                aria-label={HOME_TALK_TITLE}
                lang="ta"
              >
                <p className="home-tui__line home-tui__line--sys">
                  yazhi-apex-tui 1.0.0 · tamil-first
                </p>
                <p className="home-tui__line home-tui__line--sys">
                  type a prompt and press Enter · /chat for the full room
                </p>
                {history.map((line) =>
                  line.role === "mark" ? (
                    <p key={line.id} className="home-tui__line home-tui__line--mark">
                      <span className="home-tui__who">யாழி ❯</span> {line.text}
                    </p>
                  ) : (
                    <p key={line.id} className="home-tui__line home-tui__line--you">
                      <span className="home-tui__who">$</span> {line.text}
                    </p>
                  ),
                )}
                {current && (
                  <p className="home-tui__line home-tui__line--mark">
                    <span className="home-tui__who">யாழி ❯</span>{" "}
                    {currentChars.slice(0, shown).join("")}
                    <span className="home-tui__cursor" aria-hidden="true">▋</span>
                  </p>
                )}
                {streaming && (
                  <p className="home-tui__line home-tui__line--mark">
                    <span className="home-tui__who">யாழி ❯</span> {streamText}
                    <span className="home-tui__cursor" aria-hidden="true">▋</span>
                  </p>
                )}
              </div>
              <form className="home-tui__composer" onSubmit={submit}>
                <label className="sr-only" htmlFor="home-composer-input" lang="ta">
                  {HOME_COMPOSER_LABEL}
                </label>
                <span className="home-tui__prompt" aria-hidden="true">yazhi@apex:~$</span>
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
                  spellCheck={false}
                />
                <button type="submit" className="home-tui__send" disabled={busy || !draft.trim()} aria-label={HOME_SEND}>
                  ↵
                </button>
              </form>
            </div>
          )}
          <footer className="home-os-statusbar" lang="ta">
            <span>இணைப்பில்: தமிழ் (Connected: Tamil)</span>
            <span className="home-os-statussep" aria-hidden="true">|</span>
            <span>{sttNote || "Live Stream"}</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
