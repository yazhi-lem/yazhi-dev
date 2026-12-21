"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Check, CheckCircle2, LogOut, Repeat, User } from 'lucide-react';
import { AuthShell } from '../AuthShell';
import { useConsole } from '../ConsoleContext';

export function WorkspaceSelectionPage() {
  const { setWorkspace } = useConsole();
  const [selected, setSelected] = useState<'personal' | 'company'>('personal');
  const router = useRouter();

  const chooseAndGo = (ws: 'personal' | 'company', path: string) => {
    setWorkspace(ws);
    router.push(path);
  };

  return (
    <AuthShell
      rightSlot={
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline text-xs text-[var(--text-secondary)] font-mono-code">
            aarav@yazhi.ai
          </span>
          <Link
            href="/console/login?signedOut=1"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all active:scale-95"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign out</span>
          </Link>
        </div>
      }
    >
      <div className="thinai-modal-glide w-full max-w-4xl flex flex-col gap-4">
        {/* Heading */}
        <div className="text-center max-w-lg mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full liquid-cell text-[var(--thinai-hue)] font-mono-label !text-[10px] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--thinai-hue)]" />
            Step 1 of 2 · Workspace Selection
          </div>
          <h1 className="font-wordmark text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Where would you like to work?
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
            Choose a workspace to continue to your Yazhi Console.
          </p>
        </div>

        {/* Two Selectable Liquid-Glass Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Personal Workspace Card */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelected('personal')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('personal');
              }
            }}
            className={`liquid-panel p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
              selected === 'personal' ? 'ring-1 ring-[var(--thinai-hue)] border-[var(--thinai-rim)]' : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <span
                  className="w-10 h-10 yz-droplet inline-flex items-center justify-center shrink-0"
                  style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                >
                  <User className="w-4 h-4" />
                </span>
                {selected === 'personal' && (
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>

              <h2 className="text-base font-extrabold text-[var(--text-primary)]">Personal Workspace</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                For individual developers, researchers, and solo builders exploring Indian sovereign AI.
              </p>

              <div className="mt-3.5 pt-3 border-t border-[var(--hairline)]">
                <p className="font-mono-label !text-[10px] text-[var(--text-muted)] mb-2">
                  Included capabilities
                </p>
                <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                  {[
                    'Personal API keys & individual balance',
                    'AI Playground & model testing',
                    'Personal apps & prototypes',
                    'Direct access to Avai, Guru, Nyaya & Yazh',
                    'Private usage analytics',
                  ].map((cap) => (
                    <li key={cap} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--thinai-hue)] shrink-0" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                chooseAndGo('personal', '/console/onboarding/personal');
              }}
              className="w-full min-h-9 px-4 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
              style={
                selected === 'personal'
                  ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                  : undefined
              }
            >
              <span>Continue to Personal Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Company Workspace Card */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelected('company')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('company');
              }
            }}
            className={`liquid-panel p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
              selected === 'company' ? 'ring-1 ring-[var(--thinai-hue)] border-[var(--thinai-rim)]' : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <span
                  className="w-10 h-10 yz-droplet inline-flex items-center justify-center shrink-0"
                  style={{ ['--droplet-tint' as string]: '#5ba4d6' }}
                >
                  <Building2 className="w-4 h-4" />
                </span>
                {selected === 'company' && (
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>

              <h2 className="text-base font-extrabold text-[var(--text-primary)]">Company Workspace</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                For teams, startups, and enterprises running sovereign AI infrastructure together.
              </p>

              <div className="mt-3.5 pt-3 border-t border-[var(--hairline)]">
                <p className="font-mono-label !text-[10px] text-[var(--text-muted)] mb-2">
                  Included capabilities
                </p>
                <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                  {[
                    'Shared team workspace & RBAC',
                    'Centralized company billing & INR credits',
                    'Shared API keys & applications',
                    'Team usage & audit logs',
                    'Sovereign infrastructure & data isolation',
                  ].map((cap) => (
                    <li key={cap} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--thinai-hue)] shrink-0" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                chooseAndGo('company', '/console/onboarding/company');
              }}
              className={`w-full min-h-9 px-4 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 active:scale-[0.98] ${
                selected === 'company'
                  ? 'hover:brightness-110'
                  : 'liquid-cell liquid-cell-hover text-[var(--text-primary)]'
              }`}
              style={
                selected === 'company'
                  ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                  : undefined
              }
            >
              <span>Continue to Company Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Footer Switch Note */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)] px-1">
          <p className="flex items-center gap-2">
            <Repeat className="w-3.5 h-3.5 text-[var(--thinai-hue)]" />
            <span>Switch between Personal and Company workspaces anytime from the sidebar.</span>
          </p>
          <button
            type="button"
            onClick={() => chooseAndGo('company', '/')}
            className="font-bold tone-gold-text hover:underline cursor-pointer"
          >
            Already have a company workspace? Open console →
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
