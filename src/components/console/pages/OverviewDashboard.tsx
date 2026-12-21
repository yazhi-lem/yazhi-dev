"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AppWindow,
  ArrowRight,
  IndianRupee,
  KeyRound,
  Terminal,
} from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

const CHART_DATA = {
  '7d': {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: [18420, 21350, 19800, 24610, 22940, 19200, 22600],
  },
  '30d': {
    labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'Current'],
    values: [84200, 96400, 112300, 108900, 129400, 141200, 148920],
  },
  '90d': {
    labels: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
    values: [210400, 268900, 312000, 349500, 398200, 421000, 462800],
  },
} as const;

type ChartRange = keyof typeof CHART_DATA;

export function OverviewDashboard() {
  const { workspace, uiLang, theme } = useConsole();
  const isCompany = workspace === 'company';
  const isTa = uiLang === 'ta';
  const isDark = theme === 'dark';

  const [chartRange, setChartRange] = useState<ChartRange>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = CHART_DATA[chartRange];
  const maxVal = Math.max(...data.values);

  return (
    <AppShell breadcrumb="Overview">
      {/* Airy Frosted Hero Banner with Ambient Floating Water-Droplet Bubbles */}
      <section className="liquid-hero !rounded-[20px] p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <span
          className="hidden md:block w-12 h-12 yz-droplet hero-bubble-float opacity-65 pointer-events-none absolute -top-3 right-52"
          style={{
            ['--droplet-tint' as string]: '#818cf8',
            ['--fdur' as string]: '7.5s',
            ['--fx1' as string]: '7px',
            ['--fy1' as string]: '-6px',
            ['--fx2' as string]: '-5px',
            ['--fy2' as string]: '6px',
          }}
          aria-hidden="true"
        />
        <span
          className="hidden md:block w-6 h-6 yz-droplet hero-bubble-float opacity-75 pointer-events-none absolute bottom-2 right-68"
          style={{
            ['--droplet-tint' as string]: '#5ba4d6',
            ['--fdur' as string]: '6s',
            ['--fdelay' as string]: '-2s',
            ['--fx1' as string]: '-6px',
            ['--fy1' as string]: '-8px',
            ['--fx2' as string]: '5px',
            ['--fy2' as string]: '4px',
          }}
          aria-hidden="true"
        />
        <span
          className="hidden lg:block w-4 h-4 yz-droplet hero-bubble-float opacity-70 pointer-events-none absolute top-4 right-[30%]"
          style={{
            ['--droplet-tint' as string]: '#2dd4bf',
            ['--fdur' as string]: '8.5s',
            ['--fdelay' as string]: '-4s',
            ['--fx1' as string]: '5px',
            ['--fy1' as string]: '6px',
            ['--fx2' as string]: '-6px',
            ['--fy2' as string]: '-5px',
          }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-3.5 relative z-10">
          <span
            className="w-11 h-11 yz-droplet hero-bubble-float flex items-center justify-center shrink-0"
            style={{
              ['--droplet-tint' as string]: '#9b8cf2',
              ['--fdur' as string]: '9s',
              ['--fx1' as string]: '0px',
              ['--fy1' as string]: '-3px',
              ['--fx2' as string]: '0px',
              ['--fy2' as string]: '2px',
            }}
          >
            <img src="/console/yazhi-mark.svg" alt="Yazhi three-bubble mark" className="w-6 h-6 object-contain" />
          </span>
          <div className="flex flex-col justify-center">
            <h1 className={`font-extrabold tracking-tight leading-tight ${uiLang === 'ta' ? 'font-tamil text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`}>
              {uiLang === 'ta' ? 'காலை வணக்கம், ஆரவ்.' : 'Good morning, Aarav.'}
            </h1>
            <p className={`text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 ${uiLang === 'ta' ? 'font-tamil' : ''}`}>
              {uiLang === 'ta'
                ? 'உங்கள் இந்திய AI பணியிடம், gRPC நுழைவாயில் மற்றும் ₹ பயன்பாடு.'
                : isCompany
                ? 'Yazhi Labs Pvt Ltd · Shared gRPC gateway, team keys, and ₹ billing at a glance.'
                : 'Your sovereign Indian AI workspace, local gRPC gateway, and ₹ usage at a glance.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 relative z-10">
          <Link
            href="/console/catalog"
            className={`min-h-9 px-3.5 rounded-full liquid-cell liquid-cell-hover inline-flex items-center gap-1.5 text-xs font-bold ${uiLang === 'ta' ? 'font-tamil text-[11px]' : ''}`}
          >
            <span>{uiLang === 'ta' ? 'சேவைகள்' : 'Explore services'}</span>
          </Link>
          <Link
            href="/console/playground"
            className={`min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold transition-transform active:scale-95 shadow-lg shadow-indigo-500/20 ${uiLang === 'ta' ? 'font-tamil text-[11px]' : ''}`}
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>{uiLang === 'ta' ? 'பரிசோதனை' : 'Open playground'}</span>
          </Link>
        </div>
      </section>

      {/* Four Compact Interactive Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <article className="liquid-panel !rounded-2xl p-3.5 flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--thinai-rim)]">
          <header className="flex items-center justify-between gap-2">
            <h3 className={`font-mono-label !text-[10px] text-[var(--text-muted)] ${isTa ? 'font-tamil !normal-case' : ''}`}>
              {isTa ? 'கோரிக்கைகள் · 7 நாட்கள்' : 'REQUESTS · 7 DAYS'}
            </h3>
            <Activity className="w-3.5 h-3.5 text-[var(--thinai-hue)] shrink-0" />
          </header>
          <div>
            <div className="flex items-end justify-between gap-2">
              <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
                {isCompany ? '14,82,450' : '1,48,920'}
              </p>
              <svg className="w-14 h-5 shrink-0" viewBox="0 0 64 24" fill="none" aria-hidden="true">
                <path
                  d="M2 19 L12 15 L22 17 L32 10 L42 12 L52 5 L62 7"
                  stroke="#818cf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className={`text-[11px] tone-ok-text tabular-nums mt-1 ${isTa ? 'font-tamil' : ''}`}>
              {isTa
                ? isCompany ? '+18.6% கடந்த 7 நாட்களை விட' : '+12.4% கடந்த 7 நாட்களை விட'
                : isCompany ? '+18.6% vs previous 7 days' : '+12.4% vs previous 7 days'}
            </p>
          </div>
        </article>

        <article className="liquid-panel !rounded-[18px] p-4 flex flex-col justify-between gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h3 className={`font-mono-label !text-[10px] text-[var(--text-muted)] whitespace-nowrap ${isTa ? 'font-tamil !normal-case' : ''}`}>
              {isTa ? 'இருப்பு · INR' : 'BALANCE · INR'}
            </h3>
            <IndianRupee className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
          </header>
          <div>
            <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
              {isCompany ? '₹84,200.00' : '₹12,450.00'}
            </p>
            <div className="w-full h-1 rounded-full liquid-cell mt-2 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: isCompany ? '84%' : '83%', backgroundColor: 'var(--thinai-hue)' }}
              />
            </div>
            <p className={`text-[11px] text-[var(--text-secondary)] tabular-nums mt-1 ${isTa ? 'font-tamil' : ''}`}>
              {isTa
                ? isCompany ? '₹1,00,000 ஒதுக்கீட்டில்' : '₹15,000 ஒதுக்கீட்டில்'
                : isCompany ? 'Allocation of ₹1,00,000 INR' : 'Allocation of ₹15,000 INR'}
            </p>
          </div>
        </article>

        <article className="liquid-panel !rounded-[18px] p-4 flex flex-col justify-between gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h3 className={`font-mono-label !text-[10px] text-[var(--text-muted)] ${isTa ? 'font-tamil !normal-case' : ''}`}>
              {isTa ? 'செயலில் உள்ள விசைகள்' : 'ACTIVE API KEYS'}
            </h3>
            <KeyRound className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </header>
          <div>
            <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
              {isCompany ? '5' : '3'}
            </p>
            <Link
              href="/console/keys"
              className={`inline-flex items-center gap-1 text-[11px] font-bold tone-gold-text hover:underline mt-1 ${isTa ? 'font-tamil' : ''}`}
            >
              <span>{isTa ? 'விசைகளை நிர்வகி' : 'Manage keys'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </article>

        <article className="liquid-panel !rounded-[18px] p-4 flex flex-col justify-between gap-2.5">
          <header className="flex items-center justify-between gap-2">
            <h3 className={`font-mono-label !text-[10px] text-[var(--text-muted)] ${isTa ? 'font-tamil !normal-case' : ''}`}>
              {isTa ? 'இணைக்கப்பட்ட செயலிகள்' : 'CONNECTED APPS'}
            </h3>
            <AppWindow className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          </header>
          <div>
            <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
              {isCompany ? '4' : '1'}
            </p>
            <p className={`text-[11px] text-[var(--text-secondary)] mt-1 ${isTa ? 'font-tamil' : ''}`}>
              {isTa
                ? isCompany ? '4 செயலிகள் · gRPC' : 'முதல் செயலி · உள்ளூர்'
                : isCompany ? '4 production apps · gRPC' : 'My first app · local'}
            </p>
          </div>
        </article>
      </section>

      {/* Yazhi Services (Same Compact Card Size & Spacing + New Optical Droplet Ball Structure) */}
      <section className="flex flex-col gap-2.5">
        <header className="flex items-center justify-between gap-2 px-1">
          <h2 className={`text-sm font-extrabold tracking-tight ${isTa ? 'font-tamil' : ''}`}>
            {isTa ? 'யாழி சேவைகள்' : 'Yazhi services'}
          </h2>
          <Link href="/console/catalog" className={`text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] ${isTa ? 'font-tamil text-[11px]' : ''}`}>
            {isTa ? 'பட்டியலைப் பார் →' : 'View catalog →'}
          </Link>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            href="/console/playground?service=avai"
            className="group rounded-2xl p-3.5 svc-card-avai transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="yz-agent-droplet"
                style={{ ['--droplet-tint' as string]: isDark ? '#9b8cf2' : '#5a47b8' }}
              >
                <span
                  lang="ta"
                  className="font-tamil text-[18px] font-bold leading-none select-none text-white"
                  style={{
                    letterSpacing: 0,
                    textShadow: `0 1px 6px color-mix(in srgb, ${isDark ? '#9b8cf2' : '#5a47b8'} 70%, rgba(0,0,0,0.25))`,
                  }}
                >
                  அ
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight leading-tight">Avai</h3>
                <p className="font-mono-label !text-[9px] text-[var(--thinai-hue)] truncate">Reason &amp; create</p>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Multi-step reasoning &amp; sovereign code synthesis.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)]">
              <span className="font-mono-code text-[10px] text-[var(--text-muted)]">/v1/avai/reason</span>
              <span className="text-[11px] font-bold text-[var(--thinai-hue)]">Open →</span>
            </div>
          </Link>

          <Link
            href="/console/playground?service=guru"
            className="group rounded-2xl p-3.5 svc-card-guru transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="yz-agent-droplet"
                style={{ ['--droplet-tint' as string]: isDark ? '#5eb37e' : '#2d7547' }}
              >
                <span
                  lang="ta"
                  className="font-tamil text-[18px] font-bold leading-none select-none text-white"
                  style={{
                    letterSpacing: 0,
                    textShadow: `0 1px 6px color-mix(in srgb, ${isDark ? '#5eb37e' : '#2d7547'} 70%, rgba(0,0,0,0.25))`,
                  }}
                >
                  கு
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight leading-tight">Guru</h3>
                <p className="font-mono-label !text-[9px] tone-ok-text truncate">Learn &amp; discover</p>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Curriculum Q&amp;A and grounded knowledge retrieval.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)]">
              <span className="font-mono-code text-[10px] text-[var(--text-muted)]">/v1/guru/discover</span>
              <span className="text-[11px] font-bold tone-ok-text">Open →</span>
            </div>
          </Link>

          <Link
            href="/console/playground?service=nyaya"
            className="group rounded-2xl p-3.5 svc-card-nyaya transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="yz-agent-droplet"
                style={{ ['--droplet-tint' as string]: isDark ? '#cbb354' : '#6f6116' }}
              >
                <span
                  lang="ta"
                  className="font-tamil text-[18px] font-bold leading-none select-none text-white"
                  style={{
                    letterSpacing: 0,
                    textShadow: `0 1px 6px color-mix(in srgb, ${isDark ? '#cbb354' : '#6f6116'} 70%, rgba(0,0,0,0.25))`,
                  }}
                >
                  நி
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight leading-tight">Nyaya</h3>
                <p className="font-mono-label !text-[9px] tone-gold-text truncate">Understand the law</p>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Indian statutory references and civic compliance.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)]">
              <span className="font-mono-code text-[10px] text-[var(--text-muted)]">/v1/nyaya/assist</span>
              <span className="text-[11px] font-bold tone-gold-text">Open →</span>
            </div>
          </Link>

          <Link
            href="/console/playground?service=yazh"
            className="group rounded-2xl p-3.5 svc-card-yazh transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="yz-agent-droplet"
                style={{ ['--droplet-tint' as string]: isDark ? '#f28b82' : '#d9534f' }}
              >
                <span
                  lang="ta"
                  className="font-tamil text-[18px] font-bold leading-none select-none text-white"
                  style={{
                    letterSpacing: 0,
                    textShadow: `0 1px 6px color-mix(in srgb, ${isDark ? '#f28b82' : '#d9534f'} 70%, rgba(0,0,0,0.25))`,
                  }}
                >
                  யா
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight leading-tight">Yazh</h3>
                <p className="font-mono-label !text-[9px] tone-coral-text truncate">Language &amp; expression</p>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Native Tamil &amp; Indic fluency, speech, and translation.
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)]">
              <span className="font-mono-code text-[10px] text-[var(--text-muted)]">/v1/yazh/translate</span>
              <span className="text-[11px] font-bold tone-coral-text">Open →</span>
            </div>
          </Link>
        </div>
      </section>

      {/* Request Activity & Gateway Status */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
        <article className="lg:col-span-2 liquid-panel !rounded-2xl p-4 flex flex-col gap-3">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className={`text-sm font-extrabold tracking-tight ${isTa ? 'font-tamil' : ''}`}>
                {isTa ? 'கோரிக்கை செயல்பாடு' : 'Request activity'}
              </h2>
              <p className={`text-[11px] text-[var(--text-secondary)] ${isTa ? 'font-tamil' : ''}`}>
                {isTa ? 'யாழி சேவைகளின் gRPC அழைப்புகள்' : 'Inference & gRPC gateway calls across Yazhi services'}
              </p>
            </div>
            <div
              className="inline-flex items-center p-0.5 rounded-full liquid-cell self-start"
              role="group"
              aria-label="Timeframe filter"
            >
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setChartRange(r)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                    chartRange === r ? 'liquid-nav-active' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {r === '7d' ? '7 days' : r === '30d' ? '30 days' : '90 days'}
                </button>
              ))}
            </div>
          </header>

          <div className="relative pt-6">
            <div className="h-32 flex items-end justify-between gap-2 sm:gap-3 pt-2 border-b border-[var(--hairline)]">
              {data.values.map((val, idx) => {
                const pct = Math.max(14, Math.round((val / maxVal) * 100));
                const isHovered = hoveredIdx === idx;
                const isDimmed = hoveredIdx !== null && !isHovered;
                return (
                  <button
                    key={data.labels[idx]}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    className="relative flex-1 h-full flex items-end justify-center group cursor-pointer focus:outline-none"
                  >
                    {isHovered && (
                      <div
                        style={{ bottom: `calc(${pct}% + 8px)` }}
                        className="absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none px-2.5 py-1 rounded-xl liquid-popover whitespace-nowrap shadow-lg flex items-center gap-1.5 thinai-modal-glide"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--thinai-hue)] shrink-0" />
                        <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">
                          {data.labels[idx]}
                        </span>
                        <span className="font-mono-code text-[11px] font-bold text-[var(--text-primary)] tabular-nums">
                          {val.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <span
                      className={`w-full rounded-t-lg transition-all duration-200 origin-bottom ${
                        isHovered
                          ? 'opacity-100 scale-y-[1.04] shadow-[0_0_20px_rgba(129,140,248,0.35)]'
                          : isDimmed
                          ? 'opacity-45'
                          : 'opacity-85'
                      }`}
                      style={{
                        height: `${pct}%`,
                        background:
                          'linear-gradient(180deg, var(--thinai-hue) 0%, color-mix(in srgb, var(--thinai-hue) 42%, transparent) 100%)',
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
              {data.labels.map((lbl, idx) => (
                <span
                  key={lbl}
                  className={`flex-1 text-center transition-colors ${
                    hoveredIdx === idx ? 'text-[var(--text-primary)] font-bold' : ''
                  }`}
                >
                  {lbl}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="liquid-panel !rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div>
            <header className="flex items-center justify-between gap-2 mb-2">
              <h2 className={`text-sm font-extrabold tracking-tight ${isTa ? 'font-tamil' : ''}`}>
                {isTa ? 'நுழைவாயில் நிலை' : 'Gateway status'}
              </h2>
              <span className="inline-flex items-center gap-1.5 font-mono-label !text-[10px] tone-ok-text">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" />
                {isTa ? 'இணைக்கப்பட்டது' : 'Connected'}
              </span>
            </header>
            <dl className="flex flex-col text-xs divide-y divide-[var(--hairline)]">
              <div className="flex items-center justify-between py-2 gap-2">
                <dt className="text-[var(--text-secondary)]">Endpoint</dt>
                <dd className="font-mono-code truncate">localhost:50051</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Transport</dt>
                <dd className="font-mono-code">gRPC</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Deployment</dt>
                <dd className="font-bold">Local / on-prem</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Status</dt>
                <dd className="font-mono-code tone-ok-text">• Connected</dd>
              </div>
            </dl>
          </div>
          <Link
            href="/console/health"
            className="inline-flex items-center gap-1.5 text-xs font-bold tone-gold-text hover:underline pt-2 border-t border-[var(--hairline)]"
          >
            <span>View system health</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </article>
      </section>

      {/* Recent Activity */}
      <section className="liquid-panel !rounded-[18px] overflow-hidden">
        <header className="px-5 py-3 border-b border-[var(--hairline)] flex items-center justify-between">
          <h2 className={`text-sm font-extrabold tracking-tight ${isTa ? 'font-tamil' : ''}`}>
            {isTa ? 'சமீபத்திய செயல்பாடு' : 'Recent activity'}
          </h2>
          <Link href="/console/audit" className={`text-xs font-bold tone-gold-text hover:underline ${isTa ? 'font-tamil text-[11px]' : ''}`}>
            {isTa ? 'தணிக்கை பதிவு →' : 'View audit log →'}
          </Link>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline)]">
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  Event
                </th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  Service / Resource
                </th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                  Status
                </th>
                <th scope="col" className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-muted)] text-right">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-xs">
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-5 py-2.5 font-bold">API Request · Reasoning</td>
                <td className="px-5 py-2.5 font-mono-code text-xs text-[var(--text-secondary)]">Avai · gRPC :50051</td>
                <td className="px-5 py-2.5 font-mono-label !text-[10px] tone-ok-text whitespace-nowrap">● 200 OK</td>
                <td className="px-5 py-2.5 text-xs text-[var(--text-secondary)] text-right tabular-nums whitespace-nowrap">
                  2 mins ago
                </td>
              </tr>
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-5 py-2.5 font-bold">App Sync · Indic Support Bot</td>
                <td className="px-5 py-2.5 font-mono-code text-xs text-[var(--text-secondary)]">Yazh · Tamil &amp; Hindi</td>
                <td className="px-5 py-2.5 font-mono-label !text-[10px] tone-ok-text whitespace-nowrap">● Synced</td>
                <td className="px-5 py-2.5 text-xs text-[var(--text-secondary)] text-right tabular-nums whitespace-nowrap">
                  18 mins ago
                </td>
              </tr>
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-5 py-2.5 font-bold">API Key Rotated</td>
                <td className="px-5 py-2.5 font-mono-code text-xs text-[var(--text-secondary)]">yz_live_••••••••8a4f</td>
                <td className="px-5 py-2.5 font-mono-label !text-[10px] tone-gold-text whitespace-nowrap">● Security</td>
                <td className="px-5 py-2.5 text-xs text-[var(--text-secondary)] text-right tabular-nums whitespace-nowrap">
                  2 hours ago
                </td>
              </tr>
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-5 py-2.5 font-bold">Workspace Quota Updated</td>
                <td className="px-5 py-2.5 font-mono-code text-xs text-[var(--text-secondary)]">
                  ₹15,000.00 INR allocation
                </td>
                <td className="px-5 py-2.5 font-mono-label !text-[10px] text-[var(--text-secondary)] whitespace-nowrap">
                  ● Workspace
                </td>
                <td className="px-5 py-2.5 text-xs text-[var(--text-secondary)] text-right tabular-nums whitespace-nowrap">
                  Yesterday
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
