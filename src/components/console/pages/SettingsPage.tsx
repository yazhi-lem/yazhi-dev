"use client";

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, RefreshCw, Search, ShieldCheck, Upload } from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

type SettingsTab = 'profile' | 'workspace' | 'billing' | 'security' | 'appearance' | 'gateway';

const TABS: { id: SettingsTab; label: string; keywords: string }[] = [
  { id: 'profile', label: 'Profile', keywords: 'full name email handle timezone photo language landing sessions' },
  { id: 'workspace', label: 'Workspace', keywords: 'workspace name region compute bengaluru mumbai chennai' },
  { id: 'billing', label: 'Plan & Billing', keywords: 'plan billing credits gstin invoice auto recharge upi card' },
  { id: 'security', label: 'Security', keywords: 'two-factor totp sessions revoke password' },
  { id: 'appearance', label: 'Appearance', keywords: 'theme dark light system mode' },
  { id: 'gateway', label: 'Local Gateway', keywords: 'grpc localhost 50051 endpoint transport tls webhook' },
];

export function SettingsPage() {
  const { theme, setTheme, workspace, uiLang, setUiLang } = useConsole();
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [search, setSearch] = useState('');

  const [fullName, setFullName] = useState('Aarav Krishnan');
  const [email, setEmail] = useState('aarav@yazhi.ai');
  const [handle, setHandle] = useState('@aarav');
  const [timezone, setTimezone] = useState('Asia/Kolkata (IST · UTC+5:30)');
  const [landingView, setLandingView] = useState('Overview');

  const [wsName, setWsName] = useState(
    workspace === 'company' ? 'Yazhi Labs Pvt Ltd' : 'Personal Workspace'
  );
  const [region, setRegion] = useState('Bengaluru-01 (Primary)');
  const [totp, setTotp] = useState(true);
  const [gatewayPort, setGatewayPort] = useState('localhost:50051');
  const [tlsEnabled, setTlsEnabled] = useState(true);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem('yazhi_profile_avatar');
    } catch {
      return null;
    }
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      setAvatarUrl(result);
      try {
        localStorage.setItem('yazhi_profile_avatar', result);
      } catch {
        // Ignore storage quota errors
      }
      window.dispatchEvent(new Event('yazhi-avatar-updated'));
      showToast('Profile photo updated');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl(null);
    try {
      localStorage.removeItem('yazhi_profile_avatar');
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event('yazhi-avatar-updated'));
    showToast('Profile photo removed');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    const q = val.trim().toLowerCase();
    if (!q) return;
    const match = TABS.find(
      (t) => t.label.toLowerCase().includes(q) || t.keywords.includes(q)
    );
    if (match) setTab(match.id);
  };

  return (
    <AppShell breadcrumb="Settings">
      {/* Header */}
      <section className="px-1">
        <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">Settings</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Manage your profile, workspace preferences, security, and local gateway configuration.
        </p>
      </section>

      {/* Horizontal Pill Tabs + Search */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Settings sections">
          {TABS.map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors focus:!outline-none ${
                  isActive
                    ? 'shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-pill)]'
                }`}
                style={
                  isActive
                    ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                    : undefined
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64 rounded-full liquid-cell px-3.5 py-1.5 flex items-center">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search settings..."
            className="w-full bg-transparent border-0 p-0 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:ring-0 focus:outline-none"
          />
        </div>
      </section>

      {/* Tab Content */}
      {tab === 'profile' && (
        <div className="flex flex-col gap-4">
          {/* Card 1: Personal profile */}
          <article className="liquid-panel p-5 sm:p-6 flex flex-col">
            <h2 className="text-base font-extrabold tracking-tight pb-3 border-b border-[var(--hairline)]">
              Personal profile
            </h2>

            {/* Avatar & Upload Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-[var(--hairline)]">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-11 h-11 yz-droplet font-extrabold text-xs inline-flex items-center justify-center shrink-0 overflow-hidden"
                  style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    'AK'
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate">{fullName}</p>
                  <p className="text-xs text-[var(--text-muted)]">Workspace Owner</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="px-3 py-1.5 rounded-xl liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  <span>Upload photo</span>
                </button>
              </div>
            </div>

            {/* 2x2 Form Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-[var(--hairline)]">
              <label className="flex flex-col gap-1.5">
                <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">FULL NAME</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl liquid-cell text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">EMAIL ADDRESS</span>
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl liquid-cell">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent border-0 p-0 text-xs font-semibold text-[var(--text-primary)] focus:ring-0 focus:outline-none"
                  />
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[10px] font-bold tone-ok-text shrink-0">
                    ✓ Verified
                  </span>
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">DISPLAY HANDLE</span>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl liquid-cell text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">TIMEZONE</span>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="liquid-select w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold focus:outline-none"
                >
                  <option value="Asia/Kolkata (IST · UTC+5:30)">Asia/Kolkata (IST · UTC+5:30)</option>
                  <option value="Asia/Singapore (SGT · UTC+8:00)">Asia/Singapore (SGT · UTC+8:00)</option>
                  <option value="UTC (Coordinated Universal Time)">UTC (Coordinated Universal Time)</option>
                </select>
              </label>
            </div>

            {/* Footer Save Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Changes sync to your local Yazhi profile.</span>
              </span>
              <button
                type="button"
                onClick={() => showToast('Profile preferences saved')}
                className="min-h-9 px-5 rounded-full text-xs font-bold cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Save changes
              </button>
            </div>
          </article>

          {/* Card 2: Workspace & session preferences */}
          <article className="liquid-panel p-5 sm:p-6 flex flex-col">
            <h2 className="text-base font-extrabold tracking-tight pb-3 border-b border-[var(--hairline)]">
              Workspace &amp; session preferences
            </h2>

            <div className="divide-y divide-[var(--hairline)]">
              {/* Interface language */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold">Interface language</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Choose your default language for console workspace.
                  </p>
                </div>
                <div className="inline-flex items-center p-0.5 rounded-xl liquid-cell self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setUiLang('en');
                      showToast('Interface language set to English');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      uiLang === 'en' ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUiLang('ta');
                      showToast('இடைமுக மொழி தமிழ் என அமைக்கப்பட்டது');
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold font-tamil cursor-pointer transition-colors ${
                      uiLang === 'ta' ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    தமிழ்
                  </button>
                </div>
              </div>

              {/* Default landing view */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold">Default landing view</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Default page displayed after opening console.
                  </p>
                </div>
                <select
                  value={landingView}
                  onChange={(e) => {
                    setLandingView(e.target.value);
                    showToast(`Default landing view set to ${e.target.value}`);
                  }}
                  className="liquid-select px-3 py-1.5 rounded-xl text-xs font-semibold self-start sm:self-center"
                >
                  <option value="Overview">Overview</option>
                  <option value="Catalog">Catalog</option>
                  <option value="Playground">Playground</option>
                </select>
              </div>

              {/* Active local sessions */}
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold">Active local sessions</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Current sessions connected to local gateway.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                    2 active devices · localhost:50051
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('security')}
                    className="font-bold text-[var(--thinai-hue)] hover:underline cursor-pointer"
                  >
                    Manage →
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {tab === 'workspace' && (
        <article className="liquid-panel p-5 sm:p-6 flex flex-col gap-5">
          <h2 className="text-base font-extrabold tracking-tight pb-3 border-b border-[var(--hairline)]">
            Workspace configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">WORKSPACE DISPLAY NAME</span>
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl liquid-cell text-xs font-semibold text-[var(--text-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">SOVEREIGN COMPUTE REGION</span>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="liquid-select w-full px-3.5 py-2.5 rounded-2xl text-xs font-semibold"
              >
                <option value="Bengaluru-01 (Primary)">Bengaluru-01 (Primary)</option>
                <option value="Mumbai-02">Mumbai-02</option>
                <option value="Chennai-01">Chennai-01</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end pt-2 border-t border-[var(--hairline)]">
            <button
              type="button"
              onClick={() => showToast('Workspace settings updated')}
              className="min-h-9 px-5 rounded-full text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              Save workspace
            </button>
          </div>
        </article>
      )}

      {tab === 'billing' && (
        <article className="liquid-panel p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-4 h-4 text-[var(--gold)]" />
              <h2 className="text-base font-extrabold tracking-tight">Plan &amp; Billing</h2>
            </div>
            <Link
              href="/console/usage"
              className="px-4 py-1.5 rounded-full text-xs font-bold"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              Manage plans &amp; credits →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl liquid-cell">
              <p className="font-mono-label !text-[10px] text-[var(--text-muted)]">ACTIVE TIER</p>
              <p className="text-sm font-extrabold mt-1">
                {workspace === 'company' ? 'Marutham · Growth' : 'Mullai · Pro'}
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {workspace === 'company' ? '1,000 RPM · 120 concurrent' : '250 RPM · 32 concurrent'}
              </p>
            </div>
            <div className="p-4 rounded-2xl liquid-cell">
              <p className="font-mono-label !text-[10px] text-[var(--text-muted)]">CREDIT POOL (INR)</p>
              <p className="text-sm font-extrabold mt-1 tabular-nums">
                {workspace === 'company' ? '₹84,200.00' : '₹12,450.00'}
              </p>
              <p className="text-xs tone-ok-text mt-0.5">Rollover active · Never expires</p>
            </div>
            <div className="p-4 rounded-2xl liquid-cell">
              <p className="font-mono-label !text-[10px] text-[var(--text-muted)]">GSTIN &amp; AUTOPAY</p>
              <p className="text-sm font-extrabold mt-1 font-mono-code">29AAACR5055K1Z5</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">UPI AutoPay · aarav@okaxis</p>
            </div>
          </div>
        </article>
      )}

      {tab === 'security' && (
        <article className="liquid-panel p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="text-base font-extrabold tracking-tight pb-3 border-b border-[var(--hairline)]">
            Security &amp; sessions
          </h2>
          <label className="flex items-center justify-between py-2 gap-4 cursor-pointer">
            <div>
              <p className="text-xs font-extrabold">Two-factor authentication</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Require TOTP verification for API key creation
              </p>
            </div>
            <input
              type="checkbox"
              checked={totp}
              onChange={(e) => setTotp(e.target.checked)}
              className="rounded border-[var(--hairline-strong)] accent-[#d3b36a]"
            />
          </label>
          <div className="p-4 rounded-2xl liquid-cell flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold tone-risk-text">Revoke all active sessions</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Signs out all browser sessions except this one.
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast('Other sessions revoked')}
              className="min-h-9 px-4 rounded-full liquid-cell liquid-cell-hover font-bold text-xs tone-risk-text shrink-0 cursor-pointer"
            >
              Revoke sessions
            </button>
          </div>
        </article>
      )}

      {tab === 'appearance' && (
        <article className="liquid-panel p-5 sm:p-6 flex flex-col gap-5">
          <h2 className="text-base font-extrabold tracking-tight pb-3 border-b border-[var(--hairline)]">
            Appearance
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="p-4 rounded-2xl liquid-cell liquid-cell-hover flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="theme-mode"
                checked={theme === 'dark'}
                onChange={() => {
                  setTheme('dark');
                  showToast('Dark obsidian theme enabled');
                }}
                className="mt-0.5 accent-[#818cf8]"
              />
              <div>
                <p className="text-xs font-extrabold">Dark mode</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Liquid obsidian ground with frosted glass
                </p>
              </div>
            </label>

            <label className="p-4 rounded-2xl liquid-cell liquid-cell-hover flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="theme-mode"
                checked={theme === 'light'}
                onChange={() => {
                  setTheme('light');
                  showToast('White frosted theme enabled');
                }}
                className="mt-0.5 accent-[#4338ca]"
              />
              <div>
                <p className="text-xs font-extrabold">Light mode</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Clean daylight canvas with white glass
                </p>
              </div>
            </label>

            <label className="p-4 rounded-2xl liquid-cell liquid-cell-hover flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                name="theme-mode"
                onChange={() => {
                  const sys = window.matchMedia('(prefers-color-scheme: light)').matches
                    ? 'light'
                    : 'dark';
                  setTheme(sys);
                  showToast('Synced with system preference');
                }}
                className="mt-0.5 accent-[#818cf8]"
              />
              <div>
                <p className="text-xs font-extrabold">System preference</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Follows OS appearance</p>
              </div>
            </label>
          </div>
        </article>
      )}

      {tab === 'gateway' && (
        <article className="liquid-panel p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <h2 className="text-base font-extrabold tracking-tight">Local gRPC Gateway</h2>
            <span className="inline-flex items-center gap-1.5 font-mono-label !text-[10px] tone-ok-text">
              <ShieldCheck className="w-3.5 h-3.5" />
              CONNECTED
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">PRIMARY GRPC ENDPOINT</span>
              <input
                type="text"
                value={gatewayPort}
                onChange={(e) => setGatewayPort(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl liquid-cell font-mono-code text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="flex items-center justify-between px-4 py-2.5 rounded-2xl liquid-cell cursor-pointer">
              <div>
                <p className="text-xs font-extrabold">Mutual TLS (1.3)</p>
                <p className="text-[11px] text-[var(--text-muted)]">Encrypt local inter-process traffic</p>
              </div>
              <input
                type="checkbox"
                checked={tlsEnabled}
                onChange={(e) => setTlsEnabled(e.target.checked)}
                className="rounded border-[var(--hairline-strong)] accent-[#818cf8]"
              />
            </label>
          </div>
          <div className="flex justify-end pt-2 border-t border-[var(--hairline)]">
            <button
              type="button"
              onClick={() => showToast(`Gateway ${gatewayPort} verified healthy`)}
              className="min-h-9 px-5 rounded-full text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              Verify connection
            </button>
          </div>
        </article>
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
