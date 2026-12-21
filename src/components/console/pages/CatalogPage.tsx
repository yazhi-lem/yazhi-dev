"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Copy } from 'lucide-react';
import { AppShell } from '../AppShell';
import { HighlightedCode } from '../HighlightedCode';
import { useConsole } from '../ConsoleContext';

type ServiceId = 'avai' | 'guru' | 'nyaya' | 'yazh';
type CodeTab = 'cURL' | 'gRPC' | 'Python';

interface ModelInfo {
  id: string;
  role: string;
}

interface ServiceSpec {
  id: ServiceId;
  tamil: string;
  name: string;
  tagline: string;
  summary: string;
  endpoint: string;
  lightTint: string;
  darkTint: string;
  accentClass: string;
  badgeLabel: string;
  title: string;
  desc: string;
  contextMeta: string;
  models: ModelInfo[];
  snippets: Record<CodeTab, string>;
}

const SERVICES: ServiceSpec[] = [
  {
    id: 'avai',
    tamil: 'அ',
    name: 'Avai',
    tagline: 'REASON & CREATE',
    summary: 'A thoughtful partner for complex ideas, multi-step reasoning, and code.',
    endpoint: '/v1/avai/reason · gRPC :50051',
    lightTint: '#5a47b8',
    darkTint: '#9b8cf2',
    accentClass: 'text-[var(--thinai-hue)]',
    badgeLabel: 'AVAI · REASON & CREATE',
    title: 'AVAI Service Specification',
    desc: 'Avai powers multi-step reasoning, structured synthesis, and code generation on sovereign Indian compute clusters with zero external data egress.',
    contextMeta: 'Context: 128k tokens · Transport: gRPC / HTTP · Cluster: Local GPU',
    models: [
      { id: 'avai-70b-instruct', role: 'Primary · Multi-step reasoning' },
      { id: 'avai-8b-fast', role: 'Low latency' },
      { id: 'avai-coder-32b', role: 'Code synthesis' },
    ],
    snippets: {
      cURL: `curl https://gw.local.yazhi.ai/v1/avai/reason \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"avai-70b-instruct","prompt":"Summarize..."}'`,
      gRPC: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"avai-70b-instruct","prompt":"Summarize..."}' \\\n  localhost:50051 yazhi.avai.v1.Reason/Generate`,
      Python: `res = client.avai.reason(\n    model="avai-70b-instruct",\n    prompt="Summarize...",\n)`,
    },
  },
  {
    id: 'guru',
    tamil: 'கு',
    name: 'Guru',
    tagline: 'LEARN & DISCOVER',
    summary: 'Make room for your next question. Grounded knowledge and RAG.',
    endpoint: '/v1/guru/discover · gRPC :50051',
    lightTint: '#2d7547',
    darkTint: '#5eb37e',
    accentClass: 'tone-teal-text',
    badgeLabel: 'GURU · LEARN & DISCOVER',
    title: 'GURU Service Specification',
    desc: 'Guru delivers curriculum-aligned tutoring, grounded RAG retrieval, and bilingual conceptual explanations for Indian learners and institutions.',
    contextMeta: 'Context: 64k tokens · Transport: gRPC / HTTP · Cluster: Local GPU',
    models: [
      { id: 'guru-edu-32b', role: 'Primary · Curriculum tutor' },
      { id: 'guru-rag-embed-v2', role: 'Dense Indic RAG' },
      { id: 'guru-8b-tutor', role: 'Fast Q&A' },
    ],
    snippets: {
      cURL: `curl https://gw.local.yazhi.ai/v1/guru/discover \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"guru-edu-32b","query":"Explain photosynthesis in Tamil"}'`,
      gRPC: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"guru-edu-32b","query":"Explain photosynthesis in Tamil"}' \\\n  localhost:50051 yazhi.guru.v1.Discover/Query`,
      Python: `res = client.guru.discover(\n    model="guru-edu-32b",\n    query="Explain photosynthesis in Tamil",\n)`,
    },
  },
  {
    id: 'nyaya',
    tamil: 'நி',
    name: 'Nyaya',
    tagline: 'LEGAL INFORMATION',
    summary: 'Legal information, made approachable. Indian statutory analysis.',
    endpoint: '/v1/nyaya/assist · gRPC :50051',
    lightTint: '#6f6116',
    darkTint: '#cbb354',
    accentClass: 'tone-gold-text',
    badgeLabel: 'NYAYA · LEGAL INFORMATION',
    title: 'NYAYA Service Specification',
    desc: 'Nyaya indexes Indian statutory acts, DPDP compliance clauses, and civic procedures with verifiable citations and zero hallucinated precedents.',
    contextMeta: 'Context: 128k tokens · Transport: gRPC / HTTP · Cluster: Local GPU',
    models: [
      { id: 'nyaya-lex-70b', role: 'Primary · Statutory citations' },
      { id: 'nyaya-dpdp-audit', role: 'DPDP compliance' },
      { id: 'nyaya-cite-14b', role: 'Clause lookup' },
    ],
    snippets: {
      cURL: `curl https://gw.local.yazhi.ai/v1/nyaya/assist \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"nyaya-lex-70b","act":"DPDP 2023","clause":"Section 6"}'`,
      gRPC: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"nyaya-lex-70b","act":"DPDP 2023"}' \\\n  localhost:50051 yazhi.nyaya.v1.Assist/Analyze`,
      Python: `res = client.nyaya.assist(\n    model="nyaya-lex-70b",\n    act="DPDP 2023",\n    clause="Section 6",\n)`,
    },
  },
  {
    id: 'yazh',
    tamil: 'யா',
    name: 'Yazh',
    tagline: 'LANGUAGE & EXPRESSION',
    summary: 'Find the words. Expressive Tamil speech, fluency, and dialect synthesis.',
    endpoint: '/v1/yazh/translate · gRPC :50051',
    lightTint: '#d9534f',
    darkTint: '#f28b82',
    accentClass: 'tone-coral-text',
    badgeLabel: 'YAZH · LANGUAGE & EXPRESSION',
    title: 'YAZH Service Specification',
    desc: 'Yazh provides native Tamil, Hindi, Telugu, Malayalam, and Kannada translation, prosody-aware TTS/ASR, and literary expression.',
    contextMeta: 'Context: 32k / Audio · Transport: gRPC Stream · Cluster: Local GPU',
    models: [
      { id: 'yazh-indic-v3', role: 'Primary · 10 Indic languages' },
      { id: 'yazh-tamil-pro', role: 'Sangam & modern Tamil' },
      { id: 'yazh-speech-asr', role: '24kHz TTS & ASR' },
    ],
    snippets: {
      cURL: `curl https://gw.local.yazhi.ai/v1/yazh/translate \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"yazh-tamil-pro","source":"en","target":"ta","text":"Welcome"}'`,
      gRPC: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"yazh-tamil-pro","source":"en","target":"ta","text":"Welcome"}' \\\n  localhost:50051 yazhi.yazh.v1.Translate/Run`,
      Python: `res = client.yazh.translate(\n    model="yazh-tamil-pro",\n    source="en",\n    target="ta",\n    text="Welcome",\n)`,
    },
  },
];

