"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, FileText, Search } from 'lucide-react';
import { AppShell } from '../AppShell';
import { HighlightedCode } from '../HighlightedCode';

type FilterTab = 'All' | 'Transport' | 'Access' | 'Billing' | 'Apps';
type CodeLang = 'grpcurl' | 'TypeScript' | 'Python';

interface DocEntry {
  id: string;
  group: 'TRANSPORT & ACCESS' | 'ACCOUNT' | 'APPLICATIONS';
  filter: Exclude<FilterTab, 'All'>;
  navLabel: string;
  badge: string;
  breadcrumbParts: string[];
  copyPath: string;
  headline: string;
  paragraphs: string[];
  codeSectionLabel: string;
  snippets: Record<CodeLang, string>;
  nextIds: [string, string];
  shortDesc: string;
}

const DOCS: DocEntry[] = [
  {
    id: 'grpc',
    group: 'TRANSPORT & ACCESS',
    filter: 'Transport',
    navLabel: 'gRPC & Transport (:50051)',
    badge: ':50051',
    breadcrumbParts: ['docs', 'transport', 'grpc.md'],
    copyPath: 'docs/transport/grpc.md',
    headline: 'Build on your own terms.',
    paragraphs: [
      'gRPC on :50051 serves as the primary transport protocol for Yazhi sovereign AI infrastructure, enabling low-latency, high-throughput model inference and streaming. The HTTP shim is reserved for inbound webhooks only.',
      'Local services bind securely to localhost:50051 for native inter-process communication without external telemetry.',
    ],
    codeSectionLabel: 'INSPECT GRPC SERVICES',
    snippets: {
      grpcurl: 'grpcurl -plaintext localhost:50051 list',
      TypeScript: `import { createYazhiClient } from '@yazhi/sdk';\n\nconst client = createYazhiClient({ endpoint: 'localhost:50051' });\nconst services = await client.health.listServices();`,
      Python: `import grpc\nfrom yazhi_pb2_grpc import GatewayStub\n\nchannel = grpc.insecure_channel("localhost:50051")\nstub = GatewayStub(channel)`,
    },
    nextIds: ['third-party-api', 'circle'],
    shortDesc: 'Primary :50051 gRPC transport & streaming spec',
  },
  {
    id: 'third-party-api',
    group: 'TRANSPORT & ACCESS',
    filter: 'Access',
    navLabel: 'THIRD_PARTY_API.md',
    badge: 'Access',
    breadcrumbParts: ['docs', 'access', 'THIRD_PARTY_API.md'],
    copyPath: 'docs/access/THIRD_PARTY_API.md',
    headline: 'Scoped keys for external clients.',
    paragraphs: [
      'Third-party integrations authenticate using scoped yz_live_ or yz_test_ tokens passed in the Authorization metadata header on every gRPC call.',
      'Rate limits and service permissions (Avai, Guru, Nyaya, Yazh) are enforced at the local gateway before inference execution.',
    ],
    codeSectionLabel: 'AUTHENTICATED GRPC REQUEST',
    snippets: {
      grpcurl: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"model":"avai-70b-instruct","prompt":"Vanakkam"}' \\\n  localhost:50051 yazhi.avai.v1.Reason/Generate`,
      TypeScript: `const res = await client.avai.generate({\n  apiKey: process.env.YAZHI_KEY,\n  model: 'avai-70b-instruct',\n  prompt: 'Vanakkam',\n});`,
      Python: `res = stub.Generate(\n    ReasonRequest(model="avai-70b-instruct", prompt="Vanakkam"),\n    metadata=[("authorization", f"Bearer {api_key}")],\n)`,
    },
    nextIds: ['circle', 'credits'],
    shortDesc: 'Authentication, rate limits, and client SDKs',
  },
  {
    id: 'circle',
    group: 'TRANSPORT & ACCESS',
    filter: 'Access',
    navLabel: 'CIRCLE.md',
    badge: 'Workspaces',
    breadcrumbParts: ['docs', 'access', 'CIRCLE.md'],
    copyPath: 'docs/access/CIRCLE.md',
    headline: 'Team boundaries & isolation.',
    paragraphs: [
      'Workspaces cleanly separate Personal exploration from Company production environments (such as Yazhi Labs Pvt Ltd), ensuring keys, audit logs, and billing remain isolated.',
      'Pass x-yazhi-workspace metadata on shared gateway deployments to route telemetry and quota accounting to the right Circle.',
    ],
    codeSectionLabel: 'WORKSPACE METADATA HEADER',
    snippets: {
      grpcurl: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -H "x-yazhi-workspace: company" \\\n  localhost:50051 yazhi.circle.v1.Workspace/GetStatus`,
      TypeScript: `const client = createYazhiClient({\n  endpoint: 'localhost:50051',\n  workspace: 'company',\n});`,
      Python: `status = circle_stub.GetStatus(\n    StatusRequest(),\n    metadata=[("x-yazhi-workspace", "company")],\n)`,
    },
    nextIds: ['credits', 'apps'],
    shortDesc: 'Team collaboration and resource isolation',
  },
  {
    id: 'credits',
    group: 'ACCOUNT',
    filter: 'Billing',
    navLabel: 'CREDITS.md',
    badge: 'Billing',
    breadcrumbParts: ['docs', 'account', 'CREDITS.md'],
    copyPath: 'docs/account/CREDITS.md',
    headline: 'Transparent INR credit metering.',
    paragraphs: [
      'Every workspace operates on predictable INR credit allocations with real-time per-token metering across reasoning, RAG retrieval, and Indic speech pipelines.',
      'Configure soft alert thresholds and hard monthly caps in Usage & Credits without interrupting active local gRPC streams.',
    ],
    codeSectionLabel: 'QUERY WORKSPACE BALANCE',
    snippets: {
      grpcurl: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  localhost:50051 yazhi.billing.v1.Credits/GetBalance`,
      TypeScript: `const balance = await client.billing.getBalance();\nconsole.log(balance.remainingInr); // "₹84,200.00"`,
      Python: `balance = billing_stub.GetBalance(BalanceRequest())\nprint(f"Remaining: ₹{balance.remaining_inr:,.2f}")`,
    },
    nextIds: ['apps', 'grpc'],
    shortDesc: 'INR allocations, token metering, and invoices',
  },
  {
    id: 'apps',
    group: 'APPLICATIONS',
    filter: 'Apps',
    navLabel: 'apps/README.md',
    badge: 'Core',
    breadcrumbParts: ['apps', 'README.md'],
    copyPath: 'apps/README.md',
    headline: 'Connect local & production apps.',
    paragraphs: [
      'Register each client application in the Apps registry to bind dedicated API keys, track per-app request volume, and receive signed HTTP webhook callbacks.',
      'Local prototypes connect directly to localhost:50051 with zero cloud proxy overhead.',
    ],
    codeSectionLabel: 'REGISTER APPLICATION CLIENT',
    snippets: {
      grpcurl: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_KEY" \\\n  -d '{"name":"indic-support-bot","env":"local"}' \\\n  localhost:50051 yazhi.apps.v1.Registry/CreateApp`,
      TypeScript: `const app = await client.apps.create({\n  name: 'indic-support-bot',\n  environment: 'local',\n});`,
      Python: `app = apps_stub.CreateApp(\n    CreateAppRequest(name="indic-support-bot", env="local")\n)`,
    },
    nextIds: ['grpc', 'third-party-api'],
    shortDesc: 'App registration, key binding, and webhooks',
  },
];

