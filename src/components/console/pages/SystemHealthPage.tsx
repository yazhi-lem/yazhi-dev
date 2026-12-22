"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

/** What GET /api/console/health answers. Everything on this page comes from it:
    a value yazhi-api did not report is shown as "Not reported", never guessed. */
interface HealthReply {
  mode: 'live' | 'degraded' | 'unreachable' | 'local-preview';
  timestamp?: string;
  upstream?: {
    status?: string;
    version?: string;
    region?: string;
    uptimeSeconds?: number;
    services?: { name: string; status: string; latencyMs?: number }[];
  };
}

type View = HealthReply['mode'] | 'loading';

const VIEW: Record<View, { tone: string; headline: string; sub: string }> = {
  loading: { tone: 'var(--text-muted)', headline: 'Checking yazhi-api...', sub: 'Waiting for an answer.' },
  live: { tone: '#16a34a', headline: 'yazhi-api answered', sub: 'The values below are what it reported.' },
  degraded: { tone: '#d97706', headline: 'yazhi-api reported a problem', sub: 'It answered, but not with a healthy status.' },
  unreachable: { tone: '#dc2626', headline: 'yazhi-api is unreachable', sub: 'It is configured, but the health check failed.' },
  'local-preview': { tone: 'var(--text-muted)', headline: 'Not connected', sub: 'No yazhi-api address is configured for this console.' },
};

const NOT_REPORTED = 'Not reported';

async function fetchHealth(): Promise<HealthReply> {
  try {
    const res = await fetch('/api/console/health', { cache: 'no-store' });
    const data = (await res.json()) as HealthReply;
    return data.mode in VIEW ? data : { mode: 'unreachable' };
  } catch {
    return { mode: 'unreachable' };
  }
}

export function SystemHealthPage() {
  const isTa = useConsole().uiLang === 'ta';
  const [reply, setReply] = useState<HealthReply | null>(null);

  useEffect(() => {
    let active = true;
    void fetchHealth().then((next) => {
      if (active) setReply(next);
    });
    return () => { active = false; };
  }, []);

  const refresh = useCallback(() => {
    setReply(null);
    void fetchHealth().then(setReply);
  }, []);

  const view = VIEW[reply?.mode ?? 'loading'];
  const upstream = reply?.upstream;
  const services = upstream?.services ?? [];
  const facts = [
    ['Status', upstream?.status],
    ['Version', upstream?.version],
    ['Region', upstream?.region],
    ['Uptime', upstream?.uptimeSeconds === undefined ? undefined : `${upstream.uptimeSeconds} s`],
    ['Checked at', reply?.timestamp],
  ] as const;

  return (
    <AppShell breadcrumb="System Health">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className={`font-wordmark text-xl sm:text-2xl tracking-tight ${isTa ? 'font-tamil' : ''}`}>
            {isTa ? 'கணினி நிலை' : 'System Health'}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">What yazhi-api reports about itself.</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={reply === null}
          className="min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reply === null ? 'animate-spin motion-reduce:animate-none' : ''}`} />
          <span>Refresh</span>
        </button>
      </section>

      <section className="liquid-panel px-4 py-3 flex items-center gap-3" role="status">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: view.tone }} aria-hidden="true" />
        <div>
          <h2 className="text-xs font-bold text-[var(--text-primary)]">{view.headline}</h2>
          <p className="text-[11px] text-[var(--text-secondary)]">{view.sub}</p>
        </div>
      </section>

      <section className="liquid-panel divide-y divide-[var(--hairline)]">
        {facts.map(([label, value]) => (
          <div key={label} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-muted)]">{label}</span>
            <span className="font-mono-code">{value ?? NOT_REPORTED}</span>
          </div>
        ))}
      </section>

      <section className="liquid-panel divide-y divide-[var(--hairline)]">
        <h2 className="px-4 py-2.5 text-xs font-bold">Services</h2>
        {services.length === 0 && <p className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{NOT_REPORTED}</p>}
        {services.map((service) => (
          <div key={service.name} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <span className="font-bold">{service.name}</span>
            <span className="font-mono-code">
              {service.status}
              {service.latencyMs === undefined ? '' : ` · ${service.latencyMs} ms`}
            </span>
          </div>
        ))}
      </section>
    </AppShell>
  );
}