const CODE_TABS: CodeTab[] = ['cURL', 'gRPC', 'Python'];

export function CatalogPage() {
  const { theme } = useConsole();
  const isDark = theme === 'dark';

  const [selectedId, setSelectedId] = useState<ServiceId>('avai');
  const [codeTab, setCodeTab] = useState<CodeTab>('cURL');
  const [copied, setCopied] = useState(false);

  const active = SERVICES.find((s) => s.id === selectedId) ?? SERVICES[0];

  const copyCode = () => {
    navigator.clipboard?.writeText(active.snippets[codeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppShell breadcrumb="Catalog">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div>
          <h1 className="font-brand text-2xl sm:text-[30px] tracking-tight leading-tight">
            A world of possibilities
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-1">
            Purpose-built services. One thoughtful ecosystem.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-cell font-mono-label !text-[10px] text-[var(--text-secondary)] self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" aria-hidden="true" />
          <span>4 SOVEREIGN SERVICES ONLINE</span>
        </div>
      </section>

      {/* Outer Frosted Tray Wrapping 2x2 Service Grid */}
      <section className="liquid-panel !rounded-[24px] p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
          {SERVICES.map((svc) => {
            const isSelected = svc.id === selectedId;
            const tint = isDark ? svc.darkTint : svc.lightTint;
            return (
              <div
                key={svc.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedId(svc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(svc.id);
                  }
                }}
                className="group rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all h-full border focus:!outline-none"
                style={{
                  background: isSelected
                    ? `linear-gradient(155deg, color-mix(in srgb, ${tint} 14%, transparent) 0%, color-mix(in srgb, ${tint} 3%, transparent) 100%)`
                    : `linear-gradient(155deg, color-mix(in srgb, ${tint} 6%, transparent) 0%, transparent 100%)`,
                  borderColor: isSelected
                    ? `color-mix(in srgb, ${tint} 36%, transparent)`
                    : 'var(--hairline)',
                  boxShadow: isSelected
                    ? `inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 28px -12px color-mix(in srgb, ${tint} 30%, transparent)`
                    : undefined,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="yz-agent-droplet"
                      style={{ ['--droplet-tint' as string]: tint }}
                    >
                      <span
                        lang="ta"
                        className="font-tamil text-[18px] font-bold leading-none select-none text-white"
                        style={{
                          letterSpacing: 0,
                          textShadow: `0 1px 6px color-mix(in srgb, ${tint} 70%, rgba(0,0,0,0.25))`,
                        }}
                      >
                        {svc.tamil}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-base font-extrabold tracking-tight leading-tight">{svc.name}</h2>
                        <span className={`font-mono-label !text-[9.5px] ${svc.accentClass}`}>
                          {svc.tagline}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {svc.summary}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[9.5px] tone-ok-text shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" />
                    LIVE
                  </span>
                </div>

                <footer className="pt-2.5 border-t border-[var(--hairline)] flex items-center justify-between gap-2">
                  <code className="font-mono-code text-[11px] text-[var(--text-muted)] truncate">
                    {svc.endpoint}
                  </code>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)] shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Inspect service →
                  </span>
                </footer>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Service Specification Panel */}
      <section className="liquid-panel !rounded-[24px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
        {/* Left Specification Details */}
        <div className="flex flex-col gap-4 min-w-0">
          <div>
            <span className={`font-mono-label !text-[10px] ${active.accentClass}`}>
              {active.badgeLabel}
            </span>
            <div className="flex flex-wrap items-center gap-2.5 mt-1">
              <h2 className="font-brand text-xl sm:text-2xl tracking-tight">{active.title}</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[9.5px] tone-ok-text">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" />
                ACTIVE SERVICE
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-2 leading-relaxed">
              {active.desc}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">AVAILABLE MODELS</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {active.models.map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl liquid-cell">
                  <p className="font-mono-code text-[11px] font-bold text-[var(--text-primary)] truncate">
                    {m.id}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{m.role}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] font-mono-code pt-1">
            {active.contextMeta}
          </p>
        </div>

        {/* Right Tabbed Dark Code Block + Gold CTA */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="rounded-2xl overflow-hidden bg-[#151722] border border-white/10 shadow-lg">
            <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1" role="tablist" aria-label="Snippet language">
                {CODE_TABS.map((t) => {
                  const isTab = codeTab === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={isTab}
                      onClick={() => setCodeTab(t)}
                      className={`relative px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                        isTab ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t}
                      {isTab && (
                        <span
                          aria-hidden="true"
                          className="absolute left-1.5 right-1.5 -bottom-[9px] h-[2px] rounded-full bg-[#818cf8]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 font-mono-code text-xs text-slate-100 overflow-x-auto leading-relaxed">
              <HighlightedCode code={active.snippets[codeTab]} />
            </pre>
          </div>

          <div className="flex justify-end">
            <Link
              href={`/console/playground?service=${active.id}`}
              className="min-h-10 px-5 rounded-full inline-flex items-center gap-1.5 text-xs font-extrabold transition-transform active:scale-95 shadow-md"
              style={{
                background: 'linear-gradient(135deg, #d9b663 0%, #c69a3f 100%)',
                color: '#ffffff',
              }}
            >
              <span>Open in Playground →</span>
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
