"use client";
import { useEffect, useRef } from "react";

type Particle = {
  hx: number; // home x
  hy: number; // home y
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  seed: number;
  color: string;
  alpha: number;
};

const PALETTE = {
  gold: [211, 179, 106] as const,
  cobalt: [24, 64, 216] as const,
  cream: [248, 245, 239] as const,
};

function colorFor(index: number): { color: string; alpha: number } {
  // ~25% gold, ~30% cobalt, ~45% cream/soft white — deterministic distribution
  const bucket = (index * 37 + 11) % 100;
  const rgb = bucket < 25 ? PALETTE.gold : bucket < 55 ? PALETTE.cobalt : PALETTE.cream;
  const alpha = 0.55 + (((index * 53 + 7) % 36) / 100); // 0.55 – 0.90
  return { color: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`, alpha };
}

/** High-density microscopic particle wordmark: யாழி anchored along the
    bottom edge. Soft drift + cursor repulsion + spring return, static under
    prefers-reduced-motion. */
export function FluidWordmark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let raf = 0;
    let last = performance.now();
    let destroyed = false;
    const mouse = { x: -9999, y: -9999, active: false };

    const sampleGlyphs = () => {
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.floor(w));
      off.height = Math.max(1, Math.floor(h));
      const octx = off.getContext("2d");
      if (!octx) return [] as { x: number; y: number }[];

      const text = "யாழி";
      const family = '"Baloo Thambi 2", "Noto Serif Tamil", serif';
      const padX = Math.max(20, w * 0.03);
      const padY = Math.max(10, h * 0.08);
      const maxW = Math.max(80, w * 0.56);
      const maxH = Math.max(60, h - padY * 2);
      octx.font = `700 100px ${family}`;
      const base = octx.measureText(text).width || 100;
      let fontSize = Math.min((maxW * 100) / base, 320);
      // measure the real glyph box and fit it inside the canvas with padding
      octx.font = `700 ${fontSize}px ${family}`;
      let m = octx.measureText(text);
      let boxW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width;
      let boxH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || fontSize;
      if (boxH > maxH) {
        fontSize *= maxH / boxH;
        octx.font = `700 ${fontSize}px ${family}`;
        m = octx.measureText(text);
        boxW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width;
        boxH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || fontSize;
      }
      if (boxW > maxW) {
        fontSize *= maxW / boxW;
        octx.font = `700 ${fontSize}px ${family}`;
        m = octx.measureText(text);
        boxW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width;
        boxH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || fontSize;
      }
      const availH = h - padY * 2;
      const top = padY + Math.max(0, (availH - boxH) / 2);
      const baselineY = top + m.actualBoundingBoxAscent;
      octx.clearRect(0, 0, w, h);
      octx.font = `700 ${fontSize}px ${family}`;
      octx.fillStyle = "#fff";
      octx.textAlign = "right";
      octx.textBaseline = "alphabetic";
      octx.fillText(text, w - padX, baselineY);

      const image = octx.getImageData(0, 0, off.width, off.height).data;
      const gap = 2;
      const points: { x: number; y: number }[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          const idx = (Math.floor(y) * off.width + Math.floor(x)) * 4;
          if (image[idx + 3] > 110) points.push({ x, y });
        }
      }
      // cap to a refined density while keeping full glyph coverage
      const maxCount = 8000;
      if (points.length > maxCount) {
        const stride = points.length / maxCount;
        return Array.from({ length: maxCount }, (_, i) => points[Math.min(points.length - 1, Math.floor(i * stride))]);
      }
      return points;
    };

    const rebuild = () => {
      const prev = particles;
      const pts = sampleGlyphs();
      const count = Math.max(pts.length, 1);
      const next: Particle[] = new Array(count);
      for (let i = 0; i < count; i++) {
        const p = pts[i % pts.length];
        const jitterX = ((i * 19 + 3) % 7) / 7 - 0.5;
        const jitterY = ((i * 29 + 5) % 7) / 7 - 0.5;
        const hx = p.x + jitterX * 0.9;
        const hy = p.y + jitterY * 0.9;
        const existing = prev[i];
        const { color, alpha } = colorFor(i);
        next[i] = {
          hx,
          hy,
          x: existing ? existing.x : hx,
          y: existing ? existing.y : hy,
          vx: 0,
          vy: 0,
          size: 0.7 + (((i * 13 + 2) % 8) / 10) * 0.7,
          seed: i * 0.19 + ((i * 7) % 11) * 0.31,
          color,
          alpha,
        };
      }
      particles = next;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuild();
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      for (const p of particles) {
        const driftX = Math.sin(t * 0.55 + p.seed) * 1.4 + Math.sin(t * 0.23 + p.seed * 1.7) * 0.8;
        const driftY = Math.cos(t * 0.47 + p.seed * 1.3) * 1.2;
        const tx = p.hx + driftX;
        const ty = p.hy + driftY;

        // spring return toward home
        p.vx += (tx - p.x) * 0.085;
        p.vy += (ty - p.y) * 0.085;

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 105 && dist > 0.01) {
            const force = (1 - dist / 105) * 5.5;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }
        // damped integration (delta-time scaled)
        const damp = Math.pow(0.86, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
      }

      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = reduced ? 0.85 : p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (!reduced) raf = requestAnimationFrame(draw);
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

    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (reduced) draw(last);
      else raf = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(() => {
      resize();
      start();
    });
    ro.observe(canvas);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const init = () => {
      if (destroyed) return;
      resize();
      start();
    };
    if (document.fonts?.ready) void document.fonts.ready.then(init).catch(init);
    else init();

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div className="site-footer__wordmark">
      <span className="sr-only">யாழி · Yazhi</span>
      <canvas ref={canvasRef} className="site-footer__wordmark-canvas" aria-hidden="true" />
    </div>
  );
}
