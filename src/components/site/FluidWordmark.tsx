"use client";
import { useEffect, useRef } from "react";

type Point = { x: number; y: number };
type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  seed: number;
  size: number;
  tone: number;
};

const COLORS: [number, number, number][] = [
  [211, 179, 106], // gold
  [248, 245, 239], // cream
  [111, 168, 255], // sky cobalt
  [24, 64, 216], // cobalt
];

function colorAt(t: number): [number, number, number] {
  const scaled = ((t % 1) + 1) % 1 * (COLORS.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = COLORS[i];
  const b = COLORS[Math.min(COLORS.length - 1, i + 1)];
  return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
}

/** Footer wordmark: a live particle-fluid sculpture that morphs between
    யாழி and YAZHI, drifting with a little noise and reacting to the cursor. */
export function FluidWordmark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    let hasSize = false;
    let particles: Particle[] = [];
    let targets: Point[][] = [[], []];
    let shape = 0;
    let lastSwitch = performance.now();
    const mouse = { x: -9999, y: -9999, active: false };

    const sampleText = (text: string, isTamil: boolean): Point[] => {
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.floor(w));
      off.height = Math.max(1, Math.floor(h));
      const octx = off.getContext("2d");
      if (!octx) return [];
      const family = isTamil
        ? '"Baloo Thambi 2", "Noto Serif Tamil", serif'
        : '"Playfair Display", Georgia, serif';
      octx.font = `italic 700 100px ${family}`;
      const baseWidth = octx.measureText(text).width || 100;
      const fontSize = Math.min(h * 0.84, (w * 0.8 * 100) / baseWidth, 350);
      octx.clearRect(0, 0, w, h);
      octx.font = `italic 700 ${fontSize}px ${family}`;
      octx.fillStyle = "#fff";
      octx.textAlign = "right";
      octx.textBaseline = "middle";
      octx.fillText(text, w * 0.965, h * 0.58);
      const data = octx.getImageData(0, 0, off.width, off.height).data;
      const gap = Math.max(2, Math.round(Math.min(w, h) / 185));
      const pts: Point[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          const idx = (Math.floor(y) * off.width + Math.floor(x)) * 4;
          if (data[idx + 3] > 120) pts.push({ x, y });
        }
      }
      return pts;
    };

    const resample = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targets = [sampleText("யாழி", true), sampleText("YAZHI", false)];
      const maxCount = Math.min(4600, Math.max(targets[0].length, targets[1].length, 900));
      if (!hasSize || particles.length !== maxCount) {
        particles = Array.from({ length: maxCount }, (_, i) => ({
          x: w / 2 + (Math.random() - 0.5) * w,
          y: h / 2 + (Math.random() - 0.5) * h,
          vx: 0,
          vy: 0,
          seed: i * 0.37 + Math.random() * 6,
          size: 0.72 + Math.random() * 0.95,
          tone: Math.random(),
        }));
        hasSize = true;
      } else {
        for (const p of particles) {
          p.x = Math.min(w - 4, Math.max(4, p.x));
          p.y = Math.min(h - 4, Math.max(4, p.y));
        }
      }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      // switch Tamil ↔ English every ~4.4s
      if (!reduced && now - lastSwitch > 5600) {
        shape = (shape + 1) % 2;
        lastSwitch = now;
      }
      const transition = reduced ? 0 : Math.min(1, (now - lastSwitch) / 1700);
      const morph = Math.sin(transition * Math.PI);
      const current = targets[shape];
      const time = now / 1000;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const target = current.length
          ? current[Math.min(current.length - 1, Math.floor((i / particles.length) * current.length))]
          : { x: w / 2, y: h / 2 };
        const tx = target.x + Math.sin(time * 0.9 + p.seed) * 1.5;
        const ty = target.y + Math.cos(time * 0.8 + p.seed * 1.4) * 1.5;
        p.vx += (tx - p.x) * 0.0105;
        p.vy += (ty - p.y) * 0.0105;
        const swirl = 0.016 + morph * 0.05;
        p.vx += Math.sin(time * 1.05 + p.seed) * swirl + morph * Math.cos(p.seed * 2.3) * 0.05;
        p.vy += Math.cos(time * 1.2 + p.seed) * swirl + morph * Math.sin(p.seed * 2.1) * 0.05;

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 120 && dist > 0.01) {
            const force = (1 - dist / 120) * 2.6;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }
        p.vx *= 0.925;
        p.vy *= 0.925;
        p.x += p.vx;
        p.y += p.vy;

        const grad = p.tone * 0.55 + (p.x / Math.max(1, w)) * 0.75;
        const [r, g, b] = colorAt(grad);
        const alpha = 0.58 + 0.4 * Math.abs(Math.sin(time * 0.7 + p.seed));
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      if (reduced) return;
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      resample();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };
    const onPointerLeave = () => {
      mouse.active = false;
    };

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(start, 150);
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", onResize);

    let cancelled = false;
    const boot = () => {
      if (cancelled) return;
      start();
    };
    if (document.fonts?.ready) void document.fonts.ready.then(boot).catch(boot);
    else boot();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (resizeTimer) clearTimeout(resizeTimer);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="site-footer__wordmark">
      <span className="sr-only">யாழி · Yazhi</span>
      <canvas ref={canvasRef} className="site-footer__wordmark-canvas" aria-hidden="true" />
    </div>
  );
}
