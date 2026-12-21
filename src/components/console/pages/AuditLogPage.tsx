"use client";

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Info,
  Plus,
  Search,
  ShieldCheck,
  Webhook,
  X,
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

const AUDIT_LOGS: AuditEntry[] = [
  {
    id: 'a1',
    timestamp: 'Today, 14:32:05 IST',
    eventCode: 'api_key.created',
    eventDetail: 'Created development key dev_avai_03',
    tab: 'keys',
    category: 'API KEYS',
    actor: 'Aarav Krishnan',
    context: 'Key ID: yaz_...03b',
    origin: '127.0.0.1 (Local)',
    status: 'Success',
  },
  {
    id: 'a2',
    timestamp: 'Today, 13:18:42 IST',
    eventCode: 'model.inference',
    eventDetail: '/v1/avai/reason (Avai-70B)',
    tab: 'models',
    category: 'MODELS',
    actor: 'Aarav Krishnan',
    context: '112 tokens · 340ms',
    origin: '10.240.0.12 (Node)',
    status: 'Success',
  },
  {
    id: 'a3',
    timestamp: 'Today, 11:04:15 IST',
    eventCode: 'team.member_invited',
    eventDetail: 'Invited meera@yazhi.ai as Admin',
    tab: 'access',
    category: 'ACCESS',
    actor: 'Aarav Krishnan',
    context: 'Role: Admin',
    origin: '127.0.0.1 (Local)',
    status: 'Success',
  },
  {
    id: 'a4',
    timestamp: 'Yesterday, 18:40:11 IST',
    eventCode: 'security.2fa_enforced',
    eventDetail: 'Enforced 2FA workspace-wide',
    tab: 'security',
    category: 'SECURITY',
    actor: 'Aarav Krishnan',
    context: 'Policy: Strict 2FA',
    origin: '127.0.0.1 (Local)',
    status: 'Success',
  },
  {
    id: 'a5',
    timestamp: 'Yesterday, 15:22:30 IST',
    eventCode: 'gateway.node_connected',
    eventDetail: 'Connected gRPC node',
    tab: 'gateway',
    category: 'GATEWAY',
    actor: 'System',
    context: 'localhost:50051 (gRPC)',
    origin: '10.240.0.12 (Node)',
    status: 'Success',
  },
  {
    id: 'a6',
    timestamp: '10 Dec, 16:15:02 IST',
    eventCode: 'api_key.revoked',
    eventDetail: 'Revoked legacy_key_02',
    tab: 'keys',
    category: 'API KEYS',
    actor: 'Aarav Krishnan',
    context: 'Key ID: yaz_...92a',
    origin: '127.0.0.1 (Local)',
    status: 'Success',
  },
  {
    id: 'a7',
    timestamp: '09 Dec, 10:42:18 IST',
    eventCode: 'workspace.limit_updated',
    eventDetail: 'Spend limit set to ₹1,00,000',
    tab: 'access',
    category: 'WORKSPACE',
    actor: 'Aarav Krishnan',
    context: 'Auto-pause enabled',
    origin: '127.0.0.1 (Local)',
    status: 'Success',
  },
];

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
  const [page, setPage] = useState(1);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [webhookOpen, setWebhookOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('https://siem.internal.yazhi.ai/v1/syslog');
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
            Searchable session activity, model inference logs, security events, and compliance trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              className="min-h-9 px-3.5 rounded-full liquid-cell liquid-cell-hover font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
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

          <button
            type="button"
            onClick={() => setWebhookOpen(true)}
            className="min-h-9 px-4 rounded-full font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Configure Webhook</span>
          </button>
        </div>
      </section>

      {/* 4 Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <article className="liquid-panel p-4 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Total events</span>
          <p className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums">1,428</p>
          <span className="text-[11px] font-bold tone-ok-text">+18.4% vs last 7 days</span>
        </article>

        <article className="liquid-panel p-4 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Inference calls</span>
          <p className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums">1,284</p>
          <span className="text-[11px] text-[var(--text-secondary)]">Avai, Guru, Yazh, Nyaya</span>
        </article>

        <article className="liquid-panel p-4 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Security events</span>
          <p className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums">14</p>
          <span className="text-[11px] text-[var(--text-secondary)]">2FA, API Key lifecycle</span>
        </article>

        <article className="liquid-panel p-4 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Compliance status</span>
          <p className="text-lg sm:text-xl font-extrabold tracking-tight">DPDP Compliant</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold tone-ok-text">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero data egress</span>
          </span>
        </article>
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
            <option value="Aarav Krishnan">Aarav Krishnan</option>
            <option value="System">System</option>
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
                    No audit events match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="px-5 py-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>Showing 1–{filteredLogs.length} of 1,428 events</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg liquid-cell text-xs font-bold disabled:opacity-45 cursor-pointer"
            >
              Previous
            </button>
            <span className="font-mono-code text-[11px]">Page {page} of 204</span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(204, p + 1))}
              className="px-3 py-1 rounded-lg liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
            >
              Next
            </button>
          </div>
        </footer>
      </section>

      {/* Bottom DPDP Compliance Banner */}
      <section className="liquid-panel px-4 py-3 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
        <Info className="w-4 h-4 text-[var(--thinai-hue)] shrink-0" />
        <span>
          <strong>Note:</strong> Audit logs are stored locally and encrypted on your sovereign node in compliance with Indian DPDP frameworks.
        </span>
      </section>

      {/* Configure SIEM Webhook Modal */}
      {webhookOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setWebhookOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setWebhookOpen(false);
              showToast('SIEM webhook streaming configured');
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4 thinai-modal-glide"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Webhook className="w-4 h-4 text-[var(--thinai-hue)]" />
                <h2 className="text-base font-extrabold">Configure SIEM Webhook</h2>
              </div>
              <button
                type="button"
                onClick={() => setWebhookOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">
                SYSLOG / HTTPS ENDPOINT
              </span>
              <input
                required
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl liquid-cell font-mono-code text-xs"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWebhookOpen(false)}
                className="px-4 py-2 rounded-full liquid-cell text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Save webhook
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-full liquid-popover flex items-center gap-2 text-xs font-bold shadow-xl">
          <CheckCircle2 className="w-4 h-4 tone-ok-text" />
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}
