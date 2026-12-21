"use client";

import { useEffect, useRef } from 'react';
import { useConsole } from './ConsoleContext';

interface PixelYazhiWordmarkProps {
  widthPx?: number;
  heightPx?: number;
  textColorOverride?: string;
}

interface Particle {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  delay: number;
}

function sampleWordPixels(
  text: string,
  font: string,
  width: number,
  height: number,
  step: number
): { x: number; y: number }[] {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#000';
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, 2, height / 2 + 1);

  const img = ctx.getImageData(0, 0, width, height).data;
  const pts: { x: number; y: number }[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = img[(y * width + x) * 4 + 3];
      if (alpha > 90) {
        pts.push({ x, y });
      }
    }
  }
  return pts;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function PixelYazhiWordmark({
  widthPx = 86,
  heightPx = 34,
  textColorOverride,
}: PixelYazhiWordmarkProps) {
  const { theme } = useConsole();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const swapRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = widthPx * dpr;
    canvas.height = heightPx * dpr;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const textColor =
      textColorOverride || (theme === 'dark' ? '#f8f5ef' : '#0f172a');

    const enFont = '700 22px "Playfair Display", Georgia, serif';
    const taFont = '700 18px "Noto Serif Tamil", "Baloo Thambi 2", system-ui, sans-serif';
    const step = 2;

    const enPts = sampleWordPixels('Yazhi', enFont, widthPx, heightPx, step);
    const taPts = sampleWordPixels('யாழி', taFont, widthPx, heightPx, step);

    let isTamil = false;
    let animating = false;
    let animStart = 0;
    let particles: Particle[] = [];
    let rafId = 0;

    const buildParticles = (fromPts: { x: number; y: number }[], toPts: { x: number; y: number }[]) => {
      const count = Math.max(fromPts.length, toPts.length);
      if (count === 0) return [];
      const list: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const s = fromPts[i % fromPts.length];
        const t = toPts[i % toPts.length];
        const waveDelay = (s.x / widthPx) * 0.28;
        list.push({ sx: s.x, sy: s.y, tx: t.x, ty: t.y, delay: waveDelay });
      }
      return list;
    };

    const drawRestText = (tamil: boolean) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, widthPx, heightPx);
      ctx.fillStyle = textColor;
      ctx.font = tamil ? taFont : enFont;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(tamil ? 'யாழி' : 'Yazhi', 2, heightPx / 2 + 1);
    };

    const renderFrame = (now: number) => {
      if (!animating) {
        drawRestText(isTamil);
        return;
      }

      const duration = 760;
      const raw = (now - animStart) / duration;

      if (raw >= 1) {
        animating = false;
        drawRestText(isTamil);
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, widthPx, heightPx);
      ctx.fillStyle = textColor;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = Math.min(1, Math.max(0, (raw - p.delay) / (1 - 0.28)));
        const k = easeInOutCubic(localT);
        const arcY = Math.sin(k * Math.PI) * ((i % 2 === 0 ? -1 : 1) * 3.5);
        const x = p.sx + (p.tx - p.sx) * k;
        const y = p.sy + (p.ty - p.sy) * k + arcY;
        ctx.fillRect(Math.round(x), Math.round(y), step - 0.3, step - 0.3);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const startSwap = () => {
      if (reducedMotion || animating) return;
      const fromPts = isTamil ? taPts : enPts;
      const toPts = isTamil ? enPts : taPts;
      isTamil = !isTamil;
      particles = buildParticles(fromPts, toPts);
      animating = true;
      animStart = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    swapRef.current = startSwap;
    drawRestText(isTamil);

    const interval = setInterval(startSwap, 3800);

    return () => {
      clearInterval(interval);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [theme, widthPx, heightPx, textColorOverride]);

  return (
    <canvas
      ref={canvasRef}
      onMouseEnter={() => swapRef.current?.()}
      aria-label="Yazhi — யாழி"
      style={{ width: widthPx, height: heightPx }}
      className="block shrink-0 cursor-pointer select-none"
    />
  );
}
