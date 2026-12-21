"use client";

import React, { useState } from 'react';
import { AppWindow, ArrowRight, KeyRound, X } from 'lucide-react';
import { AppShell } from '../AppShell';

export function AppsPage() {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [credsOpen, setCredsOpen] = useState(false);

  return (
    <AppShell breadcrumb="Apps">
      <section className="px-1">
        <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">Apps</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Manage connected applications and scoped local credentials.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="liquid-panel liquid-panel-primary p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="w-10 h-10 yz-droplet inline-flex items-center justify-center shrink-0"
                  style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                >
                  <AppWindow className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-wordmark text-lg leading-tight">My first app</h2>
                  <p className="font-mono-code text-[11px] text-[var(--text-secondary)]">app_local_94f2a1c0</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[10px] text-[var(--thinai-hue)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9b8cf2]" />
                Local
              </span>
            </header>
            <p className="text-xs text-[var(--text-secondary)]">
              Your personal development application. Connected to your local configuration.
            </p>
          </div>
          <footer className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span>View app details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCredsOpen(true)}
              className="min-h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Manage app credentials</span>
            </button>
          </footer>
        </article>
      </section>

      {detailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setDetailsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">My first app · Details</h2>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="flex flex-col text-xs divide-y divide-[var(--hairline)]">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-secondary)]">App ID</dt>
                <dd className="font-mono-code">app_local_94f2a1c0</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-secondary)]">Gateway</dt>
                <dd className="font-mono-code">localhost:50051 (gRPC)</dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[var(--text-secondary)]">Workspace</dt>
                <dd className="font-bold">Personal Workspace</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {credsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setCredsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">App Credentials</h2>
              <button
                type="button"
                onClick={() => setCredsOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-2xl liquid-cell flex flex-col gap-2">
              <span className="font-mono-label text-[var(--text-muted)]">Bound API Key</span>
              <code className="font-mono-code text-xs">yz_live_••••••••8a4f</code>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCredsOpen(false)}
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
