"use client";
import { useEffect, useRef } from "react";

/** Full-footer fluid field: thin flowing aurora lines and slow drifting dust. */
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
    let startTime = performance.now();

    const dust = Array.from({ length: 55 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.5,
      speed: 0.012 + Math.random() * 0.026,
      phase: i * 0.7 + Math.random() * 6,
      alpha: 0.12 + Math.random() * 0.3,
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

    const palette: [number, number, number][] = [
      [211, 179, 106],
      [248, 245, 239],
      [111, 168, 255],
      [24, 64, 216],
    ];
    const mix = (t: number) => {
      const scaled = ((t % 1) + 1) % 1 * (palette.length - 1);
      const i = Math.floor(scaled);
      const f = scaled - i;
      const a = palette[i];
      const b = palette[Math.min(palette.length - 1, i + 1)];
      return `rgba(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)}, `;
    };

    const draw = (now: number) => {
      const t = (now - startTime) / 1000;
      ctx.clearRect(0, 0, w, h);

      // soft aurora pools
      const blobs = [
        { x: 0.22 + Math.sin(t * 0.11) * 0.06, y: 0.42 + Math.cos(t * 0.09) * 0.12, c: "rgba(211, 179, 106, 0.16)", r: 0.46 },
        { x: 0.75 + Math.cos(t * 0.08) * 0.07, y: 0.5 + Math.sin(t * 0.1) * 0.1, c: "rgba(24, 64, 216, 0.2)", r: 0.5 },
        { x: 0.5 + Math.sin(t * 0.06 + 1.2) * 0.08, y: 0.3 + Math.cos(t * 0.07) * 0.08, c: "rgba(111, 168, 255, 0.1)", r: 0.36 },
      ];
      for (const b of blobs) {
        const cx = b.x * w;
        const cy = b.y * h;
        const rad = b.r * Math.max(w, h) * 0.65;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, b.c);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // thin flowing lines across the full footer
      const lines = 8;
      for (let li = 0; li < lines; li++) {
        const credit = li / (lines - 1);
        const baseY = h * (0.2 + credit * 0.66);
        const amp1 = h * (0.035 + (li % 3) * 0.018);
        const amp2 = h * (0.02 + (li % 2) * 0.012);
        const freq1 = 0.0024 + credit * 0.0026;
        const freq2 = 0.0045 + (1 - credit) * 0.002;
        const speed1 = 0.32 + li * 0.045;
        const speed2 = 0.5 + (li % 3) * 0.08;
        const phase = li * 1.37;
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, `${mix(credit * 0.7 + 0.1 + Math.sin(t * 0.15 + li) * 0.08)}0)`);
        grad.addColorStop(0.4, `${mix(credit * 0.5 + 0.2 + Math.cos(t * 0.12 + li) * 0.08)}0.42)`);
        grad.addColorStop(0.72, `${mix(0.35 + credit * 0.4 + Math.sin(t * 0.1 + li) * 0.1)}0.32)`);
        grad.addColorStop(1, `${mix(credit * 0.8 + 0.05)}0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = li % 4 === 0 ? 1.35 : 0.9;
        ctx.beginPath();
        const step = Math.max(5, Math.floor(w / 240));
        for (let x = -step; x <= w + step; x += step) {
          const y =
            baseY +
            Math.sin(x * freq1 + t * speed1 + phase) * amp1 +
            Math.sin(x * freq2 - t * speed2 + phase * 1.7) * amp2 +
            Math.sin(x * freq1 * 0.5 + t * 0.18 + li) * amp2 * 0.8;
          if (x <= 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // slow dust motes
      for (const d of dust) {
        const px = ((d.x + t * d.speed * 0.08) % 1) * w;
        const py = ((d.y - t * d.speed * 0.05 + 1) % 1) * h;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.8 + d.phase);
        ctx.fillStyle = `rgba(248, 245, 239, ${d.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    resize();
    startTime = performance.now();
    raf = requestAnimationFrame(draw);
    const onResize = () => resize();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="site-footer__fluid" aria-hidden="true" />;
}
