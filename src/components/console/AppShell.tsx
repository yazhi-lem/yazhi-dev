"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { PixelYazhiWordmark } from './PixelYazhiWordmark';
import { InteractivePixelField } from './InteractivePixelField';
import {
  AppWindow,
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  Check,
  ChevronsUpDown,
  HeartPulse,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  ScrollText,
  Search,
  Send,
  Settings,
  Sparkles,
  Sun,
  Terminal,
  User,
  Users,
  X,
} from 'lucide-react';
import { useConsole } from './ConsoleContext';

interface AppShellProps {
  breadcrumb: string;
  children: React.ReactNode;
}

const SEARCH_ITEMS = [
  { label: 'Overview Dashboard', path: '/console', section: 'Workspace', hint: 'Metrics, services & quick start' },
  { label: 'AI Service Catalog', path: '/console/catalog', section: 'Workspace', hint: 'Avai, Guru, Nyaya, Yazh' },
  { label: 'Playground', path: '/console/playground', section: 'Workspace', hint: 'Interactive gRPC & REST testing' },
  { label: 'API Keys', path: '/console/keys', section: 'Build', hint: 'Manage yz_live_ & yz_test_ keys' },
  { label: 'Usage & Credits', path: '/console/usage', section: 'Build', hint: 'INR balance, tokens & invoices' },
  { label: 'Apps', path: '/console/apps', section: 'Build', hint: 'Connected applications & local clients' },
  { label: 'Team & Access', path: '/console/team', section: 'Manage', hint: 'Members, roles & invitations' },
  { label: 'Audit Log', path: '/console/audit', section: 'Manage', hint: 'Security & API access events' },
  { label: 'Settings', path: '/console/settings', section: 'Manage', hint: 'Workspace, billing & preferences' },
  { label: 'Documentation', path: '/console/docs', section: 'Support', hint: 'SDKs, gRPC & Tamil model guides' },
  { label: 'System Health', path: '/console/health', section: 'Support', hint: 'Local gateway & cluster status' },
];

