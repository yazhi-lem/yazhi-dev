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
  type PointerEvent as ReactPointerEvent,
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
import { createLiveTinyASR, prefetchTinyASR, type LiveSession } from "@/lib/stt/tinyasr";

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
type MenuName = "file" | "edit" | "view" | "help" | null;
type WinSize = { w: number; h: number };

export function YazhiCanvas() {
  const { locale, setLocale } = useLocale();
  const router = useRouter();
  const windowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const liveRef = useRef<LiveSession | null>(null);
  const baseDraftRef = useRef("");
  const [closed, setClosed] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [winSize, setWinSize] = useState<WinSize | null>(null);
  const [resizing, setResizing] = useState(false);
  const resizeStart = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const [openMenu, setOpenMenu] = useState<MenuName>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [statusFlash, setStatusFlash] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopAudio = () => {
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  };

  useEffect(
    () => () => {
      for (const timer of miniTimers.current) clearTimeout(timer);
      if (flashTimer.current) clearTimeout(flashTimer.current);
      abortRef.current?.abort();
      stopAudio();
      void liveRef.current?.stop().catch(() => {});
      liveRef.current = null;
    },
    [],
  );

  // warm the on-device model once the chat stage is visible so mic is instant
  useEffect(() => {
    if (!talkSeen) return;
    const timer = setTimeout(() => {
      void prefetchTinyASR().catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [talkSeen]);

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

  const flash = (message: string) => {
    setStatusFlash(message);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setStatusFlash(""), 2400);
  };

  const transcriptText = () => {
    const lines = history.map(
      (line) => `${line.role === "mark" ? "யாழி (Yazhi)" : "பயனர் (User)"}: ${line.text}`,
    );
    if (current) lines.push(`யாழி (Yazhi): ${current.text}`);
    if (streamText) lines.push(`யாழி (Yazhi): ${streamText}`);
    return lines.join("\n");
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setHistory([]);
    setCurrent(null);
    setStreaming(false);
    setStreamText("");
    setQueueIndex(HOME_TALK_LINES.length);
    setDraft("");
    setConfirmNew(false);
    inputRef.current?.focus();
    flash("New chat started");
  };

  const exportChat = () => {
    const body = transcriptText();
    const stamp = new Date().toLocaleString();
    const blob = new Blob(
      [`யாழி — உரையாடல் (Yazhi — Chat)\n${stamp}\n\n${body || "(no messages yet)"}\n`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yazhi-chat-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
    flash("Chat exported");
  };

  const closeWindow = () => {
    setOpenMenu(null);
    setConfirmNew(false);
    setAboutOpen(false);
    setClosed(true);
    stopAudio();
    void liveRef.current?.stop().catch(() => {});
    liveRef.current = null;
    setRecording(false);
  };

  const copyText = async (text: string, okMessage: string) => {
    setOpenMenu(null);
    if (!text.trim()) {
      flash("Nothing to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash(okMessage);
    } catch {
      flash("Clipboard write failed");
    }
  };

  const copyLastReply = () => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "mark") {
        void copyText(history[i].text, "Copied last reply");
        return;
      }
    }
    if (streamText.trim()) {
      void copyText(streamText, "Copied last reply");
      return;
    }
    void copyText("", "Nothing to copy");
  };

  const pasteIntoInput = async () => {
    setOpenMenu(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) setDraft((prev) => (prev.trim() ? `${prev} ${text}` : text));
      inputRef.current?.focus();
      flash("Pasted from clipboard");
    } catch {
      inputRef.current?.focus();
      flash("Clipboard blocked — press Ctrl+V in the input");
    }
  };

  const selectAllInput = () => {
    setOpenMenu(null);
    const el = inputRef.current;
    el?.focus();
    el?.select();
    flash("Selected all input text");
  };

  const clearInput = () => {
    setOpenMenu(null);
    setDraft("");
    inputRef.current?.focus();
    flash("Input cleared");
  };

  const resetWindowSize = () => {
    setOpenMenu(null);
    setWinSize(null);
    setMinimized(false);
    flash("Window size reset");
  };

  const onResizeStart = (e: ReactPointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    const rect = windowRef.current?.getBoundingClientRect();
    if (!rect) return;
    resizeStart.current = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height };
    setWinSize({ w: rect.width, h: rect.height });
    setResizing(true);
  };

  // close menus on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest(".home-os-menubar")) setOpenMenu(null);
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!langOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest(".home-lang")) setLangOpen(false);
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setLangOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [langOpen]);

  // Escape closes the XP modals
  useEffect(() => {
    if (!confirmNew && !aboutOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setConfirmNew(false);
        setAboutOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmNew, aboutOpen]);

  // pointer drag for the bottom-right resize grip with viewport clamping
  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: PointerEvent) => {
      const start = resizeStart.current;
      if (!start) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const minW = Math.min(420, Math.max(280, vw - 32));
      const minH = Math.min(360, Math.max(240, vh - 80));
      const maxW = Math.max(minW, vw - 32);
      const maxH = Math.max(minH, vh - 80);
      const w = Math.min(maxW, Math.max(minW, start.w + (e.clientX - start.x)));
      const h = Math.min(maxH, Math.max(minH, start.h + (e.clientY - start.y)));
      setWinSize({ w, h });
    };
    const onUp = () => setResizing(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [resizing]);

  const toggleMic = async () => {
    if (sttBusy) return;
    if (recording) {
      setRecording(false);
      setSttBusy(true);
      setSttNote("Finalizing…");
      const session = liveRef.current;
      liveRef.current = null;
      stopAudio();
      try {
        const text = (await session?.stop())?.trim() ?? "";
        const base = baseDraftRef.current.trim();
        if (text) setDraft(base ? `${base} ${text}` : text);
        setSttNote(text ? "" : "TinyASR heard nothing");
      } catch (err) {
        setSttNote(`TinyASR: ${(err as Error).message}`);
      }
      setSttBusy(false);
      return;
    }
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setSttNote("STT needs microphone recording support");
      return;
    }
    setSttBusy(true);
    baseDraftRef.current = draft;
    try {
      // create and resume the audio context inside the tap gesture, before
      // any model await, or browsers keep it suspended (silent mic)
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      void ctx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      micStreamRef.current = stream;
      setSttNote("Starting TinyASR…");
      const session = await createLiveTinyASR("ta", {
        onStage: setSttNote,
        onInterim: (text) => {
          const base = baseDraftRef.current.trim();
          setDraft(base ? `${base} ${text}` : text);
        },
      });
      liveRef.current = session;
      await ctx.audioWorklet.addModule("/tinyasr/mic-worklet.js");
      const source = ctx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(ctx, "tiny-mic", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        channelCount: 1,
      });
      node.port.onmessage = (event: MessageEvent<Float32Array>) => {
        session.push(event.data);
      };
      source.connect(node);
      // keep the graph pulled by the audio thread without playing the mic
      const mute = ctx.createGain();
      mute.gain.value = 0;
      node.connect(mute);
      mute.connect(ctx.destination);
      if (ctx.state === "suspended") await ctx.resume();
      setRecording(true);
      setSttNote("Listening (TinyASR live)… speak now");
      setSttBusy(false);
    } catch (err) {
      stopAudio();
      void liveRef.current?.stop().catch(() => {});
      liveRef.current = null;
      setRecording(false);
      setSttBusy(false);
      setSttNote(`TinyASR: ${(err as Error).message}`);
    }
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
    if (!raw || composingRef.current) return;
    if (mode === "tui" && raw.toLowerCase() === "/chat") {
      setDraft("");
      router.push("/chat");
      return;
    }
    if (busy) return;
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
        <button
          id="home-lang-select"
          type="button"
          className="home-lang__button"
          aria-haspopup="listbox"
          aria-expanded={langOpen}
          aria-label={switcherText("locale.regionLabel", locale)}
          onClick={() => setLangOpen((v) => !v)}
        >
          <span lang={locale}>{LOCALE_META[locale].nativeName}</span>
          <svg className="home-lang__caret" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>
        {langOpen && (
          <div className="home-lang__menu" role="listbox" aria-label={switcherText("locale.regionLabel", locale)}>
            {LOCALES.map((option) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={option === locale}
                lang={option}
                className={`home-lang__option${option === locale ? " is-active" : ""}`}
                onClick={() => {
                  if (isLocale(option)) setLocale(option);
                  setLangOpen(false);
                }}
              >
                {LOCALE_META[option].nativeName}
              </button>
            ))}
          </div>
        )}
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
        {closed ? (
          <div className="home-os-reopen-wrap">
            <button
              type="button"
              className="home-os-reopen"
              onClick={() => {
                setClosed(false);
                setMinimized(false);
              }}
            >
              <YazhiMark size={18} />
              <span lang="ta">யாழி — உரையாடலைத் திற (Open chat dialog)</span>
            </button>
          </div>
        ) : (
          <div
            ref={windowRef}
            className={`home-os-window${minimized ? " is-minimized" : ""}${resizing ? " is-resizing" : ""}`}
            data-mode={mode}
            style={winSize ? { width: `${winSize.w}px`, height: `${winSize.h}px` } : undefined}
          >
            <div
              className="home-os-titlebar"
              onClick={(e) => {
                if (minimized && !(e.target as Element).closest(".home-os-controls")) {
                  setMinimized(false);
                }
              }}
            >
              <span className="home-os-title">
                <YazhiMark size={16} />
                <span lang="ta">யாழி — உரையாடல் (Yazhi — Chat dialog)</span>
              </span>
              <span className="home-os-controls">
                <button
                  type="button"
                  className="home-os-ctl"
                  aria-label="Minimize"
                  title="Minimize"
                  onClick={() => setMinimized((v) => !v)}
                >
                  —
                </button>
                <button
                  type="button"
                  className="home-os-ctl"
                  aria-label="Maximize — open full /chat"
                  title="Maximize"
                  onClick={() => router.push("/chat")}
                >
                  ▢
                </button>
                <button
                  type="button"
                  className="home-os-ctl home-os-ctl--close"
                  aria-label="Close"
                  title="Close"
                  onClick={closeWindow}
                >
                  ✕
                </button>
              </span>
            </div>
            <div className="home-os-menubar" role="menubar">
              <div className="home-xp-menubar-item">
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "file"}
                  className={`home-os-menuitem${openMenu === "file" ? " is-open" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "file" ? null : "file")}
                >
                  File
                </button>
                {openMenu === "file" && (
                  <div className="home-xp-menu" role="menu" aria-label="File">
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={() => { setOpenMenu(null); setConfirmNew(true); }}>
                      <span>New Chat</span><kbd>Ctrl+N</kbd>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={exportChat}>
                      <span>Export Chat (.txt)</span>
                    </button>
                    <div className="home-xp-sep" role="separator" />
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={closeWindow}>
                      <span>Exit</span><kbd>Alt+F4</kbd>
                    </button>
                  </div>
                )}
              </div>
              <div className="home-xp-menubar-item">
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "edit"}
                  className={`home-os-menuitem${openMenu === "edit" ? " is-open" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "edit" ? null : "edit")}
                >
                  Edit
                </button>
                {openMenu === "edit" && (
                  <div className="home-xp-menu" role="menu" aria-label="Edit">
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={copyLastReply}>
                      <span>Copy Last Reply</span><kbd>Ctrl+Shift+C</kbd>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={() => void copyText(transcriptText(), "Copied full conversation")}>
                      <span>Copy Full Conversation</span>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={() => void pasteIntoInput()}>
                      <span>Paste into Input</span><kbd>Ctrl+V</kbd>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={selectAllInput}>
                      <span>Select All in Input</span><kbd>Ctrl+A</kbd>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={clearInput}>
                      <span>Clear Input</span>
                    </button>
                  </div>
                )}
              </div>
              <div className="home-xp-menubar-item">
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "view"}
                  className={`home-os-menuitem${openMenu === "view" ? " is-open" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "view" ? null : "view")}
                >
                  View
                </button>
                {openMenu === "view" && (
                  <div className="home-xp-menu" role="menu" aria-label="View">
                    <button
                      type="button"
                      role="menuitem"
                      className="home-xp-menuitem"
                      onClick={() => { setMode("gui"); setOpenMenu(null); }}
                    >
                      <span className="home-xp-check">{mode === "gui" ? "✓" : ""}</span>
                      <span>Switch to GUI Mode</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="home-xp-menuitem"
                      onClick={() => { setMode("tui"); setOpenMenu(null); }}
                    >
                      <span className="home-xp-check">{mode === "tui" ? "✓" : ""}</span>
                      <span>Switch to APEX TUI (Terminal Mode)</span>
                    </button>
                    <div className="home-xp-sep" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="home-xp-menuitem"
                      onClick={() => { setOpenMenu(null); router.push("/chat"); }}
                    >
                      <span>Open Fullscreen (/chat)</span>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={resetWindowSize}>
                      <span>Reset Window Size</span>
                    </button>
                  </div>
                )}
              </div>
              <div className="home-xp-menubar-item">
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === "help"}
                  className={`home-os-menuitem${openMenu === "help" ? " is-open" : ""}`}
                  onClick={() => setOpenMenu(openMenu === "help" ? null : "help")}
                >
                  Help
                </button>
                {openMenu === "help" && (
                  <div className="home-xp-menu" role="menu" aria-label="Help">
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={() => { setOpenMenu(null); setAboutOpen(true); }}>
                      <span>About Yazhi (யாழி பற்றி)</span>
                    </button>
                    <button type="button" role="menuitem" className="home-xp-menuitem" onClick={() => { setOpenMenu(null); router.push("/policies"); }}>
                      <span>Yazhi Policies</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="home-xp-menuitem"
                      onClick={() => {
                        setOpenMenu(null);
                        window.open("https://github.com/yazhi-lem", "_blank", "noopener,noreferrer");
                      }}
                    >
                      <span>Check for Latest Updates</span>
                    </button>
                  </div>
                )}
              </div>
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
                      ref={inputRef}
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
                    ref={inputRef}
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
              <span>{statusFlash || sttNote || "Live Stream"}</span>
              <span
                className="home-os-grip"
                role="separator"
                aria-label="Resize window"
                onPointerDown={onResizeStart}
              />
            </footer>
          </div>
        )}
      </section>

      {confirmNew && (
        <div className="home-xp-backdrop" role="presentation" onClick={() => setConfirmNew(false)}>
          <div
            className="home-xp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="xp-confirm-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="home-xp-modal__title">
              <span id="xp-confirm-title">யாழி — New Chat</span>
              <button type="button" className="home-xp-modal__x" aria-label="Close dialog" onClick={() => setConfirmNew(false)}>✕</button>
            </div>
            <div className="home-xp-modal__body">
              <p>Start a new conversation? Current unsaved chat messages will be cleared.</p>
              <div className="home-xp-modal__actions">
                <button type="button" className="home-xp-modal__btn" onClick={startNewChat}>Yes</button>
                <button type="button" className="home-xp-modal__btn" onClick={() => setConfirmNew(false)}>No</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {aboutOpen && (
        <div className="home-xp-backdrop" role="presentation" onClick={() => setAboutOpen(false)}>
          <div
            className="home-xp-modal home-xp-modal--about"
            role="dialog"
            aria-modal="true"
            aria-labelledby="xp-about-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="home-xp-modal__title">
              <span id="xp-about-title">About Yazhi</span>
              <button type="button" className="home-xp-modal__x" aria-label="Close dialog" onClick={() => setAboutOpen(false)}>✕</button>
            </div>
            <div className="home-xp-modal__body home-xp-about">
              <YazhiMark size={46} />
              <div>
                <strong>யாழி — Yazhi Chat Dialog</strong>
                <p>Version 1.0.0 · Tamil-first sovereign AI interface</p>
                <p>
                  யாழி — தமிழ் மொழிக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு. Live chat with Tamil
                  transcription and on-device TinyASR voice input.
                </p>
              </div>
              <div className="home-xp-modal__actions">
                <button
                  type="button"
                  className="home-xp-modal__btn home-xp-modal__btn--more"
                  onClick={() => {
                    setAboutOpen(false);
                    router.push("/about");
                  }}
                >
                  More →
                </button>
                <button type="button" className="home-xp-modal__btn" onClick={() => setAboutOpen(false)}>OK</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
