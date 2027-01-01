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
  group: number;
  alpha: number;
};

const PALETTE = {
  gold: [211, 179, 106] as const,
  cobalt: [24, 64, 216] as const,
  cream: [248, 245, 239] as const,
};

function colorFor(index: number): { color: string; group: number; alpha: number } {
  // ~25% gold, ~30% cobalt, ~45% cream/soft white — deterministic distribution
  const bucket = (index * 37 + 11) % 100;
  const group = bucket < 25 ? 0 : bucket < 55 ? 1 : 2;
  const rgb = group === 0 ? PALETTE.gold : group === 1 ? PALETTE.cobalt : PALETTE.cream;
  const alpha = 0.58 + (((index * 53 + 7) % 33) / 100); // 0.58 – 0.90
  return { color: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`, group, alpha };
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
      const padY = Math.max(10, h * 0.08);
      const maxW = Math.max(120, w * 0.88);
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
      octx.textAlign = "center";
      octx.textBaseline = "alphabetic";
      octx.fillText(text, w / 2, baselineY);

      const image = octx.getImageData(0, 0, off.width, off.height).data;
      const gap = 1.8;
      const points: { x: number; y: number }[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          const idx = (Math.floor(y) * off.width + Math.floor(x)) * 4;
          if (image[idx + 3] > 110) points.push({ x, y });
        }
      }
      // cap to a refined density while keeping full glyph coverage
      const maxCount = 7200;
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
        const { color, group, alpha } = colorFor(i);
        next[i] = {
          hx,
          hy,
          x: existing ? existing.x : hx,
          y: existing ? existing.y : hy,
          vx: 0,
          vy: 0,
          size: 0.72 + (((i * 13 + 2) % 8) / 10) * 0.78,
          seed: i * 0.19 + ((i * 7) % 11) * 0.31,
          color,
          group,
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

    let rippleX = 0;
    let rippleY = 0;
    let rippleAge = 99;
    const draw = (now: number) => {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      if (rippleAge < 2.5) rippleAge += dt;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const driftX = Math.sin(t * 0.55 + p.seed) * 1.35 + Math.sin(t * 0.23 + p.seed * 1.7) * 0.75;
        const driftY = Math.cos(t * 0.47 + p.seed * 1.3) * 1.2;
        const tx = p.hx + driftX;
        const ty = p.hy + driftY;

        p.vx += (tx - p.x) * 0.09;
        p.vy += (ty - p.y) * 0.09;

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 11804 && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const falloff = 1 - dist / 108;
            const force = falloff * 5.2;
            // push outward + gentle tangential swirl for a fluid, live feel
            p.vx += (dx / dist) * force - (dy / dist) * falloff * 2.1;
            p.vy += (dy / dist) * force + (dx / dist) * falloff * 2.1;
          }
        }
        if (rippleAge < 1.6) {
          const rd = 220 * rippleAge;
          const dx = p.x - rippleX;
          const dy = p.y - rippleY;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - rd);
          if (band < 26 && dist > 0.01) {
            const push = (1 - band / 26) * (1 - rippleAge / 1.6) * 3.4;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push;
          }
        }

        const damp = Math.pow(0.855, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
      }

      // draw cream core first, then cobalt depth, then gold accents on top
      const order = [2, 1, 0];
      ctx.globalCompositeOperation = "lighter";
      for (const g of order) {
        ctx.fillStyle = g === 0 ? "rgba(211, 179, 106, 0.82)" : g === 1 ? "rgba(24, 64, 216, 0.78)" : "rgba(248, 245, 239, 0.84)";
        ctx.beginPath();
        for (const p of particles) {
          if (p.group !== g) continue;
          ctx.rect(p.x, p.y, p.size, p.size);
        }
        ctx.fill();
      }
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
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      rippleX = e.clientX - rect.left;
      rippleY = e.clientY - rect.top;
      rippleAge = 0;
      mouse.x = rippleX;
      mouse.y = rippleY;
      mouse.active = true;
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
    canvas.addEventListener("pointerdown", onPointerDown);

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
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <div className="site-footer__wordmark">
      <span className="sr-only">யாழி · Yazhi</span>
      <canvas ref={canvasRef} className="site-footer__wordmark-canvas" aria-hidden="true" />
    </div>
  );
}
