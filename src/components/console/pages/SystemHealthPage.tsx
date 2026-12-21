"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, RefreshCw, Terminal } from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

type GatewayState = 'connected' | 'disconnected' | 'loading' | 'unknown';

const STATE_META: Record<
  GatewayState,
  { label: string; dot: string; tone: string; headline: string; sub: string; uptime: string }
> = {
  connected: {
    label: 'Operational',
    dot: '#16a34a',
    tone: 'tone-ok-text',
    headline: 'All systems operational',
    sub: 'Local gRPC gateway is healthy and serving on localhost:50051',
    uptime: '99.98%',
  },
  disconnected: {
    label: 'Offline',
    dot: '#dc2626',
    tone: 'tone-risk-text',
    headline: 'Gateway unreachable',
    sub: 'Unable to connect to gRPC server on localhost:50051',
    uptime: '0.00%',
  },
  loading: {
    label: 'Checking',
    dot: '#4f46e5',
    tone: 'text-[var(--thinai-hue)]',
    headline: 'Probing local gateway...',
    sub: 'Running gRPC health check on localhost:50051',
    uptime: '--',
  },
  unknown: {
    label: 'Degraded',
    dot: '#d97706',
    tone: 'tone-gold-text',
    headline: 'Reflection unavailable',
    sub: 'Port 50051 responded without gRPC reflection metadata',
    uptime: '--',
  },
};

const COMPONENTS = [
  { name: 'gRPC Gateway', detail: 'localhost:50051 · HTTP/2', region: 'Local', baseMs: 14, uptime: '99.99%' },
  { name: 'Avai Inference', detail: 'Reason & code synthesis', region: 'Bengaluru-01', baseMs: 12, uptime: '99.98%' },
  { name: 'Guru Retrieval', detail: 'Curriculum & RAG engine', region: 'Bengaluru-01', baseMs: 18, uptime: '99.97%' },
  { name: 'Nyaya Compliance', detail: 'Statutory & civic index', region: 'Mumbai-02', baseMs: 15, uptime: '99.99%' },
  { name: 'Yazh Translation', detail: 'Tamil & Indic speech/text', region: 'Chennai-01', baseMs: 11, uptime: '99.98%' },
];

const DAYS = Array.from({ length: 30 }, (_, i) => i);

