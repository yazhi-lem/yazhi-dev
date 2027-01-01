"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

type TerminalLine = { id: number; role: "mark" | "you"; text: string };
type ExtraLine = { id: number; role: "system"; text: string };

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"] as const;
const TICK_MS = 90;
const BOOT_MS = 4000;
const BAR_CELLS = 28;
const PROGRESS_FRAMES: { at: number; value: number }[] = [
  { at: 0, value: 20 },
  { at: 900, value: 45 },
  { at: 2000, value: 69 },
  { at: 3200, value: 94 },
  { at: 3850, value: 100 },
];

type Command = { name: string; desc: string };
const COMMANDS: Command[] = [
  { name: "/new", desc: "start a fresh conversation" },
  { name: "/chat", desc: "open full /chat page" },
  { name: "/clear", desc: "clear conversation" },
  { name: "/close", desc: "close terminal · back to GUI" },
];

function mix(a: [number, number, number], b: [number, number, number], t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

const C_GREY: [number, number, number] = [108, 105, 99];
const C_WHITE: [number, number, number] = [255, 255, 255];
const C_COBALT: [number, number, number] = [24, 64, 216];
const C_CREAM: [number, number, number] = [248, 245, 239];

/** Braille-dot rasterisation of the three-bubble Yazhi mark. */
function DotMatrixEmblem({ busy }: { busy: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 56;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scale = size / 100;
    const circles = [
      { cx: 30.8 * scale, cy: 30.6 * scale, r: 12.3 * scale },
      { cx: 65.2 * scale, cy: 26.9 * scale, r: 16.3 * scale },
      { cx: 47.2 * scale, cy: 67.4 * scale, r: 22 * scale },
    ];
    const dots: { x: number; y: number; phase: number }[] = [];
    for (let y = 2; y <= size - 2; y += 3.4) {
      for (let x = 2; x <= size - 2; x += 3.4) {
        if (circles.some((c) => Math.hypot(x - c.cx, y - c.cy) <= c.r)) {
          dots.push({ x, y, phase: (x / size) * 0.55 + (y / size) * 0.15 });
        }
      }
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, size, size);
      const wave = ((time % 1600) / 1600 + 1) % 1;
      for (const d of dots) {
        let color: string;
        if (!busyRef.current || reduced) {
          color = `rgb(${C_CREAM[0]}, ${C_CREAM[1]}, ${C_CREAM[2]})`;
        } else {
          const w = (wave + d.phase) % 1;
          if (w < 0.3) color = mix(C_GREY, C_WHITE, w / 0.3);
          else if (w < 0.65) color = mix(C_WHITE, C_COBALT, (w - 0.3) / 0.35);
          else color = mix(C_COBALT, C_GREY, (w - 0.65) / 0.35);
        }
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (reduced) {
      draw(0);
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="apex-t-emblem" aria-hidden="true" />;
}

export function ApexTerminal({
  history,
  streaming,
  streamText,
  onSend,
  onExit,
  onReset,
}: {
  history: TerminalLine[];
  streaming: boolean;
  streamText: string;
  onSend: (text: string) => void;
  onExit: () => void;
  onReset: () => void;
}) {
  const [stage, setStage] = useState<1 | 2>(1);
  const [tick, setTick] = useState(0);
  const [progress, setProgress] = useState(20);
  const [prompt, setPrompt] = useState("");
  const [clearIndex, setClearIndex] = useState(() => history.length);
  const [extraLines, setExtraLines] = useState<ExtraLine[]>([]);
  const [menuIndex, setMenuIndex] = useState(0);
  const extraId = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const visibleTurns = useMemo(() => history.slice(clearIndex), [history, clearIndex]);
  const busyMark = stage === 1 || streaming;

  // global 90ms motion tick (spinner, processing dots)
  useEffect(() => {
    if (!(stage === 1 || streaming)) return;
    const id = setInterval(() => setTick((t) => t + 1), TICK_MS);
    return () => clearInterval(id);
  }, [stage, streaming]);

  // Stage 1: 4s boot progress, keys ignored except Ctrl-C, auto-loads chat
  useEffect(() => {
    if (stage !== 1) return;
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const elapsed = now - start;
      let value = 100;
      for (let i = 0; i < PROGRESS_FRAMES.length - 1; i++) {
        const a = PROGRESS_FRAMES[i];
        const b = PROGRESS_FRAMES[i + 1];
        if (elapsed <= b.at) {
          const t = Math.max(0, (elapsed - a.at) / (b.at - a.at));
          value = a.value + (b.value - a.value) * t;
          break;
        }
      }
      setProgress(Math.min(100, Math.round(value)));
      if (elapsed >= BOOT_MS) {
        setProgress(100);
        setStage(2);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  // focus management (never scrolls the page)
  useEffect(() => {
    if (stage === 2) promptInputRef.current?.focus({ preventScroll: true });
    else rootRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // autoscroll only the transcript container
  useEffect(() => {
    if (stage !== 2) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [stage, visibleTurns.length, streamText, extraLines.length]);

  const phase =
    progress < 35
      ? "starting apex"
      : progress < 75
        ? "preparing interface"
        : progress < 100
          ? "warming up"
          : "ready";

  const filledCells = Math.round((Math.min(100, Math.max(0, progress)) / 100) * BAR_CELLS);
  const spinnerChar = SPINNER[tick % SPINNER.length];
  const procDot = tick % 3;
  const procWord = ["working", "thinking", "processing"][Math.floor(tick / 11) % 3];

  const commandMenuOpen = stage === 2 && prompt.startsWith("/") && !prompt.includes(" ");
  const menuMatches = useMemo(
    () => COMMANDS.filter((c) => c.name.startsWith(prompt.toLowerCase())),
    [prompt],
  );
  const menuVisibleStart = Math.max(0, Math.min(menuIndex - 2, menuMatches.length - 4));

  const lastAssistant = useMemo(() => {
    for (let i = visibleTurns.length - 1; i >= 0; i--) {
      if (visibleTurns[i].role === "mark") return visibleTurns[i].text;
    }
    return "";
  }, [visibleTurns]);
  const lastUserId = useMemo(() => {
    for (let i = visibleTurns.length - 1; i >= 0; i--) {
      if (visibleTurns[i].role === "you") return visibleTurns[i].id;
    }
    return null;
  }, [visibleTurns]);
  const isError = lastAssistant.startsWith("மன்னிக்கவும்");
  const statusText = streaming
    ? "Status: streaming..."
    : lastAssistant
      ? isError
        ? "Status: error"
        : `Status: ok · request ${lastUserId ?? "local"}`
      : "Status: ready";

  const pushSystem = (text: string) => {
    setExtraLines((prev) => [...prev, { id: ++extraId.current, role: "system", text }]);
  };

  const runSlash = (raw: string) => {
    const cmd = raw.trim().split(/\s+/)[0];
    switch (cmd) {
      case "/clear":
        setClearIndex(history.length);
        setExtraLines([]);
        return;
      case "/new":
        setExtraLines([]);
        setClearIndex(0);
        onReset();
        return;
      case "/chat":
        onSend("/chat");
        return;
      case "/close":
        onExit();
        return;
      default:
        pushSystem(`unknown command: ${cmd} · try /new /chat /clear /close`);
    }
  };

  const submitPrompt = () => {
    const text = prompt.trim();
    if (!text) return;
    if (text.startsWith("/")) {
      setPrompt("");
      runSlash(text);
      return;
    }
    setPrompt("");
    setExtraLines([]);
    onSend(text);
  };

  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      onExit();
      return;
    }
    if (stage === 1) return; // keys ignored during boot except Ctrl-C
    if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      setClearIndex(history.length);
      setExtraLines([]);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setPrompt("");
      setExtraLines([]);
      return;
    }
    if (commandMenuOpen && menuMatches.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMenuIndex((i) => (i + 1) % menuMatches.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMenuIndex((i) => (i - 1 + menuMatches.length) % menuMatches.length);
        return;
      }
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (commandMenuOpen && menuMatches.length > 0) {
        const chosen = menuMatches[menuIndex] ?? menuMatches[0];
        setPrompt("");
        runSlash(chosen.name);
        return;
      }
      submitPrompt();
    }
  };

  return (
    <div ref={rootRef} className="apex-t" tabIndex={-1} onKeyDown={handleKey}>
      <header className="apex-t-head">
        <DotMatrixEmblem busy={busyMark} />
        <div className="apex-t-brand" lang="ta">யாழி · YAZHI</div>
      </header>
      <div className="apex-t-divider" />

      {stage === 1 && (
        <section className="apex-t-body apex-t-boot" aria-live="polite">
          <div className="apex-t-loading">
            <span className="apex-t-spinner">{spinnerChar}</span>
            <span>loading apex  ·  {phase}</span>
          </div>
          <div className="apex-t-bar-row">
            <span className="apex-t-bar" aria-label={`${progress}%`}>
              <span className="apex-t-bar-filled">{"█".repeat(filledCells)}</span>
              <span className="apex-t-bar-empty">{"░".repeat(BAR_CELLS - filledCells)}</span>
            </span>
            <span className="apex-t-percent">{progress}%</span>
          </div>
          <div className="apex-t-muted">starting local session</div>
          <div className="apex-t-boot-caret" aria-hidden="true">_</div>
        </section>
      )}

      {stage === 2 && (
        <section className="apex-t-body apex-t-ready">
          <div className="apex-t-muted">Circle: connected to demo</div>
          <div className="apex-t-reply-label">Reply</div>
          <div ref={scrollRef} className="apex-t-reply-area" role="log" aria-live="polite" aria-label="Reply">
            {visibleTurns.length === 0 && extraLines.length === 0 && !streaming ? (
              <pre className="apex-t-turn apex-t-turn--assistant" lang="ta">வணக்கம்</pre>
            ) : (
              <>
                {visibleTurns.map((line) =>
                  line.role === "you" ? (
                    <div key={line.id} className="apex-t-turn apex-t-turn--user">
                      <span className="apex-t-prompt-prefix">&gt;</span>
                      <span lang="ta">{line.text}</span>
                    </div>
                  ) : (
                    <pre key={line.id} className="apex-t-turn apex-t-turn--assistant" lang="ta">{line.text}</pre>
                  ),
                )}
                {extraLines.map((line) => (
                  <pre key={`x-${line.id}`} className="apex-t-help">{line.text}</pre>
                ))}
                {streaming && (
                  <div className="apex-t-turn apex-t-turn--assistant">
                    {streamText ? (
                      <pre lang="ta">
                        {streamText}
                        <span className="apex-t-cursor" aria-hidden="true">█</span>
                      </pre>
                    ) : (
                      <span className="apex-t-processing" aria-label={procWord}>
                        <span>—</span>
                        {[0, 1, 2].map((i) => (
                          <span key={i} className="apex-t-proc-dot">{i === procDot ? "●" : "○"}</span>
                        ))}
                        <span className="apex-t-proc-word">{procWord}</span>
                        <span>—</span>
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="apex-t-status-line">{statusText}</div>
          <div className="apex-t-rule" />
          <div className="apex-t-prompt-line" onClick={() => promptInputRef.current?.focus({ preventScroll: true })}>
            <span className="apex-t-prompt-prefix" aria-hidden="true">&gt;&gt;</span>
            {prompt ? (
              <span className="apex-t-value">{prompt}</span>
            ) : (
              <span className="apex-t-placeholder">Ask Yazhi...</span>
            )}
            <span className="apex-t-cursor" aria-hidden="true">█</span>
            <input
              id="apex-t-prompt"
              ref={promptInputRef}
              className="apex-t-hidden-input"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setMenuIndex(0);
              }}
              aria-label="Ask Yazhi"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="apex-t-rule" />

          {commandMenuOpen && menuMatches.length > 0 ? (
            <div className="apex-t-cmd-menu" role="listbox" aria-label="Commands">
              {menuMatches
                .slice(menuVisibleStart, menuVisibleStart + 4)
                .map((cmd, idx) => {
                  const absolute = menuVisibleStart + idx;
                  const active = absolute === menuIndex;
                  return (
                    <div key={cmd.name} className={`apex-t-cmd${active ? " is-active" : ""}`}>
                      <span className="apex-t-cmd-arrow">{active ? "▸" : " "}</span>
                      <span className="apex-t-cmd-name">{cmd.name}</span>
                      <span className="apex-t-cmd-desc">{cmd.desc}</span>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="apex-t-hints">Enter send · / commands · Ctrl-C quit</div>
          )}
        </section>
      )}
    </div>
  );
}
