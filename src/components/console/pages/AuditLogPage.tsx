"use client";

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Info,
  Search,
} from 'lucide-react';
import { AppShell } from '../AppShell';

type LogTab = 'all' | 'models' | 'keys' | 'access' | 'gateway' | 'security';
type CategoryTag = 'API KEYS' | 'MODELS' | 'ACCESS' | 'SECURITY' | 'GATEWAY' | 'WORKSPACE';

interface AuditEntry {
  id: string;
  timestamp: string;
  eventCode: string;
  eventDetail: string;
  tab: Exclude<LogTab, 'all'>;
  category: CategoryTag;
  actor: string;
  context: string;
  origin: string;
  status: 'Success';
}

/** No audit feed is connected yet. An audit log must never show invented rows,
    so this stays empty until yazhi-api serves one. */
const AUDIT_LOGS: AuditEntry[] = [];

const CATEGORY_STYLE: Record<CategoryTag, string> = {
  'API KEYS': 'bg-indigo-500/12 border-indigo-500/25 text-indigo-400',
  MODELS: 'bg-emerald-500/12 border-emerald-500/25 tone-ok-text',
  ACCESS: 'bg-sky-500/12 border-sky-500/25 text-sky-400',
  SECURITY: 'bg-amber-500/12 border-amber-500/25 tone-gold-text',
  GATEWAY: 'bg-cyan-500/12 border-cyan-500/25 text-cyan-400',
  WORKSPACE: 'bg-slate-500/12 border-slate-500/25 text-[var(--text-secondary)]',
};

export function AuditLogPage() {
  const [tab, setTab] = useState<LogTab>('all');
  const [dateRange, setDateRange] = useState('7d');
  const [actorFilter, setActorFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AUDIT_LOGS.filter((row) => {
      if (tab !== 'all' && row.tab !== tab) return false;
      if (actorFilter !== 'All' && row.actor !== actorFilter) return false;
      if (q) {
        const hay = `${row.eventCode} ${row.eventDetail} ${row.actor} ${row.context} ${row.origin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tab, actorFilter, search]);

  const handleExport = (fmt: 'csv' | 'json') => {
    const content =
      fmt === 'json'
        ? JSON.stringify(filteredLogs, null, 2)
        : [
            'Timestamp,Event,Category,Actor,Context,Origin,Status',
            ...filteredLogs.map(
              (r) =>
                `"${r.timestamp}","${r.eventCode} · ${r.eventDetail}","${r.category}","${r.actor}","${r.context}","${r.origin}","${r.status}"`
            ),
          ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yazhi-audit-log.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    showToast(`Exported ${filteredLogs.length} audit events (${fmt.toUpperCase()})`);
  };

  return (
    <AppShell breadcrumb="Audit Log">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-brand text-2xl sm:text-[30px] tracking-tight leading-tight">Audit Log</h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-0.5">
            Session activity, model inference and security events, once an audit feed is connected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <div className="relative">
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={() => setExportMenuOpen((o) => !o)}
              className="disabled:opacity-45 disabled:cursor-not-allowed min-h-9 px-3.5 rounded-full liquid-cell liquid-cell-hover font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export logs ▾</span>
            </button>
            {exportMenuOpen && (
              <div className="absolute right-0 mt-2 w-40 liquid-popover rounded-xl p-1.5 z-30">
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  className="w-full px-3 py-1.5 rounded-lg text-xs font-bold text-left hover:bg-white/5 cursor-pointer"
                >
                  Export as CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('json')}
                  className="w-full px-3 py-1.5 rounded-lg text-xs font-bold text-left hover:bg-white/5 cursor-pointer"
                >
                  Export as JSON
                </button>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* Category Filter Tabs + Search & Dropdowns */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 px-1">
        <div className="inline-flex flex-wrap items-center p-1 rounded-full liquid-cell gap-0.5 self-start">
          {(
            [
              { id: 'all', label: 'All events' },
              { id: 'models', label: 'Model inference' },
              { id: 'keys', label: 'API keys' },
              { id: 'access', label: 'Access & Team' },
              { id: 'gateway', label: 'System & Gateway' },
              { id: 'security', label: 'Security' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors focus:!outline-none ${
                  active ? 'shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                    : undefined
                }
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="liquid-select px-3 py-1.5 rounded-full text-xs font-bold"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>

          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="liquid-select px-3 py-1.5 rounded-full text-xs font-bold"
          >
            <option value="All">All users</option>
          </select>

          <div className="relative w-full sm:w-48 rounded-full liquid-cell px-3.5 py-1.5 flex items-center">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter log..."
              className="w-full bg-transparent border-0 p-0 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:ring-0 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Main Audit Table */}
      <section className="liquid-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline)]">
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">TIMESTAMP</th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  ACTIVITY EVENT
                </th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">CATEGORY</th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  ACTOR / USER
                </th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  RESOURCE &amp; CONTEXT
                </th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">IP / ORIGIN</th>
                <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)] text-right">
                  STATUS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-xs">
              {filteredLogs.map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3.5 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                    {row.timestamp}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="font-mono-code font-bold text-[var(--text-primary)]">
                      {row.eventCode}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)]">· {row.eventDetail}</span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-md border font-mono-label !text-[9.5px] font-bold ${
                        CATEGORY_STYLE[row.category]
                      }`}
                    >
                      {row.category}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold whitespace-nowrap">{row.actor}</td>
                  <td className="px-5 py-3.5 font-mono-code text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                    {row.context}
                  </td>
                  <td className="px-5 py-3.5 font-mono-code text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    {row.origin}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11px] font-bold tone-ok-text">
                      ✓ {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-xs text-[var(--text-muted)]">
                    No audit events.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="px-5 py-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>{filteredLogs.length} events</span>
        </footer>
      </section>

      <section className="liquid-panel px-4 py-3 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-[var(--thinai-hue)] shrink-0" />
        <span>No audit feed is connected to this console yet, so there are no events to show or export.</span>
      </section>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-full liquid-popover flex items-center gap-2 text-xs font-bold shadow-xl">
          <CheckCircle2 className="w-4 h-4 tone-ok-text" />
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}