const FILTER_TABS: FilterTab[] = ['All', 'Transport', 'Access', 'Billing', 'Apps'];
const CODE_LANGS: CodeLang[] = ['grpcurl', 'TypeScript', 'Python'];
const GROUPS: DocEntry['group'][] = ['TRANSPORT & ACCESS', 'ACCOUNT', 'APPLICATIONS'];

export function DocumentationPage() {
  const [filterTab, setFilterTab] = useState<FilterTab>('All');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string>('grpc');
  const [codeLang, setCodeLang] = useState<CodeLang>('grpcurl');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DOCS.filter((d) => {
      const matchesTab = filterTab === 'All' || d.filter === filterTab;
      const matchesQuery =
        !q ||
        d.navLabel.toLowerCase().includes(q) ||
        d.copyPath.toLowerCase().includes(q) ||
        d.headline.toLowerCase().includes(q) ||
        d.badge.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [filterTab, search]);

  const activeDoc = useMemo(
    () => visibleDocs.find((d) => d.id === activeId) ?? visibleDocs[0] ?? DOCS[0],
    [visibleDocs, activeId]
  );

  const nextDocs = activeDoc.nextIds
    .map((id) => DOCS.find((d) => d.id === id))
    .filter((d): d is DocEntry => Boolean(d));

  const copyText = (val: string, key: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <AppShell breadcrumb="Documentation">
      {/* Editorial Title */}
      <section className="px-1">
        <h1 className="font-brand text-2xl sm:text-[30px] tracking-tight leading-tight">Documentation</h1>
        <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-1">
          Technical guides, gRPC transport specs, and repository references.
        </p>
      </section>

      {/* Filter Pills + Search */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Documentation categories">
          {FILTER_TABS.map((tab) => {
            const isActive = filterTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilterTab(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                  isActive
                    ? 'shadow-sm'
                    : 'liquid-cell liquid-cell-hover text-[var(--text-secondary)]'
                }`}
                style={
                  isActive
                    ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                    : undefined
                }
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64 rounded-full liquid-cell px-3.5 py-1.5 flex items-center">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter docs..."
            className="w-full bg-transparent border-0 p-0 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:ring-0 focus:outline-none"
          />
        </div>
      </section>

      {/* Unified Split Liquid Glass Reader */}
      <section className="liquid-panel !rounded-[24px] overflow-hidden grid grid-cols-1 lg:grid-cols-[296px_1fr] min-h-[500px]">
        {/* Left Navigation Index */}
        <aside className="p-4 border-b lg:border-b-0 lg:border-r border-[var(--hairline)] flex flex-col gap-5">
          {GROUPS.map((group) => {
            const items = visibleDocs.filter((d) => d.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="flex flex-col gap-1.5">
                <p className="px-2.5 font-mono-label !text-[10px] text-[var(--text-muted)] tracking-wider">
                  {group}
                </p>
                <ul className="flex flex-col gap-1">
                  {items.map((doc) => {
                    const isSelected = doc.id === activeDoc.id;
                    return (
                      <li key={doc.id}>
                        <button
                          type="button"
                          onClick={() => setActiveId(doc.id)}
                          className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-semibold border border-transparent cursor-pointer transition-colors duration-150 focus:!outline-none focus-visible:ring-1 focus-visible:ring-[var(--thinai-hue)]/40 ${
                            isSelected
                              ? 'liquid-nav-active text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-pill)]'
                          }`}
                        >
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[var(--thinai-hue)]"
                            />
                          )}
                          <span className="flex items-center gap-2 min-w-0">
                            <FileText
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSelected ? 'text-[var(--thinai-hue)]' : 'text-[var(--text-muted)]'
                              }`}
                            />
                            <span className="truncate">{doc.navLabel}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full liquid-cell font-mono-code text-[10px] text-[var(--text-muted)] shrink-0">
                            {doc.badge}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          {visibleDocs.length === 0 && (
            <p className="text-xs text-[var(--text-muted)] px-2 py-6 text-center">
              No documentation matches &quot;{search}&quot;.
            </p>
          )}
        </aside>

        {/* Right Reader Pane */}
        <div className="p-5 sm:p-7 flex flex-col justify-between gap-6 min-w-0">
          <div className="flex flex-col gap-5">
            {/* Breadcrumb & Copy Path */}
            <header className="flex flex-wrap items-center justify-between gap-3">
              <nav aria-label="Document path" className="flex items-center gap-1.5 font-mono-code text-xs text-[var(--text-muted)]">
                {activeDoc.breadcrumbParts.map((part, idx) => {
                  const isLast = idx === activeDoc.breadcrumbParts.length - 1;
                  return (
                    <React.Fragment key={part}>
                      {idx > 0 && <span>/</span>}
                      <span className={isLast ? 'font-semibold text-[var(--text-primary)]' : ''}>
                        {part}
                      </span>
                    </React.Fragment>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => copyText(activeDoc.copyPath, 'path')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
              >
                {copiedKey === 'path' ? (
                  <Check className="w-3.5 h-3.5 tone-ok-text" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'path' ? 'Copied' : 'Copy path'}</span>
              </button>
            </header>

            {/* Editorial Content */}
            <div className="flex flex-col gap-3 max-w-2xl">
              <h2 className="font-brand text-2xl sm:text-[28px] tracking-tight leading-tight text-[var(--text-primary)]">
                {activeDoc.headline}
              </h2>
              {activeDoc.paragraphs.map((p, idx) => (
                <p key={idx} className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {p}
                </p>
              ))}
            </div>

            {/* Tabbed Code Snippet Block */}
            <div className="flex flex-col gap-2">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)] tracking-wider">
                {activeDoc.codeSectionLabel}
              </span>
              <div className="rounded-2xl overflow-hidden bg-[#151722] border border-white/10 shadow-lg">
                <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Code language">
                    {CODE_LANGS.map((lang) => {
                      const isTab = codeLang === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          role="tab"
                          aria-selected={isTab}
                          onClick={() => setCodeLang(lang)}
                          className={`relative px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                            isTab ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {lang}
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
                    onClick={() => copyText(activeDoc.snippets[codeLang], 'code')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 font-mono-code text-xs text-slate-100 overflow-x-auto leading-relaxed">
                  <HighlightedCode code={activeDoc.snippets[codeLang]} />
                </pre>
              </div>
            </div>
          </div>

          {/* Bottom NEXT UP Row */}
          <footer className="pt-5 border-t border-[var(--hairline)] flex flex-col gap-2.5">
            <span className="font-mono-label !text-[10px] text-[var(--text-muted)] tracking-wider">
              NEXT UP
            </span>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                {nextDocs.map((nd) => (
                  <button
                    key={nd.id}
                    type="button"
                    onClick={() => {
                      setFilterTab('All');
                      setActiveId(nd.id);
                    }}
                    className="p-3 rounded-2xl liquid-cell liquid-cell-hover text-left cursor-pointer transition-all"
                  >
                    <p className="text-xs font-extrabold text-[var(--text-primary)]">
                      {nd.navLabel.replace('.md', '')} →
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      {nd.shortDesc}
                    </p>
                  </button>
                ))}
              </div>

              <Link
                href="/console/playground"
                className="min-h-10 px-5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-extrabold shrink-0 transition-transform active:scale-95 shadow-md"
                style={{
                  background: 'linear-gradient(135deg, #d9b663 0%, #c69a3f 100%)',
                  color: '#ffffff',
                }}
              >
                <span>Test in Playground →</span>
              </Link>
            </div>
          </footer>
        </div>
      </section>
    </AppShell>
  );
}
