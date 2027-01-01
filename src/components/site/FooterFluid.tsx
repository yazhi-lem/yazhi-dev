"use client";
import { useEffect, useRef } from "react";

type Mote = {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  drift: number;
  tone: number;
};

const TONES: [number, number, number][] = [
  [211, 179, 106],
  [248, 245, 239],
  [111, 168, 255],
  [24, 64, 216],
];

function tone(t: number, alpha: number): string {
  const s = ((t % 1) + 1) % 1 * (TONES.length - 1);
  const i = Math.floor(s);
  const f = s - i;
  const a = TONES[i];
  const b = TONES[Math.min(TONES.length - 1, i + 1)];
  return `rgba(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)}, ${alpha})`;
}

/** Premium full-footer fluid: soft drifting aurora pools plus hundreds of
    tiny particles advected by a slow, smooth curl field. No lines, no jank. */
export function FooterFluid() {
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
    let last = performance.now();

    const motes: Mote[] = Array.from({ length: 260 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.55 + Math.random() * 1.15,
      speed: 0.008 + Math.random() * 0.014,
      phase: i * 1.7 + Math.random() * 6.28,
      drift: 0.4 + Math.random() * 0.9,
      tone: Math.random(),
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);

      // soft aurora fluid pools (slow, premium, no edges)
      const pools = [
        { x: 0.2 + Math.sin(t * 0.09) * 0.05, y: 0.55 + Math.cos(t * 0.07) * 0.12, r: 0.62, c: [211, 179, 106], a: 0.14 },
        { x: 0.76 + Math.cos(t * 0.07) * 0.06, y: 0.48 + Math.sin(t * 0.08) * 0.11, r: 0.68, c: [24, 64, 216], a: 0.19 },
        { x: 0.48 + Math.sin(t * 0.06 + 2) * 0.09, y: 0.32 + Math.cos(t * 0.05) * 0.08, r: 0.45, c: [111, 168, 255], a: 0.1 },
        { x: 0.9 + Math.sin(t * 0.08 + 3.4) * 0.04, y: 0.7 + Math.cos(t * 0.06) * 0.07, r: 0.4, c: [248, 245, 239], a: 0.06 },
      ];
      for (const p of pools) {
        const cx = p.x * w;
        const cy = p.y * h;
        const rad = p.r * Math.max(w, h) * 0.6;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${p.c[0]}, ${p.c[1]}, ${p.c[2]}, ${p.a})`);
        g.addColorStop(0.55, `rgba(${p.c[0]}, ${p.c[1]}, ${p.c[2]}, ${p.a * 0.35})`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // tiny particles flowing on a smooth curl-like drift field
      ctx.globalCompositeOperation = "lighter";
      for (const m of motes) {
        const ang =
          Math.sin(m.x * m.drift * 3.1 + t * 0.25 + m.phase) * 1.4 +
          Math.cos(m.y * m.drift * 2.6 - t * 0.2 + m.phase * 0.7) * 1.1;
        m.x += Math.cos(ang) * m.speed * dt * 1.6;
        m.y += Math.sin(ang) * m.speed * dt * 1.25 - m.speed * dt * 0.35;
        if (m.x < -0.02) m.x = 1.02;
        if (m.x > 1.02) m.x = -0.02;
        if (m.y < -0.02) m.y = 1.02;
        if (m.y > 1.02) m.y = -0.02;

        const twinkle = 0.45 + 0.55 * Math.sin(t * 0.9 + m.phase * 2.1);
        const px = m.x * w;
        const py = m.y * h;
        const alpha = 0.18 + 0.42 * Math.abs(twinkle);
        ctx.fillStyle = tone(m.tone * 0.55 + m.x * 0.55 + t * 0.02, alpha);
        ctx.beginPath();
        ctx.arc(px, py, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      if (!reduced) raf = requestAnimationFrame(drawFrame);
    };

    resize();
    last = performance.now();
    raf = requestAnimationFrame(drawFrame);
    const onResize = () => {
      resize();
      if (reduced) drawFrame(last);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="site-footer__fluid" aria-hidden="true" />;
}
