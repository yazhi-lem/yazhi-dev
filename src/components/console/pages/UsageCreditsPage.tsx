"use client";

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  Gauge,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

const USAGE_RANGES = {
  '7d': {
    spend: '₹2,550.00',
    spendDelta: '-4.2% vs prior period',
    reqs: '1,48,920',
    reqsAvg: 'Avg 21,274 / day',
    tokens: '4.82M',
    tokensSub: '3.41M in · 1.41M out',
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: [310, 420, 360, 480, 390, 270, 320],
  },
  '30d': {
    spend: '₹8,940.00',
    spendDelta: '+6.1% vs prior period',
    reqs: '5,42,180',
    reqsAvg: 'Avg 18,072 / day',
    tokens: '17.4M',
    tokensSub: '12.1M in · 5.3M out',
    labels: ['W1', 'W2', 'W3', 'W4', 'Current'],
    values: [1640, 1890, 2120, 1740, 1550],
  },
  '90d': {
    spend: '₹24,120.00',
    spendDelta: '+11.8% vs prior quarter',
    reqs: '16,20,400',
    reqsAvg: 'Avg 18,004 / day',
    tokens: '51.9M',
    tokensSub: '36.4M in · 15.5M out',
    labels: ['Oct', 'Nov', 'Dec'],
    values: [7240, 8190, 8690],
  },
} as const;

type UsageRange = keyof typeof USAGE_RANGES;
type UsageTab = 'metering' | 'plans' | 'billing';

interface PlanSpec {
  id: string;
  thinai: string;
  grapheme: string;
  name: string;
  price: string;
  cadence: string;
  credits: string;
  rpm: string;
  concurrency: string;
  tint: string;
  highlights: string[];
}

const PLANS: PlanSpec[] = [
  {
    id: 'starter',
    thinai: 'Kurinji',
    grapheme: 'அ',
    name: 'Pay-As-You-Go',
    price: '₹0',
    cadence: '/ month',
    credits: '₹500 starter credits · No expiry',
    rpm: '60 RPM',
    concurrency: '8 concurrent',
    tint: '#9b8cf2',
    highlights: ['Universal prepaid INR pool', 'All 4 sovereign models', 'gRPC :50051 access'],
  },
  {
    id: 'pro',
    thinai: 'Mullai',
    grapheme: 'கு',
    name: 'Pro',
    price: '₹9,999',
    cadence: '/ month',
    credits: 'Includes ₹11,000 monthly credits',
    rpm: '250 RPM',
    concurrency: '32 concurrent',
    tint: '#5eb37e',
    highlights: ['10% bonus credit value', 'Priority Tamil speech queue', 'Auto-recharge & alerts'],
  },
  {
    id: 'growth',
    thinai: 'Marutham',
    grapheme: 'நி',
    name: 'Growth',
    price: '₹49,999',
    cadence: '/ month',
    credits: 'Includes ₹58,000 monthly credits',
    rpm: '1,000 RPM',
    concurrency: '120 concurrent',
    tint: '#d3b36a',
    highlights: ['16% bonus credit value', 'Lowered per-token & TTS rates', 'Dedicated GST invoicing'],
  },
  {
    id: 'business',
    thinai: 'Neythal',
    grapheme: 'யா',
    name: 'Business',
    price: '₹1,99,999',
    cadence: '/ month',
    credits: 'Includes ₹2,40,000 monthly credits',
    rpm: '4,000 RPM',
    concurrency: '400 concurrent',
    tint: '#63aee0',
    highlights: ['20% bonus credit value', 'Lowest public API unit rates', '99.95% uptime SLA'],
  },
];

interface HistoryItem {
  id: string;
  date: string;
  desc: string;
  status: 'Credited' | 'Metered' | 'Paid';
  amount: string;
  positive: boolean;
  invoiceNo: string;
}

const INITIAL_HISTORY: HistoryItem[] = [
  {
    id: 'inv-1',
    date: '01 Dec 2026',
    desc: 'Monthly sovereign credit allocation',
    status: 'Credited',
    amount: '+₹15,000.00',
    positive: true,
    invoiceNo: 'YZ-2026-1201',
  },
  {
    id: 'inv-2',
    date: '03 Dec 2026',
    desc: 'Inference usage (Avai, Yazh, Guru, Nyaya)',
    status: 'Metered',
    amount: '-₹2,550.00',
    positive: false,
    invoiceNo: 'YZ-2026-1203',
  },
];

