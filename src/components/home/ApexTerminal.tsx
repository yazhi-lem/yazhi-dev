"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

type TerminalLine = { id: number; role: "mark" | "you"; text: string };
type ExtraLine = { id: number; role: "system" | "you"; text: string };

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"] as const;
const BOOT_MS = 3000;
const PROGRESS_FRAMES: { at: number; value: number }[] = [
  { at: 0, value: 20 },
  { at: 600, value: 45 },
  { at: 1350, value: 69 },
  { at: 2100, value: 94 },
  { at: 2850, value: 100 },
];
const HELP_TEXT = [
  "available commands:",
  "  /clear   clear the terminal transcript",
  "  /help    show this help",
  "  /gui     switch back to GUI chat",
  "  /chat    open full /chat page",
].join("\n");

/** Animated dot-matrix Yazhi emblem for the terminal header. */
function DotMatrixEmblem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 52;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const circles = [
      { cx: 16, cy: 12, r: 7 },
      { cx: 35, cy: 13, r: 8.4 },
      { cx: 26, cy: 34, r: 11.6 },
    ];
    type Dot = { x: number; y: number; phase: number; base: number };
    const dots: Dot[] = [];
    for (let y = 3; y <= 49; y += 4) {
      for (let x = 3; x <= 49; x += 4) {
        if (circles.some((c) => Math.hypot(x - c.cx, y - c.cy) <= c.r)) {
          dots.push({ x, y, phase: (x * 1.7 + y * 2.3) % 6.28, base: 0.58 + ((x + y) % 5) * 0.08 });
        }
      }
    }
    const draw = (time: number) => {
      ctx.clearRect(0, 0, size, size);
      for (const d of dots) {
        const pulse = reduced ? 0 : 0.28 * Math.sin(time * 1.9 + d.phase) + 0.12 * Math.sin(time * 0.8 - d.phase);
        const b = Math.max(0.2, Math.min(1, d.base + pulse));
        const r = 1.15 + b * 0.4;
        const rr = Math.round(143 + (232 - 143) * b);
        const gg = Math.round(122 + (213 - 122) * b);
        const bb = Math.round(88 + (181 - 88) * b);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${0.42 + 0.58 * b})`;
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    if (reduced) {
      draw(0);
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      draw(t / 1000);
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
}: {
  history: TerminalLine[];
  streaming: boolean;
  streamText: string;
  onSend: (text: string) => void;
  onExit: () => void;
}) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [progress, setProgress] = useState(20);
  const [spinner, setSpinner] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [clearIndex, setClearIndex] = useState(0);
  const [extraLines, setExtraLines] = useState<ExtraLine[]>([]);
  const extraId = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const visibleTurns = useMemo(() => history.slice(clearIndex), [history, clearIndex]);

  // Stage 1: boot animation (~3s), fresh on every mount (GUI → TUI toggle)
  useEffect(() => {
    if (stage !== 1) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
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
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  // braille spinner at 80ms during boot and while awaiting a reply
  useEffect(() => {
    if (stage !== 1 && !(stage === 2 && streaming)) return;
    const id = setInterval(() => setSpinner((i) => (i + 1) % SPINNER.length), 80);
    return () => clearInterval(id);
  }, [stage, streaming]);

  // keep keyboard focus inside the terminal without ever scrolling the page
  useEffect(() => {
    if (stage === 2) keyInputRef.current?.focus({ preventScroll: true });
    else if (stage === 3) promptInputRef.current?.focus({ preventScroll: true });
    else rootRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // autoscroll the terminal's own transcript container (never the page)
  useEffect(() => {
    if (stage !== 3) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [stage, visibleTurns.length, streamText, extraLines.length]);

  const phase = progress < 35 ? "starting apex" : progress < 75 ? "preparing interface" : "connecting session";

  const submitPrompt = () => {
    const text = prompt.trim();
    if (!text) return;
    setPrompt("");
    if (text === "/gui") {
      onExit();
      return;
    }
    if (text === "/clear") {
      setClearIndex(history.length);
      setExtraLines([]);
      return;
    }
    if (text === "/help") {
      setExtraLines((prev) => [
        ...prev,
        { id: ++extraId.current, role: "you", text: "/help" },
        { id: ++extraId.current, role: "system", text: HELP_TEXT },
      ]);
      return;
    }
    setExtraLines([]);
    onSend(text);
  };

  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      onExit();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (stage === 1) setStage(2);
      else if (stage === 2) {
        setProgress(20);
        setStage(1);
      }
      return;
    }
    if (e.key === "Enter" && stage === 1) {
      e.preventDefault();
      setStage(2);
      return;
    }
    if (e.key === "Enter" && stage === 2) {
      e.preventDefault();
      setStage(3);
      return;
    }
    if (e.key === "Enter" && stage === 3) {
      e.preventDefault();
      submitPrompt();
    }
  };

  return (
    <div ref={rootRef} className="apex-t" tabIndex={-1} onKeyDown={handleKey}>
      <header className="apex-t-head">
        <DotMatrixEmblem />
        <div className="apex-t-head-text">
          <div className="apex-t-title">யாழி · YAZHI</div>
          <div className="apex-t-subtitle">Apex terminal</div>
        </div>
      </header>
      <div className="apex-t-divider" />

      {stage === 1 && (
        <section
          className="apex-t-body apex-t-boot"
          aria-live="polite"
          onClick={() => setStage(2)}
        >
          <div className="apex-t-loading">
            <span className="apex-t-spinner">{SPINNER[spinner]}</span>
            <span>loading apex · {phase}</span>
          </div>
          <div className="apex-t-progress-row">
            <div className="apex-t-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <div className="apex-t-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="apex-t-percent">{progress}%</span>
          </div>
          <div className="apex-t-muted">starting local session</div>
          <div className="apex-t-boot-caret" aria-hidden="true">_</div>
        </section>
      )}

      {stage === 2 && (
        <section className="apex-t-body apex-t-signin">
          <h3 className="apex-t-h">Sign in</h3>
          <div className="apex-t-signin-sub">Circle API key</div>
          <label className="apex-t-label" htmlFor="apex-t-key">API key</label>
          <div className="apex-t-input apex-t-input--key" onClick={() => keyInputRef.current?.focus({ preventScroll: true })}>
            {apiKey ? (
              <span className="apex-t-masked">{"*".repeat(apiKey.length)}</span>
            ) : (
              <span className="apex-t-placeholder">Paste YAZHI_API_KEY</span>
            )}
            <span className="apex-t-cursor" aria-hidden="true">█</span>
            <input
              id="apex-t-key"
              ref={keyInputRef}
              className="apex-t-hidden-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              aria-label="API key"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="apex-t-hints apex-t-signin-hints">
            <div>Endpoint 127.0.0.1:36061</div>
            <div>Enter continues · Esc back · Ctrl-C exit</div>
          </div>
        </section>
      )}

      {stage === 3 && (
        <section className="apex-t-body apex-t-ready">
          <div className="apex-t-session">
            <span className="apex-t-session-left">
              <span className="apex-t-conn-dot" aria-hidden="true">●</span>
              Session: connected · tamil · local stream
            </span>
            <span className="apex-t-session-tag">[LIVE]</span>
          </div>

          <div className="apex-t-reply-label">Reply</div>
          <div ref={scrollRef} className="apex-t-scroll" role="log" aria-live="polite" aria-label="Terminal transcript">
            {visibleTurns.length === 0 && extraLines.length === 0 && !streaming ? (
              <div className="apex-t-welcome" lang="ta">
                உங்கள் கேள்வியைத் தமிழில் எழுதுங்கள்...
              </div>
            ) : (
              <>
                {visibleTurns.map((line) =>
                  line.role === "you" ? (
                    <div key={line.id} className="apex-t-turn apex-t-turn--user">
                      <span className="apex-t-prompt-prefix">&gt;</span>
                      <span lang="ta">{line.text}</span>
                    </div>
                  ) : (
                    <div key={line.id} className="apex-t-turn apex-t-turn--assistant">
                      <pre lang="ta">{line.text}</pre>
                    </div>
                  ),
                )}
                {extraLines.map((line) =>
                  line.role === "you" ? (
                    <div key={`x-${line.id}`} className="apex-t-turn apex-t-turn--user">
                      <span className="apex-t-prompt-prefix">&gt;</span>
                      <span>{line.text}</span>
                    </div>
                  ) : (
                    <pre key={`x-${line.id}`} className="apex-t-help">{line.text}</pre>
                  ),
                )}
                {streaming && (
                  <div className="apex-t-turn apex-t-turn--assistant">
                    {streamText ? (
                      <pre lang="ta">
                        {streamText}
                        <span className="apex-t-cursor" aria-hidden="true">█</span>
                      </pre>
                    ) : (
                      <span className="apex-t-thinking">
                        <span className="apex-t-spinner">{SPINNER[spinner]}</span> thinking...
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="apex-t-divider" />

          <div className="apex-t-prompt-area">
            <div className="apex-t-muted">{streaming ? "Status: streaming..." : "Status: ready"}</div>
            <label className="apex-t-label apex-t-ask" htmlFor="apex-t-prompt">Ask</label>
            <div className="apex-t-input" onClick={() => promptInputRef.current?.focus({ preventScroll: true })}>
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
                onChange={(e) => setPrompt(e.target.value)}
                aria-label="Ask Yazhi"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="apex-t-hints">
              <div>Enter send · /clear reset · /gui exit · Ctrl-C quit</div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
