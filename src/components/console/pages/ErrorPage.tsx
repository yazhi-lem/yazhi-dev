"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Activity, ArrowLeft, Home, Terminal } from 'lucide-react';
import { AuthShell } from '../AuthShell';
import { FloatingBubbles3D } from '../FloatingBubbles3D';
import { useConsole } from '../ConsoleContext';

type ErrorKind = '404' | '403' | '503';

const ERROR_STATES: Record<
  ErrorKind,
  {
    code: ErrorKind;
    titleEn: string;
    titleTa: string;
    descEn: string;
    descTa: string;
    accent: string;
  }
> = {
  '404': {
    code: '404',
    titleEn: 'Lost beyond the five tiṇais.',
    titleTa: 'ஐந்திணைக்கு அப்பால் வழிதவறியது.',
    descEn: 'This page does not exist on Yazhi Console.',
    descTa: 'இந்தப் பக்கம் யாழி கன்சோலில் இல்லை.',
    accent: '#4F46E5',
  },
  '403': {
    code: '403',
    titleEn: 'Access restricted.',
    titleTa: 'அணுகல் தடுக்கப்பட்டது.',
    descEn: 'Your key does not permit this route.',
    descTa: 'இந்தப் பக்கத்திற்கான அனுமதி இல்லை.',
    accent: '#D97706',
  },
  '503': {
    code: '503',
    titleEn: 'Gateway warming up.',
    titleTa: 'நுழைவாயில் தயாராகிறது.',
    descEn: 'Local inference is reloading. Try again shortly.',
    descTa: 'உள்ளூர் கணிப்பொறி தயாராகிறது. சற்று நேரத்தில் முயற்சிக்கவும்.',
    accent: '#0284C7',
  },
};

function InteractivePixelCode({ code, isDark }: { code: ErrorKind; isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 380;
    const h = 114;
    canvas.width = w;
    canvas.height = h;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return;

    octx.clearRect(0, 0, w, h);
    octx.fillStyle = '#000';
    octx.font = '900 98px "IBM Plex Mono", monospace';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(code, w / 2, h / 2 + 3);

    const data = octx.getImageData(0, 0, w, h).data;
    const hues = isDark
      ? ['#A5B4FC', '#818CF8', '#34D399', '#FBBF24', '#38BDF8']
      : ['#4F46E5', '#6366F1', '#059669', '#D97706', '#0284C7'];

    const pixels: { x: number; y: number; color: string; phase: number }[] = [];
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        if (data[(y * w + x) * 4 + 3] > 100) {
          pixels.push({
            x,
            y,
            color: hues[(x + y) % hues.length],
            phase: (x * 0.08 + y * 0.11) % (Math.PI * 2),
          });
        }
      }
    }

    let pointer = { x: -99, y: -99, active: false };
    let raf = 0;
    let t = 0;

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer = {
        x: ((e.clientX - rect.left) / rect.width) * w,
        y: ((e.clientY - rect.top) / rect.height) * h,
        active: true,
      };
    };
    const onLeave = () => {
      pointer.active = false;
    };

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);

    const draw = () => {
      t += 0.06;
      ctx.clearRect(0, 0, w, h);
      for (const p of pixels) {
        let dx = 0;
        let dy = Math.sin(t + p.phase) * 0.7;
        if (pointer.active) {
          const dist = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (dist < 44 && dist > 0.5) {
            const push = (1 - dist / 44) * 14;
            dx += ((p.x - pointer.x) / dist) * push;
            dy += ((p.y - pointer.y) / dist) * push;
          }
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x + dx), Math.round(p.y + dy), 3, 3);
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
    };
  }, [code, isDark]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 380, height: 114, imageRendering: 'pixelated' }}
      className="mx-auto max-w-full cursor-crosshair select-none"
      title="Hover to scatter the Ainthinai pixels"
    />
  );
}

export function ErrorPage({ defaultCode = '404' }: { defaultCode?: ErrorKind }) {
  const { code: paramCode } = useParams();
  const { theme, uiLang } = useConsole();
  const isDark = theme === 'dark';
  const isTa = uiLang === 'ta';

  const initial: ErrorKind =
    paramCode === '403' || paramCode === '503' || paramCode === '404' ? paramCode : defaultCode;
  const [activeCode, setActiveCode] = useState<ErrorKind>(initial);

  const info = ERROR_STATES[activeCode];

  return (
    <AuthShell>
      <FloatingBubbles3D />
      <div className="thinai-modal-glide w-full max-w-2xl px-4 flex flex-col items-center gap-4 text-center">
        {/* Preview Switcher for 404 / 403 / 503 */}
        <div className="flex items-center justify-center gap-1.5">
          {(['404', '403', '503'] as ErrorKind[]).map((c) => {
            const active = activeCode === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCode(c)}
                className={`font-mono-code rounded-full px-3 py-0.5 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'liquid-cell text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={active ? { backgroundColor: ERROR_STATES[c].accent } : undefined}
              >
                {c}
              </button>
            );
          })}
        </div>

        {/* Big Interactive 5-Thinai Pixel Code */}
        <InteractivePixelCode code={activeCode} isDark={isDark} />

        {/* Big Open Headline + Short Simple Line (No Tile Box) */}
        <div className="space-y-2">
          <h1
            className={`text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight ${
              isTa ? 'font-tamil text-2xl sm:text-4xl' : 'font-wordmark'
            }`}
          >
            {isTa ? info.titleTa : info.titleEn}
          </h1>
          <p className={`text-sm sm:text-base text-[var(--text-secondary)] ${isTa ? 'font-tamil' : ''}`}>
            {isTa ? info.descTa : info.descEn}
          </p>
        </div>

        {/* Clean Action Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/console"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
          >
            <Home className="h-3.5 w-3.5" />
            <span>{isTa ? 'முகப்புக்குத் திரும்பு' : 'Back to Overview'}</span>
          </Link>
          <Link
            href="/console/health"
            className="inline-flex items-center gap-1.5 rounded-full liquid-cell liquid-cell-hover px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] transition active:scale-95"
          >
            <Activity className="h-3.5 w-3.5 text-emerald-500" />
            <span>{isTa ? 'கணினி நலம்' : 'System Health'}</span>
          </Link>
          <Link
            href="/console/playground"
            className="inline-flex items-center gap-1.5 rounded-full liquid-cell liquid-cell-hover px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] transition active:scale-95"
          >
            <Terminal className="h-3.5 w-3.5 text-indigo-500" />
            <span>{isTa ? 'சோதனைக் களம்' : 'Playground'}</span>
          </Link>
          <Link
            href="/console/login"
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold tone-gold-text hover:underline"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>{isTa ? 'உள்நுழைவு' : 'Sign in'}</span>
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