export function UsageCreditsPage() {
  const { workspace } = useConsole();
  const isCompany = workspace === 'company';

  const [tab, setTab] = useState<UsageTab>('metering');
  const [range, setRange] = useState<UsageRange>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [balanceInr, setBalanceInr] = useState<number>(isCompany ? 84200 : 12450);
  const [activePlanId, setActivePlanId] = useState<string>(isCompany ? 'growth' : 'pro');

  const [autoRecharge, setAutoRecharge] = useState(true);
  const [thresholdInr, setThresholdInr] = useState('1000');
  const [rechargeInr, setRechargeInr] = useState('5000');

  const [defaultPayId, setDefaultPayId] = useState('upi');
  const [gstin, setGstin] = useState('29AAACR5055K1Z5');
  const [billingEmail, setBillingEmail] = useState('billing@yazhi.ai');
  const [billingEntity, setBillingEntity] = useState(
    isCompany ? 'Yazhi Labs Pvt Ltd' : 'Aarav Krishnan'
  );

  const [history, setHistory] = useState<HistoryItem[]>(INITIAL_HISTORY);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('5000');
  const [toast, setToast] = useState<string | null>(null);

  const data = USAGE_RANGES[range];
  const maxVal = Math.max(...data.values);
  const activePlan = PLANS.find((p) => p.id === activePlanId) ?? PLANS[1];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleTopUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(500, Number(topUpAmount) || 5000);
    setBalanceInr((prev) => prev + parsed);
    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setHistory((prev) => [
      {
        id: `inv-${Date.now()}`,
        date: today,
        desc: `Prepaid credit top-up (${defaultPayId === 'upi' ? 'UPI' : 'Card'})`,
        status: 'Credited',
        amount: `+₹${parsed.toLocaleString('en-IN')}.00`,
        positive: true,
        invoiceNo: `YZ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      },
      ...prev,
    ]);
    setTopUpOpen(false);
    showToast(`₹${parsed.toLocaleString('en-IN')}.00 added to credit pool`);
  };

  const handleDownloadInvoice = (item: HistoryItem) => {
    const content = [
      'SAMPLE — NOT A TAX INVOICE. No payment was taken.',
      `Invoice No: ${item.invoiceNo}`,
      `Date: ${item.date}`,
      `Entity: ${billingEntity}`,
      `GSTIN: ${gstin}`,
      `Description: ${item.desc}`,
      `Status: ${item.status}`,
      `Amount (INR): ${item.amount}`,
      '',
      'Credits roll over monthly and never expire.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SAMPLE-${item.invoiceNo}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded SAMPLE-${item.invoiceNo}.txt`);
  };

  return (
    <AppShell breadcrumb="Usage & Credits">
      {/* Header + Primary Actions */}
      <section className="px-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">Usage, Plans &amp; Billing</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Universal INR credit pool, sovereign plans, modality metering, and GST invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTopUpOpen(true)}
            className="min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add credits (₹)</span>
          </button>
        </div>
      </section>

      {/* Segmented View Switcher + Date Range */}
      <section className="px-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full liquid-cell self-start" role="tablist">
          {(
            [
              { id: 'metering', label: 'Usage & Metering' },
              { id: 'plans', label: 'Plans & Quotas' },
              { id: 'billing', label: 'Billing & Invoices' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors focus:!outline-none ${
                tab === t.id
                  ? 'liquid-nav-active text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'metering' && (
          <div
            className="inline-flex items-center p-0.5 rounded-full liquid-cell self-start sm:self-auto"
            role="group"
            aria-label="Date range"
          >
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap cursor-pointer ${
                  range === r
                    ? 'liquid-nav-active font-extrabold'
                    : 'font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {r === '7d' ? 'Last 7 days' : r === '30d' ? 'Last 30 days' : 'Last 90 days'}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Active Plan & Quota Banner */}
      <section className="liquid-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="w-10 h-10 yz-droplet inline-flex items-center justify-center shrink-0"
            style={{ ['--droplet-tint' as string]: activePlan.tint }}
          >
            <span lang="ta" className="font-tamil text-base font-bold text-[var(--text-primary)]" style={{ letterSpacing: 0 }}>
              {activePlan.grapheme}
            </span>
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold">
                {activePlan.thinai} · {activePlan.name}
              </span>
              <span className="px-2 py-0.5 rounded-full liquid-cell font-mono-label !text-[9.5px] tone-ok-text">
                ACTIVE PLAN
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {activePlan.rpm} · {activePlan.concurrency} · Credits roll over and never expire
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('plans')}
            className="px-3.5 py-1.5 rounded-full liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
          >
            Switch plan →
          </button>
        </div>
      </section>

      {tab === 'metering' && (
        <>
          {/* 4 Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="liquid-panel p-4 flex flex-col justify-between gap-2 h-full">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">Available balance · INR</span>
              <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
                ₹{balanceInr.toLocaleString('en-IN')}.00
              </p>
              <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: '83%', background: 'var(--thinai-hue)' }} />
              </div>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                Auto-recharge: {autoRecharge ? `ON (< ₹${thresholdInr})` : 'OFF'}
              </span>
            </article>

            <article className="liquid-panel p-4 flex flex-col justify-between gap-2 h-full">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">Total API usage</span>
              <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">{data.spend}</p>
              <span className="text-[11px] tone-ok-text font-bold tabular-nums">{data.spendDelta}</span>
            </article>

            <article className="liquid-panel p-4 flex flex-col justify-between gap-2 h-full">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">Total requests</span>
              <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">{data.reqs}</p>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">{data.reqsAvg}</span>
            </article>

            <article className="liquid-panel p-4 flex flex-col justify-between gap-2 h-full">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">Token consumption</span>
              <p className="font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">{data.tokens}</p>
              <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">{data.tokensSub}</span>
            </article>
          </section>

          {/* Charts + Modality Unit Metering */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            <article className="lg:col-span-2 liquid-panel liquid-panel-primary p-4 sm:p-5 flex flex-col justify-between gap-3">
              <header className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">Daily spend &amp; request volume</h2>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Hover or focus any bar to inspect daily INR spend
                  </p>
                </div>
              </header>

              <div className="h-36 flex items-end justify-between gap-3 pt-6 border-b border-[var(--hairline)]">
                {data.values.map((val, i) => {
                  const pct = Math.max(16, Math.round((val / maxVal) * 100));
                  const isHovered = hoveredIdx === i;
                  const isDimmed = hoveredIdx !== null && !isHovered;
                  return (
                    <button
                      key={data.labels[i]}
                      type="button"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(i)}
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
                            {data.labels[i]}
                          </span>
                          <span className="font-mono-code text-[11px] font-bold tone-gold-text tabular-nums">
                            ₹{val.toLocaleString('en-IN')}.00
                          </span>
                        </div>
                      )}
                      <span
                        className={`w-full rounded-t-xl transition-all duration-200 origin-bottom ${
                          isHovered
                            ? 'opacity-100 scale-y-[1.04] shadow-[0_0_20px_rgba(129,140,248,0.35)]'
                            : isDimmed
                            ? 'opacity-45'
                            : 'opacity-85'
                        }`}
                        style={{
                          height: `${pct}%`,
                          background:
                            'linear-gradient(180deg, var(--thinai-hue) 0%, color-mix(in srgb, var(--thinai-hue) 40%, transparent) 100%)',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 font-mono-code text-xs text-[var(--text-muted)]">
                {data.labels.map((lbl, i) => (
                  <span
                    key={lbl}
                    className={`flex-1 text-center transition-colors ${
                      hoveredIdx === i ? 'text-[var(--text-primary)] font-bold' : ''
                    }`}
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            </article>

            {/* Modality-Specific Unit Metering */}
            <article className="liquid-panel p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold tracking-tight">Modality metering</h2>
                <Gauge className="w-4 h-4 text-[var(--thinai-hue)]" />
              </div>
              <div className="flex flex-col gap-3.5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-extrabold">Avai · LLM Tokens</span>
                    <span className="font-mono-code tabular-nums">₹1,320.00</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1.5">3.41M in · 1.41M out · ₹0.27/1k tok</p>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '52%', background: '#9b8cf2' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-extrabold">Yazh · Speech (STT / TTS)</span>
                    <span className="font-mono-code tabular-nums">₹680.00</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1.5">412 audio mins · 184k TTS chars</p>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '27%', background: '#f28b82' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-extrabold">Guru · Document &amp; RAG</span>
                    <span className="font-mono-code tabular-nums">₹340.00</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1.5">1,840 pages indexed · 48k chunks</p>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '13%', background: '#5ec282' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-extrabold">Nyaya · Statutory Audits</span>
                    <span className="font-mono-code tabular-nums">₹210.00</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-1.5">920 DPDP &amp; citation checks</p>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '8%', background: '#d3b36a' }} />
                  </div>
                </div>
              </div>
            </article>
          </section>
        </>
      )}

      {tab === 'plans' && (
        <section className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {PLANS.map((plan) => {
              const isCurrent = plan.id === activePlanId;
              return (
                <article
                  key={plan.id}
                  className="liquid-panel p-5 flex flex-col justify-between gap-4"
                  style={
                    isCurrent
                      ? {
                          borderColor: `color-mix(in srgb, ${plan.tint} 45%, transparent)`,
                          boxShadow: `0 12px 32px -12px color-mix(in srgb, ${plan.tint} 32%, transparent)`,
                        }
                      : undefined
                  }
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-9 h-9 yz-droplet inline-flex items-center justify-center shrink-0"
                        style={{ ['--droplet-tint' as string]: plan.tint }}
                      >
                        <span lang="ta" className="font-tamil text-sm font-bold text-[var(--text-primary)]" style={{ letterSpacing: 0 }}>
                          {plan.grapheme}
                        </span>
                      </span>
                      {isCurrent && (
                        <span className="px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[9.5px] tone-ok-text">
                          CURRENT
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="font-mono-label !text-[10px] text-[var(--text-muted)]">{plan.thinai} Tier</p>
                      <h3 className="text-base font-extrabold mt-0.5">{plan.name}</h3>
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold tabular-nums">{plan.price}</span>
                      <span className="text-xs text-[var(--text-muted)]">{plan.cadence}</span>
                    </div>

                    <p className="text-xs font-semibold tone-gold-text">{plan.credits}</p>

                    <div className="p-2.5 rounded-xl liquid-cell font-mono-code text-[11px] text-[var(--text-secondary)]">
                      {plan.rpm} · {plan.concurrency}
                    </div>

                    <ul className="flex flex-col gap-1.5 text-xs text-[var(--text-secondary)]">
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 tone-ok-text shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      setActivePlanId(plan.id);
                      showToast(`Switched workspace to ${plan.thinai} · ${plan.name}`);
                    }}
                    className={`w-full min-h-9 rounded-full text-xs font-bold transition-all ${
                      isCurrent
                        ? 'liquid-cell text-[var(--text-muted)] cursor-default'
                        : 'cursor-pointer active:scale-95'
                    }`}
                    style={
                      isCurrent
                        ? undefined
                        : { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                    }
                  >
                    {isCurrent ? 'Current plan' : `Switch to ${plan.name}`}
                  </button>
                </article>
              );
            })}
          </div>

          <article className="liquid-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-[var(--gold)] shrink-0" />
              <div>
                <h3 className="text-sm font-extrabold">Palai · Sovereign Enterprise Cluster</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Custom concurrency, dedicated on-prem GPU enclaves, volume discounts, and 99.99% contractual SLAs.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => showToast('Enterprise architecture request logged')}
              className="px-4 py-2 rounded-full liquid-cell liquid-cell-hover text-xs font-bold shrink-0 cursor-pointer"
            >
              Contact solutions →
            </button>
          </article>
        </section>
      )}

      {tab === 'billing' && (
        <div className="flex flex-col gap-4">
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Auto-Recharge & Quota Guard */}
            <article className="liquid-panel p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight">Auto-recharge &amp; quota guard</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Prevent 402 Insufficient Quota errors during production spikes.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoRecharge}
                  onClick={() => {
                    setAutoRecharge((v) => !v);
                    showToast(`Auto-recharge ${!autoRecharge ? 'enabled' : 'paused'}`);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    autoRecharge ? 'tone-ok-text liquid-cell' : 'text-[var(--text-muted)] liquid-cell'
                  }`}
                >
                  {autoRecharge ? '● Enabled' : '○ Paused'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">WHEN BALANCE FALLS BELOW</span>
                  <select
                    value={thresholdInr}
                    onChange={(e) => setThresholdInr(e.target.value)}
                    className="liquid-select px-3.5 py-2.5 rounded-2xl text-xs font-semibold"
                  >
                    <option value="1000">₹1,000.00</option>
                    <option value="2500">₹2,500.00</option>
                    <option value="5000">₹5,000.00</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">AUTO TOP-UP AMOUNT</span>
                  <select
                    value={rechargeInr}
                    onChange={(e) => setRechargeInr(e.target.value)}
                    className="liquid-select px-3.5 py-2.5 rounded-2xl text-xs font-semibold"
                  >
                    <option value="5000">₹5,000.00</option>
                    <option value="15000">₹15,000.00</option>
                    <option value="50000">₹50,000.00</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)] text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Unused credits roll over indefinitely.</span>
                </span>
                <button
                  type="button"
                  onClick={() => showToast('Auto-recharge rule saved')}
                  className="font-bold text-[var(--thinai-hue)] hover:underline cursor-pointer"
                >
                  Save rule
                </button>
              </div>
            </article>

            {/* Payment Methods & GSTIN */}
            <article className="liquid-panel p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                <h2 className="text-base font-extrabold tracking-tight">Payment methods &amp; GSTIN</h2>
                <CreditCard className="w-4 h-4 text-[var(--gold)]" />
              </div>

              <div className="flex flex-col gap-2">
                {[
                  { id: 'upi', label: 'UPI AutoPay · aarav@okaxis', tag: 'Instant INR' },
                  { id: 'card', label: 'HDFC Corporate Visa •••• 4821', tag: 'Exp 08/29' },
                ].map((pm) => {
                  const isDef = defaultPayId === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        setDefaultPayId(pm.id);
                        showToast(`Default payment set to ${pm.label}`);
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-2xl liquid-cell flex items-center justify-between text-left text-xs cursor-pointer ${
                        isDef ? 'liquid-nav-active' : 'liquid-cell-hover'
                      }`}
                    >
                      <span className="font-bold">{pm.label}</span>
                      <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                        {isDef ? '● Default' : pm.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1">
                  <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">COMPANY GSTIN</span>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="px-3 py-2 rounded-xl liquid-cell font-mono-code text-xs"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">BILLING EMAIL</span>
                  <input
                    type="email"
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    className="px-3 py-2 rounded-xl liquid-cell text-xs"
                  />
                </label>
              </div>
            </article>
          </section>

          {/* Billing & Credit History with Downloadable Invoices */}
          <section className="liquid-panel overflow-hidden">
            <header className="px-6 py-4 border-b border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold tracking-tight">Billing &amp; GST invoices</h2>
              <span className="font-mono-label text-[var(--text-muted)]">All amounts in INR (₹)</span>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--hairline)]">
                    <th className="px-6 py-3 font-mono-label text-[var(--text-muted)]">Date</th>
                    <th className="px-6 py-3 font-mono-label text-[var(--text-muted)]">Description</th>
                    <th className="px-6 py-3 font-mono-label text-[var(--text-muted)]">Status</th>
                    <th className="px-6 py-3 font-mono-label text-[var(--text-muted)] text-right">Amount</th>
                    <th className="px-6 py-3 font-mono-label text-[var(--text-muted)] text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline)]">
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="px-6 py-3.5 font-mono-code text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-bold">{item.desc}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full liquid-cell font-mono-label whitespace-nowrap ${
                            item.positive ? 'tone-ok-text' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td
                        className={`px-6 py-3.5 font-mono-code text-xs font-semibold text-right tabular-nums whitespace-nowrap ${
                          item.positive ? 'tone-ok-text' : ''
                        }`}
                      >
                        {item.amount}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-cell liquid-cell-hover text-[11px] font-bold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>{item.invoiceNo}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Top-Up Credits Modal */}
      {topUpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setTopUpOpen(false)}
        >
          <form
            onSubmit={handleTopUpSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md liquid-popover rounded-[24px] p-6 flex flex-col gap-4 thinai-modal-glide"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[var(--gold)]" />
                <h2 className="text-base font-extrabold">Add prepaid credits</h2>
              </div>
              <button
                type="button"
                onClick={() => setTopUpOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {['1000', '5000', '15000', '50000'].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopUpAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    topUpAmount === amt ? 'liquid-nav-active' : 'liquid-cell liquid-cell-hover'
                  }`}
                >
                  ₹{Number(amt).toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">CUSTOM AMOUNT (INR)</span>
              <input
                type="number"
                min={500}
                step={500}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                className="px-3.5 py-2.5 rounded-2xl liquid-cell font-mono-code text-sm font-bold"
              />
            </label>

            <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="w-4 h-4 tone-ok-text shrink-0" />
              <span>Credits never expire and apply across all 4 Yazhi models.</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTopUpOpen(false)}
                className="px-4 py-2 rounded-full liquid-cell text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Confirm ₹{Number(topUpAmount || 0).toLocaleString('en-IN')}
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