export function AppShell({ breadcrumb, children }: AppShellProps) {
  const {
    theme,
    toggleTheme,
    workspace,
    setWorkspace,
    uiLang,
    setUiLang,
    sidebarCollapsed,
    toggleSidebarCollapse,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    searchOpen,
    setSearchOpen,
  } = useConsole();

  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [askLang, setAskLang] = useState<'en' | 'ta'>(uiLang);
  const [askInput, setAskInput] = useState('');

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setAskLang(uiLang);
    });
    return () => { active = false; };
  }, [uiLang]);
  const [askMessages, setAskMessages] = useState<{ role: 'assistant' | 'user'; text: string }[]>([
    {
      role: 'assistant',
      text: "Namaste! I'm Yazhi AI. Ask me about API keys, INR usage, or choosing the right sovereign AI service.",
    },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const syncAvatar = () => {
      try {
        setAvatarUrl(localStorage.getItem('yazhi_profile_avatar'));
      } catch {
        // Ignore
      }
    };
    queueMicrotask(syncAvatar);
    window.addEventListener('yazhi-avatar-updated', syncAvatar);
    window.addEventListener('storage', syncAvatar);
    return () => {
      window.removeEventListener('yazhi-avatar-updated', syncAvatar);
      window.removeEventListener('storage', syncAvatar);
    };
  }, []);

  const handleAskSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    let reply = '';
    if (lower.includes('key')) {
      reply =
        askLang === 'ta'
          ? 'API Keys பக்கத்தில் "Create API Key" மூலம் புதிய yz_live_ விசையை உருவாக்கலாம்.'
          : 'Head to API Keys → "Create API Key" to mint a scoped yz_live_ key for your gRPC :50051 gateway.';
    } else if (lower.includes('usage') || lower.includes('inr')) {
      reply =
        'Usage is not connected to this preview yet, so I cannot tell you a real balance.';
    } else {
      reply =
        askLang === 'ta'
          ? 'இது முன்னோட்டம்; நேரடிச் சேவைகளுடன் இன்னும் இணைக்கப்படவில்லை.' // DRAFT: native review pending
          : 'This is a preview: I am not connected to live services yet. See System Health for the gateway status.';
    }
    setAskMessages((prev) => [...prev, { role: 'user', text: trimmed }, { role: 'assistant', text: reply }]);
    setAskInput('');
  };

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setMobileSidebarOpen(false);
      setWsMenuOpen(false);
    });
    return () => { active = false; };
  }, [breadcrumb, setMobileSidebarOpen]);

  const isCompany = workspace === 'company';
  const isTa = uiLang === 'ta';

  const breadcrumbMap: Record<string, string> = {
    Overview: isTa ? 'மேலோட்டம்' : 'Overview',
    Catalog: isTa ? 'சேவைகள்' : 'Catalog',
    Playground: isTa ? 'பரிசோதனை' : 'Playground',
    'API Keys': isTa ? 'API விசைகள்' : 'API Keys',
    'Usage & Credits': isTa ? 'பயன்பாடு & இருப்பு' : 'Usage & Credits',
    Apps: isTa ? 'செயலிகள்' : 'Apps',
    'Team & Access': isTa ? 'குழு & அணுகல்' : 'Team & Access',
    'Audit Log': isTa ? 'தணிக்கை பதிவு' : 'Audit Log',
    Settings: isTa ? 'அமைப்புகள்' : 'Settings',
    Documentation: isTa ? 'ஆவணங்கள்' : 'Documentation',
    'System Health': isTa ? 'கணினி நிலை' : 'System Health',
  };
  const localizedBreadcrumb = breadcrumbMap[breadcrumb] || breadcrumb;

  const t = {
    overview: isTa ? 'மேலோட்டம்' : 'Overview',
    catalog: isTa ? 'சேவைகள்' : 'Catalog',
    playground: isTa ? 'பரிசோதனை' : 'Playground',
    apiKeys: isTa ? 'API விசைகள்' : 'API Keys',
    usage: isTa ? 'பயன்பாடு' : 'Usage & Credits',
    apps: isTa ? 'செயலிகள்' : 'Apps',
    team: isTa ? 'குழு' : 'Team & Access',
    audit: isTa ? 'தணிக்கை' : 'Audit Log',
    settings: isTa ? 'அமைப்புகள்' : 'Settings',
    docs: isTa ? 'ஆவணங்கள்' : 'Documentation',
    health: isTa ? 'கணினி நிலை' : 'System Health',
    wsBadge: isCompany
      ? isTa
        ? 'நிறுவன பணியிடம்'
        : 'COMPANY WORKSPACE'
      : isTa
      ? 'தனிப்பட்ட பணியிடம்'
      : 'PERSONAL WORKSPACE',
    searchPlaceholder: isTa ? 'தேடுக...' : 'Search anything...',
  };

  const filteredSearch = SEARCH_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.hint.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.section.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isNavActive = (href: string, exact = false) => exact ? pathname === href : pathname === href || pathname?.startsWith(href + '/');
  const navLinkClass = (href: string, exact = false) => {
    const isActive = exact ? pathname === href : pathname === href || pathname?.startsWith(href + '/');
    return isActive
      ? 'flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-extrabold liquid-nav-active'
      : 'flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] liquid-cell-hover';
  };

  return (
    <>
      <div className="ambient-light-field" aria-hidden="true">
        <div className="ambient-glow-primary" />
        <div className="ambient-glow-secondary" />
      </div>
      <InteractivePixelField />

      <div className="relative z-10 min-h-screen w-full">
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}
        {(wsMenuOpen || askOpen) && (
          <div
            className={`fixed inset-0 z-30 transition-all duration-300 ${
              wsMenuOpen ? 'thinai-backdrop backdrop-blur-md bg-transparent' : ''
            }`}
            onClick={() => {
              setWsMenuOpen(false);
              setAskOpen(false);
            }}
          />
        )}

        {/* Full-Window Unified Console Frame (no backdrop-filter on root shell so fixed sidebar & sticky header stay viewport-locked) */}
        <div id="console-shell" className="min-h-screen w-full flex flex-col">
          {/* Unified Top Bar with Smooth Blended Blur */}
          <header className="sticky top-0 z-40 h-16 px-4 lg:px-6 flex items-center justify-between gap-3">
            {/* Soft-edge frosted backdrop layer (no hard line cut) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-20 -z-10 backdrop-blur-2xl backdrop-saturate-150"
              style={{
                background:
                  'linear-gradient(180deg, color-mix(in srgb, var(--ground) 90%, transparent) 0%, color-mix(in srgb, var(--ground) 65%, transparent) 60%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
                maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
              }}
            />
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div
                className={`flex items-center gap-2.5 shrink-0 transition-all duration-200 ${
                  sidebarCollapsed ? 'lg:w-auto' : 'lg:w-[224px]'
                }`}
              >
                <button
                  type="button"
                  id="sidebar-collapse-btn"
                  onClick={toggleSidebarCollapse}
                  aria-expanded={!sidebarCollapsed}
                  aria-controls="app-sidebar"
                  aria-label="Collapse or expand sidebar"
                  title={sidebarCollapsed ? 'Expand sidebar (⌘\\)' : 'Collapse sidebar (⌘\\)'}
                  className="group relative w-10 h-10 inline-flex items-center justify-center shrink-0 cursor-pointer rounded-full"
                >
                  <img
                    src="/console/yazhi-mark.svg"
                    alt="Yazhi three-bubble mark"
                    className="w-9 h-9 object-contain shrink-0 transition-all duration-200 group-hover:opacity-0 group-hover:scale-90"
                  />
                  <span className="absolute inset-0 rounded-full liquid-cell inline-flex items-center justify-center opacity-0 scale-90 transition-all duration-200 group-hover:opacity-100 group-hover:scale-100 text-[var(--thinai-hue)]">
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" />
                    )}
                  </span>
                </button>
                <Link href="/console" className="flex items-center gap-1.5 shrink-0">
                  <PixelYazhiWordmark widthPx={60} heightPx={30} />
                  <span className="hidden sm:inline-flex font-mono-label !text-[9.5px] px-1.5 py-0.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--glass-pill)] text-[var(--text-secondary)]">
                    CONSOLE
                  </span>
                </Link>
              </div>
              <span className="hidden sm:block lg:hidden h-4 w-px bg-[var(--hairline-strong)] shrink-0" aria-hidden="true" />
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-xs min-w-0 lg:pl-3">
                <span className={`text-[var(--text-secondary)] truncate ${isTa ? 'font-tamil text-[11px]' : ''}`}>
                  {isCompany
                    ? isTa ? 'யாழி லேப்ஸ்' : 'Yazhi Labs Pvt Ltd'
                    : isTa ? 'தனிப்பட்ட பணியிடம்' : 'Personal Workspace'}
                </span>
                <span className="text-[var(--text-muted)]">/</span>
                <span className={`font-extrabold truncate ${isTa ? 'font-tamil text-[11px]' : ''}`}>
                  {localizedBreadcrumb}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden xl:flex items-center relative w-56 rounded-full liquid-cell liquid-cell-hover px-3 py-1.5 text-left cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0" />
                <span className="flex-1 text-xs text-[var(--text-muted)] truncate">{t.searchPlaceholder}</span>
                <kbd className="ml-2 font-mono-label text-[10px] px-1.5 py-0.5 rounded liquid-cell text-[var(--text-muted)] shrink-0">
                  ⌘K
                </kbd>
              </button>
              <Link
                href="/console/health"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full liquid-cell liquid-cell-hover"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" aria-hidden="true" />
                <span className="font-mono-label !text-[10px] tone-ok-text whitespace-nowrap">LOCAL · HEALTHY</span>
              </Link>

              {/* Ask Yazhi AI in Top Nav Bar */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAskOpen((o) => !o)}
                  aria-expanded={askOpen}
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full liquid-cell liquid-cell-hover cursor-pointer transition-transform active:scale-95"
                >
                  <span
                    className="w-6 h-6 yz-droplet inline-flex items-center justify-center shrink-0"
                    style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                  >
                    <img src="/console/yazhi-mark.svg" alt="" className="w-3.5 h-3.5 object-contain" />
                  </span>
                  <span className="hidden sm:inline text-xs font-extrabold whitespace-nowrap">Ask Yazhi AI</span>
                  <Sparkles className="w-3 h-3 text-[var(--thinai-hue)] shrink-0" />
                </button>

                {askOpen && (
                  <section
                    aria-label="Ask Yazhi AI assistant"
                    className="absolute right-0 mt-2 w-80 sm:w-96 liquid-popover rounded-2xl overflow-hidden flex flex-col z-50 thinai-modal-glide"
                  >
                    <header className="px-4 py-3 border-b border-[var(--hairline)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 yz-droplet flex items-center justify-center shrink-0"
                          style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                        >
                          <img src="/console/yazhi-mark.svg" alt="" className="w-3.5 h-3.5 object-contain" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h2 className="text-xs font-extrabold truncate">Ask Yazhi AI</h2>
                            <span className="px-1.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[9px] tone-ok-text whitespace-nowrap">
                              ● Live
                            </span>
                          </div>
                          <p className="font-mono-label !text-[9px] text-[var(--text-muted)] truncate">
                            Your console sidekick
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="inline-flex items-center p-0.5 rounded-full liquid-cell" role="group">
                          <button
                            type="button"
                            onClick={() => setAskLang('en')}
                            className={`px-2 py-0.5 rounded-full text-[10px] cursor-pointer ${
                              askLang === 'en' ? 'font-extrabold liquid-nav-active' : 'font-bold text-[var(--text-secondary)]'
                            }`}
                          >
                            EN
                          </button>
                          <button
                            type="button"
                            onClick={() => setAskLang('ta')}
                            className={`px-2 py-0.5 rounded-full text-[10px] cursor-pointer font-tamil ${
                              askLang === 'ta' ? 'font-extrabold liquid-nav-active' : 'font-bold text-[var(--text-secondary)]'
                            }`}
                          >
                            தமிழ்
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAskOpen(false)}
                          aria-label="Close Ask Yazhi AI"
                          className="p-1 rounded-full liquid-cell liquid-cell-hover shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </header>

                    <div className="p-3.5 max-h-64 overflow-y-auto flex flex-col gap-2.5 text-xs">
                      {askMessages.map((m, idx) => (
                        <div
                          key={idx}
                          className={`p-2.5 rounded-2xl leading-relaxed ${
                            m.role === 'user' ? 'self-end max-w-[85%] font-semibold' : 'liquid-cell'
                          }`}
                          style={
                            m.role === 'user'
                              ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                              : undefined
                          }
                        >
                          {m.text}
                        </div>
                      ))}
                      {askMessages.length === 1 && (
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'How do I create an API key?',
                            'Explain my usage.',
                            'Which service should I use?',
                          ].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => handleAskSend(preset)}
                              className="px-2.5 py-1 rounded-full liquid-cell liquid-cell-hover text-[11px] font-bold cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAskSend(askInput);
                      }}
                      className="p-2.5 border-t border-[var(--hairline)] flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={askInput}
                        onChange={(e) => setAskInput(e.target.value)}
                        placeholder="Ask about keys, INR usage, models..."
                        className="flex-1 px-3.5 py-1.5 rounded-full liquid-cell text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Send message"
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                        style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </section>
                )}
              </div>

              {/* Direct 1-Click Language Switch (EN <-> தமிழ்) */}
              <button
                type="button"
                onClick={() => setUiLang(uiLang === 'en' ? 'ta' : 'en')}
                aria-label="Switch interface language"
                title={uiLang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்று'}
                className="w-9 h-9 rounded-full liquid-cell liquid-cell-hover inline-flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              >
                <Languages className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Switch light or dark theme"
                className="w-9 h-9 rounded-full liquid-cell liquid-cell-hover inline-flex items-center justify-center cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Unified Shell Body */}
          <div className="flex-1 flex min-w-0 relative">
            {/* Fixed Left Sidebar (always shows all nav options, never overlaps footer) */}
            <aside
              id="app-sidebar"
              className={`fixed top-0 left-0 bottom-0 lg:pt-20 p-3.5 border-r border-[var(--hairline-strong)] flex flex-col justify-between bg-[var(--ground)] lg:bg-[color-mix(in_srgb,var(--ground)_94%,transparent)] lg:backdrop-blur-2xl transition-transform duration-300 ${
                mobileSidebarOpen ? 'translate-x-0' : '-translate-x-[120%] lg:translate-x-0'
              } ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${
                wsMenuOpen ? 'ws-menu-open z-50 overflow-visible' : 'z-50 lg:z-20 overflow-y-auto'
              }`}
            >
              <div className="flex flex-col gap-3.5">
                <div className="flex lg:hidden items-center justify-between px-1 pb-2 border-b border-[var(--hairline)]">
                  <div className="flex items-center gap-2">
                    <img src="/console/yazhi-mark.svg" alt="Yazhi logo" className="w-5 h-5 object-contain" />
                    <span className="font-wordmark text-lg leading-none">Yazhi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    aria-label="Close sidebar"
                    className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Workspace Switcher */}
                <div className="relative">
                  <div className="sb-ws-badge px-1 mb-1.5 flex items-center justify-between">
                    <span className={`font-mono-label text-[10px] px-2 py-0.5 rounded-full liquid-cell text-[var(--thinai-hue)] ${isTa ? 'font-tamil !normal-case' : ''}`}>
                      {t.wsBadge}
                    </span>
                  </div>
                  <button
                    id="workspace-switcher-btn"
                    type="button"
                    onClick={() => setWsMenuOpen((o) => !o)}
                    aria-expanded={wsMenuOpen}
                    aria-haspopup="listbox"
                    title="Switch workspace"
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl liquid-cell liquid-cell-hover text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 yz-droplet inline-flex items-center justify-center shrink-0"
                        style={{ ['--droplet-tint' as string]: isCompany ? '#5ba4d6' : '#9b8cf2' }}
                      >
                        {isCompany ? <Building2 className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                      </span>
                      <div className="sb-label min-w-0">
                        <p className="text-xs font-extrabold truncate">
                          {isCompany ? 'Yazhi Labs Pvt Ltd' : 'Personal Workspace'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {isCompany ? 'Team · 8 members' : 'Individual.account'}
                        </p>
                      </div>
                    </div>
                    <ChevronsUpDown className="sb-ws-chevron w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  </button>

                  {wsMenuOpen && (
                    <div
                      id="workspace-menu"
                      role="listbox"
                      className="absolute left-0 mt-2 lg:mt-0 lg:left-full lg:top-0 lg:ml-7 w-[256px] liquid-popover rounded-2xl p-2 z-50 thinai-modal-glide"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspace('personal');
                          setWsMenuOpen(false);
                        }}
                        className="w-full flex items-start gap-2.5 p-2.5 rounded-xl liquid-cell-hover text-left cursor-pointer"
                      >
                        <span
                          className="w-7 h-7 yz-droplet inline-flex items-center justify-center shrink-0 mt-0.5"
                          style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                        >
                          <User className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[var(--text-primary)]">
                              Personal Workspace
                            </span>
                            {!isCompany && <Check className="w-4 h-4 tone-gold-text shrink-0" />}
                          </div>
                          <p className="text-[11px] leading-snug text-[var(--text-secondary)] mt-0.5">
                            Individual.account · Keys &amp; usage.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setWorkspace('company');
                          setWsMenuOpen(false);
                        }}
                        className="w-full flex items-start gap-2.5 p-2.5 rounded-xl liquid-cell-hover text-left mt-1 cursor-pointer"
                      >
                        <span
                          className="w-7 h-7 yz-droplet inline-flex items-center justify-center shrink-0 mt-0.5"
                          style={{ ['--droplet-tint' as string]: '#5ba4d6' }}
                        >
                          <Building2 className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-[var(--text-primary)]">
                              Yazhi Labs Pvt Ltd
                            </span>
                            {isCompany && <Check className="w-4 h-4 tone-gold-text shrink-0" />}
                          </div>
                          <p className="text-[11px] leading-snug text-[var(--text-secondary)] mt-0.5">
                            Team projects, shared keys &amp; billing.
                          </p>
                        </div>
                      </button>

                      <div className="my-1.5 border-t border-[var(--hairline-strong)]" />
                      <Link
                        href="/console/onboarding/company"
                        onClick={() => setWsMenuOpen(false)}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl liquid-cell-hover text-xs font-bold text-[var(--text-primary)]"
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-[var(--thinai-hue)]" />
                        <span>Create workspace</span>
                      </Link>
                      <Link
                        href="/console/workspaces"
                        onClick={() => setWsMenuOpen(false)}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl liquid-cell-hover text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Switch or join workspace</span>
                      </Link>
                    </div>
                  )}
                </div>

                <nav aria-label="Console navigation" className="flex flex-col gap-3">
                  <div>
                    <p className="sb-section-label px-3 mb-1.5 font-mono-label text-[var(--text-muted)]">
                      WORKSPACE
                    </p>
                    <ul className="flex flex-col gap-1">
                      <li>
                        <Link href="/console" className={navLinkClass("/console", true)} title={t.overview}>

                              <LayoutDashboard
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console", true) ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.overview}</span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/catalog" className={navLinkClass("/console/catalog")} title={t.catalog}>

                              <Boxes
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/catalog") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.catalog}</span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/playground" className={navLinkClass("/console/playground")} title={t.playground}>

                              <Terminal
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/playground") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.playground}</span>
                            
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="sb-section-label px-3 mb-1.5 font-mono-label text-[var(--text-muted)]">
                      BUILD
                    </p>
                    <ul className="flex flex-col gap-1">
                      <li>
                        <Link
                          href="/console/keys"
                          className={
                            isNavActive("/console/keys")
                              ? 'flex items-center justify-between gap-2 px-3 py-1.5 rounded-full text-xs font-extrabold liquid-nav-active'
                              : 'flex items-center justify-between gap-2 px-3 py-1.5 rounded-full text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] liquid-cell-hover'
                          }
                          title={t.apiKeys}
                        >

                              <span className="flex items-center gap-2.5">
                                <KeyRound
                                  className={`w-4 h-4 shrink-0 ${isNavActive("/console/keys") ? 'text-[var(--thinai-hue)]' : ''}`}
                                />
                                <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.apiKeys}</span>
                              </span>
                              <span className="sb-badge px-2 py-0.5 rounded-full liquid-cell font-mono-label text-[10px] text-[var(--text-primary)]">
                                {isCompany ? '5' : '2'}
                              </span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/usage" className={navLinkClass("/console/usage")} title={t.usage}>

                              <BarChart3
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/usage") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.usage}</span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/apps" className={navLinkClass("/console/apps")} title={t.apps}>

                              <AppWindow
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/apps") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.apps}</span>
                            
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="sb-section-label px-3 mb-1.5 font-mono-label text-[var(--text-muted)]">
                      MANAGE
                    </p>
                    <ul className="flex flex-col gap-1">
                      <li>
                        <Link href="/console/team" className={navLinkClass("/console/team")} title={t.team}>

                              <Users
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/team") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.team}</span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/audit" className={navLinkClass("/console/audit")} title={t.audit}>

                              <ScrollText
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/audit") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.audit}</span>
                            
                        </Link>
                      </li>
                      <li>
                        <Link href="/console/settings" className={navLinkClass("/console/settings")} title={t.settings}>

                              <Settings
                                className={`w-4 h-4 shrink-0 ${isNavActive("/console/settings") ? 'text-[var(--thinai-hue)]' : ''}`}
                              />
                              <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.settings}</span>
                            
                        </Link>
                      </li>
                    </ul>
                  </div>
                </nav>
              </div>

              <div className="sidebar-footer pt-4 mt-4 border-t border-[var(--hairline)] flex flex-col gap-1">
                <Link href="/console/docs" className={navLinkClass("/console/docs")} title={t.docs}>

                      <BookOpen
                        className={`w-4 h-4 shrink-0 ${isNavActive("/console/docs") ? 'text-[var(--thinai-hue)]' : ''}`}
                      />
                      <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.docs}</span>
                    
                </Link>
                <Link href="/console/health" className={navLinkClass("/console/health")} title={t.health}>

                      <HeartPulse
                        className={`w-4 h-4 shrink-0 ${isNavActive("/console/health") ? 'text-[var(--thinai-hue)]' : ''}`}
                      />
                      <span className={`sb-label ${isTa ? 'font-tamil text-[11px]' : ''}`}>{t.health}</span>
                    
                </Link>
                <div className="sb-user-row mt-2 pt-3 border-t border-[var(--hairline)] flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2.5 min-w-0" title="Aarav Krishnan (aarav@yazhi.ai)">
                    <span
                      className="w-8 h-8 yz-droplet font-extrabold text-xs inline-flex items-center justify-center shrink-0 overflow-hidden"
                      style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt="Aarav Krishnan"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        'AK'
                      )}
                    </span>
                    <div className="sb-user-meta min-w-0">
                      <p className="text-xs font-extrabold truncate">Aarav Krishnan</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">aarav@yazhi.ai</p>
                    </div>
                  </div>
                  <Link
                    href="/console/login?signedOut=1"
                    aria-label="Sign out"
                    title="Sign out"
                    className="sb-signout-btn p-2 rounded-full liquid-cell liquid-cell-hover text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </aside>

            {/* Main Workspace Area */}
            <main
              className={`flex-1 min-w-0 p-4 lg:px-5 lg:py-4 pb-10 transition-[padding] duration-200 ${
                sidebarCollapsed ? 'lg:pl-[92px]' : 'lg:pl-[258px]'
              }`}
            >
              <div className="w-full flex flex-col gap-3.5">
                {/* Until every page reads yazhi-api, say so on every page. */}
                <p role="note" className="liquid-panel px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                  {uiLang === 'ta'
                    ? 'முன்னோட்டம்: இங்குள்ள சேவைகள், மாதிரிகள், பயன்பாடு, கட்டணம், குழு விவரங்கள் மாதிரித் தரவு.' // DRAFT: native review pending
                    : 'Preview: services, models, usage, billing and team details here are sample data.'}
                </p>
                {children}
              </div>
            </main>
          </div>

          {/* Persistent Console Footer (starts right of fixed sidebar so it never overlaps avatar) */}
          <footer
            className={`px-5 py-2.5 border-t border-[var(--hairline)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] transition-[margin] duration-200 ${
              sidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-[240px]'
            }`}
          >
            <span>✦ Thoughtfully built. Locally grounded.</span>
            <span className="font-mono-label tracking-wider">YAZHI CONSOLE / v1.0 · LOCAL PREVIEW</span>
          </footer>
        </div>
      </div>

      {/* Global Search Command Palette (⌘K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg liquid-popover rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--hairline)]">
              <Search className="w-4 h-4 text-[var(--thinai-hue)] shrink-0" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to any page, service, or setting..."
                className="flex-1 bg-transparent border-0 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="font-mono-label text-[10px] px-2 py-1 rounded liquid-cell text-[var(--text-muted)] cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 flex flex-col gap-1">
              {filteredSearch.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    router.push(item.path);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl liquid-cell-hover text-left cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[var(--text-primary)]">{item.label}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{item.hint}</p>
                  </div>
                  <span className="font-mono-label text-[10px] px-2 py-0.5 rounded-full liquid-cell text-[var(--text-secondary)]">
                    {item.section}
                  </span>
                </button>
              ))}
              {filteredSearch.length === 0 && (
                <p className="text-xs text-[var(--text-muted)] text-center py-6">No matching pages found.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
