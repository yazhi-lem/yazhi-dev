"use client";

import React, { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { AppShell } from '../AppShell';
import { ThinaiCheerBurst } from '../ThinaiCheerBurst';

interface ApiKeyRow {
  id: string;
  name: string;
  masked: string;
  full: string;
  created: string;
  lastUsed: string;
  workspace: string;
  status: 'Active' | 'Revoked';
}

const INITIAL_KEYS: ApiKeyRow[] = [
  {
    id: '1',
    name: 'Production Gateway',
    masked: 'yz_live_••••••••8a4f',
    full: 'yz_live_94f2a1c08a4f',
    created: '12 Nov 2026',
    lastUsed: '2 mins ago',
    workspace: 'Personal Workspace',
    status: 'Active',
  },
  {
    id: '2',
    name: 'Indic Support Bot',
    masked: 'yz_live_••••••••3c19',
    full: 'yz_live_71e0b2a43c19',
    created: '24 Nov 2026',
    lastUsed: '18 mins ago',
    workspace: 'Personal Workspace',
    status: 'Active',
  },
  {
    id: '3',
    name: 'Local CLI Dev',
    masked: 'yz_dev_••••••••91e2',
    full: 'yz_dev_44a8d9b091e2',
    created: '01 Dec 2026',
    lastUsed: 'Yesterday',
    workspace: 'Personal Workspace',
    status: 'Active',
  },
];

export function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyRow[]>(INITIAL_KEYS);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyRow | null>(null);
  const [cheerKey, setCheerKey] = useState<{ name: string; value: string; seq: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/console/keys', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || data?.mode !== 'live' || !Array.isArray(data.keys)) return;
        setKeys(
          data.keys.map((k: Record<string, unknown>, idx: number) => ({
            id: String(k.id ?? idx + 1),
            name: String(k.name ?? 'API Key'),
            masked: String(k.masked ?? 'yz_live_••••'),
            full: String(k.masked ?? 'yz_live_••••'),
            created: String(k.created ?? ''),
            lastUsed: String(k.lastUsed ?? ''),
            workspace: String(k.services ?? 'Personal Workspace'),
            status: k.status === 'revoked' ? 'Revoked' : 'Active',
          }))
        );
      })
      .catch(() => {
        // stay on local-preview keys
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (row: ApiKeyRow) => {
    navigator.clipboard?.writeText(revealed[row.id] ? row.full : row.masked);
    setCopiedId(row.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const suffix = Math.random().toString(16).slice(2, 6);
    const fullKey = `yz_live_${Math.random().toString(16).slice(2, 10)}${suffix}`;
    const created: ApiKeyRow = {
      id: String(Date.now()),
      name: newKeyName.trim(),
      masked: `yz_live_••••••••${suffix}`,
      full: fullKey,
      created: '10 Dec 2026',
      lastUsed: 'Just now',
      workspace: 'Personal Workspace',
      status: 'Active',
    };
    setKeys((prev) => [created, ...prev]);
    setNewKeyName('');
    setCreateOpen(false);
    setCheerKey({ name: created.name, value: fullKey, seq: Date.now() });
  };

  const confirmRevoke = () => {
    if (!revokeTarget) return;
    setKeys((prev) =>
      prev.map((k) => (k.id === revokeTarget.id ? { ...k, status: 'Revoked' } : k))
    );
    setRevokeTarget(null);
  };

  return (
    <AppShell breadcrumb="API Keys">
      {cheerKey && (
        <ThinaiCheerBurst
          key={cheerKey.seq}
          keyName={cheerKey.name}
          keyValue={cheerKey.value}
          onDone={() => setCheerKey(null)}
        />
      )}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">API Keys</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Manage credentials for accessing Yazhi services.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold self-start sm:self-auto cursor-pointer"
          style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create API Key</span>
        </button>
      </section>

      <section className="liquid-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline)]">
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Key name</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Key identifier</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Created</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Last used</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Workspace</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">Status</th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-xs">
              {keys.map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3 font-extrabold whitespace-nowrap">{row.name}</td>
                  <td className="px-5 py-3 font-mono-code text-xs text-[var(--text-secondary)] whitespace-nowrap">
                    {revealed[row.id] ? row.full : row.masked}
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                    {row.created}
                  </td>
                  <td className="px-5 py-3 text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                    {row.lastUsed}
                  </td>
                  <td className="px-5 py-3 text-xs whitespace-nowrap">{row.workspace}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[10px] whitespace-nowrap ${
                        row.status === 'Active' ? 'tone-ok-text' : 'tone-risk-text'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRevealed((p) => ({ ...p, [row.id]: !p[row.id] }))}
                        aria-label="Reveal identifier"
                        className="p-2 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
                      >
                        {revealed[row.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(row)}
                        aria-label="Copy key"
                        className="p-2 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
                      >
                        {copiedId === row.id ? (
                          <Check className="w-3.5 h-3.5 tone-ok-text" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(row)}
                        aria-label="Revoke key"
                        className="p-2 rounded-full liquid-cell liquid-cell-hover tone-risk-text cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Create API Key</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label text-[var(--text-muted)]">Key name</span>
              <input
                autoFocus
                type="text"
                required
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="e.g. Staging Backend"
                className="px-4 py-2.5 rounded-2xl liquid-cell text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-full liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Create key
              </button>
            </div>
          </form>
        </div>
      )}

      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setRevokeTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4"
          >
            <h2 className="text-lg font-extrabold">Revoke &quot;{revokeTarget.name}&quot;?</h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Any applications or gRPC clients using <code className="font-mono-code">{revokeTarget.masked}</code> will immediately lose access.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-full liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRevoke}
                className="px-5 py-2 rounded-full text-xs font-bold bg-[#dc2626] text-white cursor-pointer"
              >
                Revoke key
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
