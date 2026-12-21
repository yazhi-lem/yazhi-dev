"use client";

import React, { useEffect, useRef } from 'react';

function spawnPopDroplets(
  b: { x: number; y: number; size: number; tint: string },
  droplets: Array<{ x: number; y: number; vx: number; vy: number; r: number; life: number; color: string }>,
  rings: Array<{ x: number; y: number; r: number; maxR: number; life: number; color: string }>,
) {
  const rad = b.size / 2;
  const count = 16;
  for (let d = 0; d < count; d++) {
    const ang = (d / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const speed = 1.6 + Math.random() * 2.5;
    droplets.push({
      x: b.x + Math.cos(ang) * rad * 0.7,
      y: b.y + Math.sin(ang) * rad * 0.7,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 0.7,
      r: 1.5 + Math.random() * 2.2,
      life: 1,
      color: d % 3 === 0 ? '#FFFFFF' : b.tint,
    });
  }
  rings.push({
    x: b.x,
    y: b.y,
    r: rad * 0.85,
    maxR: rad * 1.75,
    life: 1,
    color: b.tint,
  });
}

interface BubbleState {
  x: number;
  y: number;
  size: number;
  vy: number;
  vxBase: number;
  phase: number;
  wobbleAmp: number;
  wobbleFreq: number;
  tint: string;
  lane: number;
  popped: boolean;
  respawnTimer: number;
}

interface BurstDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color: string;
}

interface BurstRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: string;
}

const TINTS = ['#818cf8', '#4f9d6b', '#d3b36a', '#5ba4d6', '#d97706'];
const BUBBLE_COUNT = 12;

function playPopSound(size: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = Math.max(220, 580 - size * 5);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.35, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // AudioContext blocked or unavailable
  }
}

/**
 * Authentic yz-droplet water-droplet bubbles with 60fps natural floating physics,
 * varied sizes across horizontal lanes, and realistic radial mist/ring pop bursts.
 */
export function FloatingBubbles3D() {
  const elRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const statesRef = useRef<BubbleState[]>([]);
  const dropletsRef = useRef<BurstDroplet[]>([]);
  const ringsRef = useRef<BurstRing[]>([]);

  useEffect(() => {
    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const canvas = burstCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      if (canvas) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const makeBubble = (lane: number, randomY: boolean): BubbleState => {
      const size = 18 + ((lane * 11) % 6) * 7 + Math.round(Math.random() * 6); // 18px..59px
      const laneW = w / BUBBLE_COUNT;
      return {
        x: laneW * (lane + 0.2 + Math.random() * 0.6),
        y: randomY
          ? (h / BUBBLE_COUNT) * ((lane * 5) % BUBBLE_COUNT) + Math.random() * (h / BUBBLE_COUNT)
          : h + size + 20 + Math.random() * 80,
        size,
        vy: 0.28 + (60 - size) * 0.008 + Math.random() * 0.12,
        vxBase: (Math.random() - 0.5) * 0.12,
        phase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.28 + Math.random() * 0.35,
        wobbleFreq: 0.01 + Math.random() * 0.009,
        tint: TINTS[lane % TINTS.length],
        lane,
        popped: false,
        respawnTimer: 0,
      };
    };

    statesRef.current = Array.from({ length: BUBBLE_COUNT }, (_, i) => makeBubble(i, true));

    const pointer = { x: -999, y: -999, active: false };
    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    let t = 0;

    const loop = () => {
      t += 1;
      const list = statesRef.current;

      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const el = elRefs.current[i];

        if (b.popped) {
          b.respawnTimer -= 1;
          if (b.respawnTimer <= 0) {
            list[i] = makeBubble(b.lane, false);
          }
          if (el) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
          continue;
        }

        b.y -= b.vy;
        b.x += b.vxBase + Math.sin(t * b.wobbleFreq + b.phase) * b.wobbleAmp;

        // Soft separation so bubbles stay cleanly spaced
        for (let j = i + 1; j < list.length; j++) {
          const o = list[j];
          if (o.popped) continue;
          const dx = b.x - o.x;
          const dy = b.y - o.y;
          const dist = Math.hypot(dx, dy);
          const minGap = (b.size + o.size) * 0.5 + 30;
          if (dist < minGap && dist > 0.5) {
            const push = ((minGap - dist) / minGap) * 0.16;
            b.x += (dx / dist) * push;
            b.y += (dy / dist) * push;
            o.x -= (dx / dist) * push;
            o.y -= (dy / dist) * push;
          }
        }

        // Gentle cursor breeze displacement
        if (pointer.active) {
          const dx = b.x - pointer.x;
          const dy = b.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const minD = b.size * 0.5 + 75;
          if (dist < minD && dist > 1) {
            const force = ((minD - dist) / minD) * 0.85;
            b.x += (dx / dist) * force;
            b.y += (dy / dist) * force;
          }
        }

        if (b.y < -b.size - 24) {
          list[i] = makeBubble(b.lane, false);
        }
        if (b.x < -b.size) b.x = w + b.size;
        if (b.x > w + b.size) b.x = -b.size;

        if (el) {
          const cur = list[i];
          const breathe = 1 + Math.sin(t * 0.03 + cur.phase) * 0.025;
          el.style.width = `${cur.size}px`;
          el.style.height = `${cur.size}px`;
          el.style.setProperty('--droplet-tint', cur.tint);
          el.style.opacity = '0.86';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate3d(${cur.x - cur.size / 2}px, ${cur.y - cur.size / 2}px, 0) scale(${breathe}, ${1 / breathe})`;
        }
      }

      // Render crisp pop burst rings & droplets on overlay canvas
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        ringsRef.current = ringsRef.current.filter((rg) => rg.life > 0.03);
        for (const rg of ringsRef.current) {
          rg.r += (rg.maxR - rg.r) * 0.24;
          rg.life *= 0.84;
          ctx.save();
          ctx.globalAlpha = rg.life * 0.7;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        dropletsRef.current = dropletsRef.current.filter((dp) => dp.life > 0.04);
        for (const dp of dropletsRef.current) {
          dp.x += dp.vx;
          dp.y += dp.vy;
          dp.vy += 0.09;
          dp.vx *= 0.96;
          dp.life *= 0.91;
          ctx.save();
          ctx.globalAlpha = dp.life * 0.9;
          ctx.fillStyle = dp.color;
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, dp.r * dp.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  const handlePop = (idx: number) => {
    const b = statesRef.current[idx];
    if (!b || b.popped) return;
    b.popped = true;
    b.respawnTimer = 55;
    playPopSound(b.size);
    spawnPopDroplets(b, dropletsRef.current, ringsRef.current);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[18] overflow-hidden" aria-hidden="true">
      <canvas ref={burstCanvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />
      {Array.from({ length: BUBBLE_COUNT }, (_, idx) => (
        <button
          key={idx}
          ref={(el) => {
            elRefs.current[idx] = el;
          }}
          type="button"
          tabIndex={-1}
          onClick={() => handlePop(idx)}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            willChange: 'transform, opacity',
          }}
          className="yz-droplet cursor-pointer"
        />
      ))}
    </div>
  );
}