export function SystemHealthPage() {
  const { uiLang } = useConsole();
  const isTa = uiLang === 'ta';
  const [gwState, setGwState] = useState<GatewayState>('connected');
  const [hoveredBar, setHoveredBar] = useState<{ comp: number; day: number } | null>(null);
  const [jitter, setJitter] = useState(0);
  const [copied, setCopied] = useState(false);

  const meta = STATE_META[gwState];
  const isOnline = gwState === 'connected';

  // Subtle live telemetry jitter every 2.4s when online
  useEffect(() => {
    if (!isOnline) return;
    const id = setInterval(() => {
      setJitter((prev) => (prev === 0 ? 1 : prev === 1 ? -1 : 0));
    }, 2400);
    return () => clearInterval(id);
  }, [isOnline]);

  const handleRefresh = async () => {
    setGwState('loading');
    try {
      const res = await fetch('/api/console/health', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      setGwState(data?.status === 'degraded' ? 'unknown' : 'connected');
    } catch {
      setGwState('disconnected');
    }
  };

  const copyCli = () => {
    navigator.clipboard?.writeText('yazhi serve && grpcurl -plaintext localhost:50051 list');
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <AppShell breadcrumb="System Health">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className={`font-wordmark text-xl sm:text-2xl tracking-tight ${isTa ? 'font-tamil' : ''}`}>
            {isTa ? 'கணினி நிலை' : 'System Health'}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Gateway connectivity, regional latency, and 30-day uptime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-full liquid-cell">
            {(['connected', 'disconnected', 'loading', 'unknown'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setGwState(st)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize cursor-pointer transition-all ${
                  gwState === st
                    ? 'liquid-nav-active text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${gwState === 'loading' ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Top 3D-Lifted Status Banner with Live Sonar Pulse */}
      <section className="liquid-panel health-3d-card px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-4 h-4 flex items-center justify-center shrink-0">
            {isOnline && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full animate-ping opacity-45"
                style={{ backgroundColor: meta.dot, animationDuration: '2.2s' }}
              />
            )}
            <span
              className="relative w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: meta.dot, boxShadow: `0 0 12px ${meta.dot}` }}
            />
          </div>
          <div>
            <h2 className="text-xs font-bold text-[var(--text-primary)]">{meta.headline}</h2>
            <p className="text-[11px] text-[var(--text-secondary)]">{meta.sub}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono-code text-xs tabular-nums shrink-0">
          <div>
            <span className="text-[var(--text-muted)] block text-[9px]">P95 LATENCY</span>
            <strong className="text-[var(--text-primary)] transition-all duration-300">
              {isOnline ? `${14 + jitter} ms` : gwState === 'loading' ? '...' : '--'}
            </strong>
          </div>
          <div className="h-5 w-px bg-[var(--hairline)]" />
          <div>
            <span className="text-[var(--text-muted)] block text-[9px]">30D UPTIME</span>
            <strong className={meta.tone}>{meta.uptime}</strong>
          </div>
        </div>
      </section>

      {/* Live 3D Animated Component Uptime Bars */}
      <section className="liquid-panel divide-y divide-[var(--hairline)] overflow-visible">
        {COMPONENTS.map((comp, idx) => (
          <div
            key={comp.name}
            className="px-4 py-2.5 flex flex-col gap-1.5 transition-colors hover:bg-white/[0.02]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">{comp.name}</span>
                <span className="text-[11px] text-[var(--text-muted)]">· {comp.detail}</span>
              </div>
              <div className="flex items-center gap-3 font-mono-code text-[11px] tabular-nums">
                <span className="text-[var(--text-muted)]">{comp.region}</span>
                <span className="text-[var(--text-secondary)]">
                  {isOnline ? `${comp.baseMs + (idx % 2 === 0 ? jitter : -jitter)} ms` : '--'}
                </span>
                <span className={`font-bold ${meta.tone}`}>{meta.label}</span>
              </div>
            </div>

            {/* Interactive 3D Wave Uptime Bars */}
            <div className="flex items-end gap-1 h-3.5">
              {DAYS.map((d) => {
                const isDegradedDay = isOnline && idx === 2 && d === 19;
                const barColor = !isOnline ? meta.dot : isDegradedDay ? '#d97706' : '#16a34a';
                const isHov = hoveredBar?.comp === idx && hoveredBar?.day === d;
                const daysAgo = 29 - d;
                return (
                  <div
                    key={d}
                    onMouseEnter={() => setHoveredBar({ comp: idx, day: d })}
                    onMouseLeave={() => setHoveredBar(null)}
                    className="relative flex-1 h-full flex items-end cursor-pointer"
                  >
                    {isHov && (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-2 py-0.5 rounded-lg liquid-popover whitespace-nowrap font-mono-code text-[10px] shadow-lg thinai-modal-glide">
                        {daysAgo === 0 ? 'Today' : `${daysAgo}d ago`} ·{' '}
                        {isOnline ? (isDegradedDay ? '99.4% (28 ms)' : `${comp.uptime}`) : meta.label}
                      </div>
                    )}
                    <span
                      className={`w-full rounded-[2px] transition-transform duration-200 ${
                        isOnline ? 'uptime-bar-live' : ''
                      } ${isHov ? '!opacity-100 !scale-y-125 shadow-[0_0_10px_currentColor]' : ''}`}
                      style={{
                        height: isHov ? '100%' : '82%',
                        backgroundColor: barColor,
                        color: barColor,
                        ['--wdelay' as string]: `${d * 0.08 + idx * 0.15}s`,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[9px] font-mono-code text-[var(--text-muted)]">
              <span>30d ago</span>
              <span>{isOnline ? `${comp.uptime} uptime` : 'Offline'}</span>
              <span>Today</span>
            </div>
          </div>
        ))}
      </section>

      {/* Compact CLI Bar */}
      <section className="liquid-panel health-3d-card px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[var(--thinai-hue)] shrink-0" />
          <code className="font-mono-code text-xs text-[var(--text-secondary)] truncate">
            yazhi serve &amp;&amp; grpcurl -plaintext localhost:50051 list
          </code>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyCli}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer transition-transform active:scale-95"
          >
            {copied ? <Check className="w-3.5 h-3.5 tone-ok-text" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy CLI'}</span>
          </button>
          <Link
            href="/console/docs"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full liquid-cell liquid-cell-hover text-xs font-bold tone-gold-text"
          >
            <span>Docs</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
