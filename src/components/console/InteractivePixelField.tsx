"use client";

import React, { useEffect, useRef } from 'react';
import { useConsole } from './ConsoleContext';

interface Ripple {
  x: number;
  y: number;
  born: number;
}

interface TrailPoint {
  x: number;
  y: number;
  born: number;
}

const PIXEL_COLORS_DARK = ['#818cf8', '#d3b36a', '#5eb37e', '#63aee0', '#f28b82'];
const PIXEL_COLORS_LIGHT = ['#4F46E5', '#b45309', '#197352', '#25648f', '#d9534f'];
const TAMIL_GLYPHS = ['அ', 'ஆ', 'இ', 'ழ', 'க', 'ஞ'];

/**
 * Full-viewport cursor-reactive pixel matrix with fading wake trail,
 * click-ripple waves, and occasional Tamil micro-glyphs on peak activation.
 */
export function InteractivePixelField() {
  const { theme } = useConsole();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = theme === 'dark';
    const palette = isDark ? PIXEL_COLORS_DARK : PIXEL_COLORS_LIGHT;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const step = 18;
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Ripple[] = [];
    const trail: TrailPoint[] = [];
    let lastTrailAt = 0;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      const now = performance.now();
      if (!reducedMotion && now - lastTrailAt > 28) {
        trail.push({ x: e.clientX, y: e.clientY, born: now });
        if (trail.length > 12) trail.shift();
        lastTrailAt = now;
      }
    };

    const onLeave = () => {
      pointer.active = false;
    };

    const onDown = (e: MouseEvent) => {
      if (reducedMotion) return;
      ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
      if (ripples.length > 6) ripples.shift();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousedown', onDown, { passive: true });

    const draw = (now: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Prune expired ripples (1000ms) and trail points (460ms)
      while (ripples.length > 0 && now - ripples[0].born > 1000) {
        ripples.shift();
      }
      while (trail.length > 0 && now - trail[0].born > 460) {
        trail.shift();
      }

      const t = now * 0.0018;
      const cols = Math.ceil(w / step);
      const rows = Math.ceil(h / step);

      ctx.font = '700 9px "Baloo Thambi 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r++) {
        const y = r * step + 9;
        for (let c = 0; c < cols; c++) {
          const x = c * step + 9;
          const hash = ((c * 73856093) ^ (r * 19349663)) >>> 0;

          // Subtle ambient shimmer
          const isSparseNode = hash % 3 === 0;
          let alpha = isSparseNode
            ? (isDark ? 0.05 : 0.04) + 0.03 * Math.sin(t + (hash % 17))
            : isDark
            ? 0.018
            : 0.015;

          let energy = 0;
          let size = 2;
          let color = isDark ? '#94a3b8' : '#64748b';

          // Cursor proximity illumination (160px radius)
          if (pointer.active && !reducedMotion) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 25600) {
              const dist = Math.sqrt(distSq);
              const strength = 1 - dist / 160;
              const eased = strength * strength;
              energy = Math.max(energy, eased);
              alpha += eased * (isDark ? 0.42 : 0.32);
              if (strength > 0.62) size = 4;
              else if (strength > 0.3) size = 3;
              color = palette[hash % palette.length];
            }
          }

          // Fading pointer wake trail
          if (!reducedMotion) {
            for (let i = 0; i < trail.length; i++) {
              const tp = trail[i];
              const age = (now - tp.born) / 460;
              const dx = x - tp.x;
              const dy = y - tp.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < 6400) {
                const boost = (1 - Math.sqrt(distSq) / 80) * (1 - age);
                energy = Math.max(energy, boost * 0.65);
                alpha += boost * (isDark ? 0.24 : 0.18);
                size = Math.max(size, 3);
                color = palette[(hash + i) % palette.length];
              }
            }
          }

          // Click ripple wave
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const age = (now - rp.born) / 1000;
            const radius = age * 300;
            const dist = Math.hypot(x - rp.x, y - rp.y);
            const band = Math.abs(dist - radius);
            if (band < 28) {
              const wave = (1 - band / 28) * (1 - age);
              energy = Math.max(energy, wave);
              alpha += wave * (isDark ? 0.48 : 0.36);
              size = Math.max(size, wave > 0.45 ? 4 : 3);
              color = palette[(hash + k) % palette.length];
            }
          }

          if (alpha > 0.015) {
            ctx.globalAlpha = Math.min(0.62, alpha);
            ctx.fillStyle = color;

            // Render sparse Tamil micro-glyph on high-energy nodes
            if (energy > 0.52 && hash % 7 === 0) {
              ctx.fillText(TAMIL_GLYPHS[hash % TAMIL_GLYPHS.length], x, y);
            } else {
              const half = Math.floor(size / 2);
              ctx.fillRect(x - half, y - half, size, size);
            }
          }
        }
      }

      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousedown', onDown);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 blur-[1.5px]"
    />
  );
}
