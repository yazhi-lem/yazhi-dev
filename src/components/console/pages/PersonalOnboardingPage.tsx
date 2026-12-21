"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, User } from 'lucide-react';
import { AuthShell } from '../AuthShell';
import { useConsole } from '../ConsoleContext';

const PREF_PILLS = [
  'Indian Language LLMs',
  'API & SDKs',
  'Voice & Speech',
  'Embeddings & RAG',
  'Autonomous Agents',
];

const SERVICES = [
  { id: 'yazhi-indic', name: 'Yazhi-Indic 2.5', badge: '22 Languages', desc: 'Multilingual reasoning & Indic chat' },
  { id: 'yazhi-llm', name: 'Yazhi-LLM 70B', badge: 'General', desc: 'High-throughput open-weights inference' },
  { id: 'yazhi-speech', name: 'Yazhi-Vaani ASR', badge: 'Audio', desc: 'Low-latency speech-to-text & TTS' },
  { id: 'yazhi-code', name: 'Yazhi-Code', badge: 'Developer', desc: 'Code generation & tool calling' },
];

export function PersonalOnboardingPage() {
  const { setWorkspace } = useConsole();
  const router = useRouter();

  const [displayName, setDisplayName] = useState('Aarav Krishnan');
  const [wsName, setWsName] = useState("Aarav's AI Lab");
  const [prefs, setPrefs] = useState<string[]>(['Indian Language LLMs', 'API & SDKs']);
  const [defaultSvc, setDefaultSvc] = useState('yazhi-indic');

  const togglePref = (p: string) => {
    setPrefs((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const enterConsole = (e: React.FormEvent) => {
    e.preventDefault();
    setWorkspace('personal');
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
            <User className="w-3 h-3" />
            <span>Personal Workspace · Optional Setup</span>
          </div>
          <h1 className="font-wordmark text-2xl sm:text-3xl tracking-tight text-[var(--text-primary)]">
            Your personal AI workspace.
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Customize your individual environment, or skip straight into the console with sensible defaults.
          </p>
        </div>

        <form onSubmit={enterConsole} className="liquid-panel p-5 sm:p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Display name <span className="text-[var(--text-muted)] font-normal">(optional)</span>
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav Krishnan"
                className="w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Workspace name <span className="text-[var(--text-muted)] font-normal">(optional)</span>
              </span>
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                placeholder="e.g. Personal Lab"
                className="w-full rounded-xl liquid-cell px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              Developer focus <span className="text-[var(--text-muted)] font-normal">(select any)</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PREF_PILLS.map((pill) => {
                const active = prefs.includes(pill);
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => togglePref(pill)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-150 active:scale-95 cursor-pointer ${
                      active
                        ? 'liquid-nav-active text-[var(--text-primary)]'
                        : 'liquid-cell liquid-cell-hover text-[var(--text-secondary)]'
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
              Default AI service
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SERVICES.map((svc) => {
                const active = defaultSvc === svc.id;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setDefaultSvc(svc.id)}
                    className={`text-left rounded-xl p-3 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'liquid-nav-active'
                        : 'liquid-cell liquid-cell-hover'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[var(--text-primary)]">{svc.name}</span>
                      <span className="font-mono-label !text-[9px] px-2 py-0.5 rounded-full liquid-cell text-[var(--thinai-hue)]">
                        {svc.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{svc.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--hairline)] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setWorkspace('personal');
                router.push('/console');
              }}
              className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Skip setup for now
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-9 px-5 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-lg shadow-indigo-500/20"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              <span>Enter Personal Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </AuthShell>
  );
}
