"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

type TerminalLine = { id: number; role: "mark" | "you"; text: string };

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"] as const;
const PROGRESS_FRAMES: { at: number; value: number }[] = [
  { at: 0, value: 20 },
  { at: 700, value: 45 },
  { at: 1600, value: 69 },
  { at: 2500, value: 94 },
  { at: 3400, value: 100 },
];
const BOOT_MS = 3500;

/** Animated braille/dot-matrix Yazhi emblem for the terminal header. */
function DotMatrixEmblem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 46;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const circles = [
      { cx: 15, cy: 11, r: 6.4 },
      { cx: 31, cy: 12, r: 7.6 },
      { cx: 23, cy: 30, r: 10.4 },
    ];
    type Dot = { x: number; y: number; phase: number; base: number };
    const dots: Dot[] = [];
    for (let y = 3; y <= 44; y += 4) {
      for (let x = 3; x <= 44; x += 4) {
        const inside = circles.some((c) => Math.hypot(x - c.cx, y - c.cy) <= c.r);
        if (inside) dots.push({ x, y, phase: (x * 1.7 + y * 2.3) % 6.28, base: 0.55 + ((x + y) % 5) * 0.08 });
      }
    }
    const draw = (time: number) => {
      ctx.clearRect(0, 0, size, size);
      for (const d of dots) {
        const pulse = reduced ? 0 : 0.26 * Math.sin(time * 1.9 + d.phase) + 0.12 * Math.sin(time * 0.8 - d.phase);
        const b = Math.max(0.18, Math.min(1, d.base + pulse));
        const r = 1.15 + b * 0.35;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${Math.round(213 * b + 40)}, ${Math.round(188 * b + 36)}, ${Math.round(132 * b + 28)}, ${0.45 + 0.55 * b})`;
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
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const replyEndRef = useRef<HTMLDivElement>(null);

  const lastReply = useMemo(() => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "mark") return history[i].text;
    }
    return "";
  }, [history]);

  // Stage 1: boot animation (~3.5s), fresh on every mount (GUI → TUI toggle)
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

  // Stage 1 spinner, 80ms per glyph
  useEffect(() => {
    if (stage !== 1) return;
    const id = setInterval(() => setSpinner((i) => (i + 1) % SPINNER.length), 80);
    return () => clearInterval(id);
  }, [stage]);

  // keep keyboard focus inside the terminal through every stage change
  useEffect(() => {
    if (stage === 2) keyInputRef.current?.focus();
    else if (stage === 3) promptInputRef.current?.focus();
    else rootRef.current?.focus();
  }, [stage]);

  // keep the newest reply visible
  useEffect(() => {
    if (stage === 3) replyEndRef.current?.scrollIntoView({ block: "end" });
  }, [stage, lastReply, streamText]);

  const phase = progress < 35 ? "starting apex" : progress < 75 ? "preparing interface" : "warming up";

  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      onExit();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (stage === 1) {
        setStage(2);
      } else if (stage === 2) {
        setProgress(20);
        setStage(1);
      }
      return;
    }
    if (e.key === "Enter" && stage === 2) {
      e.preventDefault();
      setStage(3);
      return;
    }
    if (e.key === "Enter" && stage === 3) {
      e.preventDefault();
      const text = prompt.trim();
      if (!text) return;
      setPrompt("");
      onSend(text);
    }
  };

  const submitPrompt = () => {
    const text = prompt.trim();
    if (!text) return;
    setPrompt("");
    onSend(text);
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
        <section className="apex-t-body apex-t-boot" aria-live="polite">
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
          <button type="button" className="apex-t-skip" onClick={() => setStage(2)}>
            Esc / click to skip
          </button>
        </section>
      )}

      {stage === 2 && (
        <section className="apex-t-body apex-t-signin">
          <h3 className="apex-t-h">Sign in</h3>
          <div className="apex-t-muted">Circle API key</div>
          <label className="apex-t-label" htmlFor="apex-t-key">API key</label>
          <div className="apex-t-input" onClick={() => keyInputRef.current?.focus()}>
            <span className={apiKey ? "apex-t-masked" : "apex-t-placeholder"}>
              {apiKey ? "*".repeat(apiKey.length) : "Paste YAZHI_API_KEY"}
            </span>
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
          <div className="apex-t-hints">
            <div>Endpoint 127.0.0.1:36061</div>
            <div>Enter continues · Esc back · Ctrl-C exit</div>
          </div>
        </section>
      )}

      {stage === 3 && (
        <section className="apex-t-body apex-t-ready">
          <div className="apex-t-output">
            <div className="apex-t-muted">Circle: not connected</div>
            <div className="apex-t-h">Reply</div>
            {streaming && streamText ? (
              <pre className="apex-t-reply">
                {streamText}
                <span className="apex-t-cursor" aria-hidden="true">█</span>
              </pre>
            ) : lastReply ? (
              <pre className="apex-t-reply">{lastReply}</pre>
            ) : (
              <div className="apex-t-dim">(no reply yet)</div>
            )}
            <div ref={replyEndRef} />
          </div>
          <div className="apex-t-divider" />
          <div className="apex-t-prompt-area">
            <div className="apex-t-muted">Status: ready</div>
            <label className="apex-t-label apex-t-ask" htmlFor="apex-t-prompt">Ask</label>
            <div className="apex-t-input" onClick={() => promptInputRef.current?.focus()}>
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
            <button type="button" className="apex-t-sr-submit" onClick={submitPrompt} aria-label="Send prompt" />
            <div className="apex-t-hints">
              <div>Enter send · Ctrl-C quit</div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
