"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Building2, KeyRound, PlusCircle, ShieldCheck } from 'lucide-react';
import { AuthShell } from '../AuthShell';
import { useConsole } from '../ConsoleContext';

export function CompanyOnboardingPage() {
  const { setWorkspace } = useConsole();
  const router = useRouter();

  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [orgName, setOrgName] = useState('Yazhi Labs Pvt Ltd');
  const [wsName, setWsName] = useState('Yazhi Production AI');
  const [workEmail, setWorkEmail] = useState('aarav@yazhi.ai');
  const [role, setRole] = useState('Founder / CTO');
  const [size, setSize] = useState('11–50');
  const [inviteCode, setInviteCode] = useState('YZH-BLR-4829');

  const submitCompany = (e: React.FormEvent) => {
    e.preventDefault();
    setWorkspace('company');
    router.push('/console');
  };

  return (
    <AuthShell
      rightSlot={
        <Link
          href="/console/workspaces"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all active:scale-95"
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Change workspace</span>
        </Link>
      }
    >
      <div className="thinai-modal-glide w-full max-w-2xl flex flex-col gap-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full liquid-cell text-[var(--thinai-hue)] font-mono-label !text-[10px] mb-2">
            <Building2 className="w-3 h-3" />
            <span>Company Workspace · Team Onboarding</span>
          </div>
          <h1 className="font-wordmark text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Set up your company workspace.
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Create a shared sovereign AI workspace for your organization or join an existing team via invitation.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full liquid-cell">
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`flex items-center justify-center gap-2 rounded-full py-2 px-4 text-xs font-bold transition-all cursor-pointer active:scale-[0.98] ${
              tab === 'create'
                ? 'liquid-nav-active text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create a Company Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('join')}
            className={`flex items-center justify-center gap-2 rounded-full py-2 px-4 text-xs font-bold transition-all cursor-pointer active:scale-[0.98] ${
              tab === 'join'
                ? 'liquid-nav-active text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Join an Existing Company</span>
          </button>
        </div>

        {tab === 'create' ? (
          <form onSubmit={submitCompany} className="liquid-panel p-5 sm:p-6 flex flex-col gap-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--text-primary)]">Organization name</span>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--text-primary)]">Workspace name</span>
                <input
                  type="text"
                  required
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--text-primary)]">Work email</span>
                <input
                  type="email"
                  required
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  className="font-mono-code w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--text-primary)]">Your role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="liquid-select w-full rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option>Founder / CTO</option>
                  <option>Engineering Lead</option>
                  <option>ML / AI Engineer</option>
                  <option>Platform Administrator</option>
                  <option>Product Developer</option>
                </select>
              </label>
            </div>

            <div>
              <span className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">Company size</span>
              <div className="grid grid-cols-4 gap-2">
                {['2–10', '11–50', '51–250', '250+'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                      size === sz
                        ? 'liquid-nav-active text-[var(--text-primary)]'
                        : 'liquid-cell liquid-cell-hover text-[var(--text-secondary)]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--hairline)] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setWorkspace('company');
                  router.push('/console');
                }}
                className="text-xs font-bold tone-gold-text hover:underline cursor-pointer"
              >
                Already have a company workspace? Switch to it.
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto min-h-9 px-5 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-lg shadow-indigo-500/20"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                <span>Create Company Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={submitCompany} className="liquid-panel p-5 sm:p-6 flex flex-col gap-3.5">
            <div className="rounded-2xl liquid-cell p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--thinai-hue)] shrink-0 mt-0.5" />
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Enter the invitation link or 8-character workspace code shared by your company administrator.
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Invitation link or workspace code
              </span>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="font-mono-code w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[var(--text-primary)]">Work email</span>
              <input
                type="email"
                required
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                className="font-mono-code w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </label>
            <div className="pt-3 border-t border-[var(--hairline)] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setWorkspace('company');
                  router.push('/console');
                }}
                className="text-xs font-bold tone-gold-text hover:underline cursor-pointer"
              >
                Already have a company workspace? Switch to it.
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto min-h-9 px-5 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-lg shadow-indigo-500/20"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                <span>Join Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
