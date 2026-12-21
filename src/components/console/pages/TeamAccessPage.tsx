"use client";

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  MoreHorizontal,
  Search,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AppShell } from '../AppShell';
import { useConsole } from '../ConsoleContext';

type TeamTab = 'members' | 'invites' | 'roles' | 'sso';
type MemberRole = 'Owner' | 'Admin' | 'Member' | 'Developer';

interface TeamMember {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: MemberRole;
  serviceAccess: string;
  twoFactor: boolean;
  lastActive: string;
  status: 'Active' | 'Invited';
  tint: string;
}

const INITIAL_MEMBERS: TeamMember[] = [
  {
    id: 'm1',
    initials: 'AK',
    name: 'Aarav Krishnan',
    email: 'aarav@yazhi.ai',
    role: 'Owner',
    serviceAccess: 'All services · 3 keys',
    twoFactor: true,
    lastActive: 'Just now',
    status: 'Active',
    tint: '#9b8cf2',
  },
  {
    id: 'm2',
    initials: 'MN',
    name: 'Meera Nair',
    email: 'meera@yazhi.ai',
    role: 'Admin',
    serviceAccess: 'All services · 2 keys',
    twoFactor: true,
    lastActive: '14m ago',
    status: 'Active',
    tint: '#5ba4d6',
  },
  {
    id: 'm3',
    initials: 'RK',
    name: 'Rohan Kulkarni',
    email: 'rohan@yazhi.ai',
    role: 'Member',
    serviceAccess: 'Avai, Guru · 1 key',
    twoFactor: true,
    lastActive: '2h ago',
    status: 'Active',
    tint: '#4f9d6b',
  },
  {
    id: 'm4',
    initials: 'PS',
    name: 'Priya Subramanian',
    email: 'priya@yazhi.ai',
    role: 'Developer',
    serviceAccess: 'Playground, Yazh',
    twoFactor: false,
    lastActive: 'Invited 1d ago',
    status: 'Invited',
    tint: '#d3b36a',
  },
];

export function TeamAccessPage() {
  const { workspace, setWorkspace } = useConsole();
  const isCompany = workspace === 'company';

  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [tab, setTab] = useState<TeamTab>('members');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | MemberRole>('All');

  const [enforce2fa, setEnforce2fa] = useState(true);
  const [restrictKeys, setRestrictKeys] = useState(true);
  const [ssoDomain, setSsoDomain] = useState('yazhi.ai');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [switchOpen, setSwitchOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<MemberRole, 'Owner'>>('Developer');

  const activeCount = members.filter((m) => m.status === 'Active').length;
  const invitedCount = members.filter((m) => m.status === 'Invited').length;
  const seatLimit = 8;

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (tab === 'invites' && m.status !== 'Invited') return false;
      const matchesRole = roleFilter === 'All' || m.role === roleFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.serviceAccess.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [members, tab, roleFilter, search]);

  const handleRoleChange = (id: string, nextRole: MemberRole) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role: nextRole } : m)));
  };

  const handleRemoveMember = (id: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== id));
    setOpenMenuId(null);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const localPart = inviteEmail.split('@')[0] || 'Member';
    const name = localPart.charAt(0).toUpperCase() + localPart.slice(1);
    const initials = name.slice(0, 2).toUpperCase();
    setMembers((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        initials,
        name,
        email: inviteEmail.trim(),
        role: inviteRole,
        serviceAccess: 'Playground, Avai',
        twoFactor: false,
        lastActive: 'Invited just now',
        status: 'Invited',
        tint: '#d3b36a',
      },
    ]);
    setInviteEmail('');
    setInviteOpen(false);
  };

  return (
    <AppShell breadcrumb="Team & Access">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">Team &amp; Access</h1>
            <span className="font-mono-label !text-[10px] px-2.5 py-0.5 rounded-full liquid-cell text-[var(--text-secondary)]">
              {isCompany ? 'COMPANY WORKSPACE' : 'PERSONAL WORKSPACE'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Manage workspace members, role-based access, pending invites, and SSO policies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSwitchOpen(true)}
            className="min-h-9 px-3.5 rounded-full liquid-cell liquid-cell-hover font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Switch workspace</span>
          </button>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="min-h-9 px-4 rounded-full font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Invite member</span>
          </button>
        </div>
      </section>

      {/* Tabs + Search + Role Filter */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-1">
        <div className="inline-flex flex-wrap items-center p-1 rounded-full liquid-cell gap-0.5 self-start">
          {(
            [
              { id: 'members', label: 'Members', count: activeCount },
              { id: 'invites', label: 'Pending invites', count: invitedCount },
              { id: 'roles', label: 'Roles & permissions' },
              { id: 'sso', label: 'SSO & policies' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors focus:!outline-none ${
                  active
                    ? 'shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }
                    : undefined
                }
              >
                <span>{t.label}</span>
                {'count' in t && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-code ${
                      active ? 'bg-white/20 text-white' : 'liquid-cell text-[var(--text-muted)]'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56 rounded-full liquid-cell px-3.5 py-1.5 flex items-center">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] mr-2 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members..."
              className="w-full bg-transparent border-0 p-0 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:ring-0 focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'All' | MemberRole)}
            className="liquid-select px-3 py-1.5 rounded-full text-xs font-bold"
          >
            <option value="All">All roles</option>
            <option value="Owner">Owner</option>
            <option value="Admin">Admin</option>
            <option value="Member">Member</option>
            <option value="Developer">Developer</option>
          </select>
        </div>
      </section>

      {/* Main Content Area */}
      {(tab === 'members' || tab === 'invites') && (
        <section className="liquid-panel overflow-visible">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--hairline)]">
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">MEMBER</th>
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">ROLE</th>
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                    SERVICE ACCESS
                  </th>
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">2FA</th>
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">
                    LAST ACTIVE
                  </th>
                  <th className="px-5 py-3.5 font-mono-label !text-[10px] text-[var(--text-muted)]">STATUS</th>
                  <th className="px-4 py-3.5 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)] text-xs">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-9 h-9 yz-droplet font-extrabold text-xs inline-flex items-center justify-center shrink-0"
                          style={{ ['--droplet-tint' as string]: m.tint }}
                        >
                          {m.initials}
                        </span>
                        <div>
                          <p className="font-extrabold text-[var(--text-primary)]">{m.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{m.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      {m.role === 'Owner' ? (
                        <span className="px-2.5 py-1 rounded-full liquid-cell font-bold text-[11px] text-[var(--thinai-hue)]">
                          Owner
                        </span>
                      ) : (
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value as MemberRole)}
                          className="liquid-select px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Member">Member</option>
                          <option value="Developer">Developer</option>
                        </select>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-[var(--text-secondary)] font-medium whitespace-nowrap">
                      {m.serviceAccess}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {m.twoFactor ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11px] font-bold tone-ok-text">
                          ✓ 2FA On
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-[11px] font-bold tone-gold-text">
                          ⏳ Pending
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                      {m.lastActive}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {m.status === 'Active' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11px] font-bold tone-ok-text">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-[11px] font-bold tone-gold-text">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#d3b36a]" />
                          Invited
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenuId(openMenuId === m.id ? null : m.id)}
                        aria-label={`Actions for ${m.name}`}
                        className="p-1.5 rounded-full liquid-cell-hover text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {openMenuId === m.id && m.role !== 'Owner' && (
                        <div className="absolute right-6 top-11 z-30 w-36 liquid-popover rounded-xl p-1.5 text-left">
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m.id)}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold tone-risk-text hover:bg-white/5 text-left cursor-pointer"
                          >
                            Remove access
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-xs text-[var(--text-muted)]">
                      No members match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'roles' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { role: 'Owner', perms: 'Full workspace billing, GSTIN, SSO & member management' },
            { role: 'Admin', perms: 'Create/revoke API keys, invite members, manage apps' },
            { role: 'Developer', perms: 'Playground access, gRPC inference, view logs' },
            { role: 'Member', perms: 'Read-only access to assigned services & docs' },
          ].map((r) => (
            <article key={r.role} className="liquid-panel p-4 flex flex-col gap-1.5">
              <h3 className="text-sm font-extrabold">{r.role}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{r.perms}</p>
            </article>
          ))}
        </section>
      )}

      {tab === 'sso' && (
        <section className="liquid-panel p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 tone-ok-text" />
              <h2 className="text-sm font-extrabold">SAML 2.0 &amp; Domain Verification</h2>
            </div>
            <span className="font-mono-label !text-[10px] tone-ok-text">VERIFIED</span>
          </div>
          <label className="flex flex-col gap-1.5 max-w-sm">
            <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">VERIFIED WORKSPACE DOMAIN</span>
            <input
              type="text"
              value={ssoDomain}
              onChange={(e) => setSsoDomain(e.target.value)}
              className="px-3.5 py-2 rounded-xl liquid-cell font-mono-code text-xs"
            />
          </label>
        </section>
      )}

      {/* Bottom 2-Card Summary & Access Guardrails */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Seat & Workspace Summary */}
        <article className="liquid-panel p-5 flex flex-col justify-between gap-3">
          <h2 className="text-sm font-extrabold tracking-tight">Seat &amp; Workspace Summary</h2>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-extrabold">
              {isCompany ? 'Yazhi Labs Pvt Ltd' : 'Personal Workspace'} · {activeCount} of {seatLimit} seats used
            </p>
            <div className="w-full h-2 rounded-full liquid-cell overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((activeCount / seatLimit) * 100))}%`,
                  backgroundColor: '#5b52f0',
                }}
              />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">Shared gRPC keys · INR billing</p>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {Math.max(0, seatLimit - activeCount)} remaining seats available · Next billing on Jan 1, 2027
          </p>
        </article>

        {/* Access Guardrails */}
        <article className="liquid-panel p-5 flex flex-col justify-between gap-3">
          <h2 className="text-sm font-extrabold tracking-tight">Access Guardrails</h2>
          <div className="divide-y divide-[var(--hairline)]">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold">Enforce 2FA for all workspace members</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Require multi-factor authentication for all users.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enforce2fa}
                onClick={() => setEnforce2fa((v) => !v)}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  enforce2fa ? 'bg-[#5b52f0]' : 'bg-slate-400/35'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    enforce2fa ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="pt-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold">Restrict API key creation to Admins &amp; Owners</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Members cannot generate new API keys.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={restrictKeys}
                onClick={() => setRestrictKeys((v) => !v)}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                  restrictKeys ? 'bg-[#5b52f0]' : 'bg-slate-400/35'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    restrictKeys ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Switch Workspace Modal */}
      {switchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSwitchOpen(false)}
        >
          <div
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4 thinai-modal-glide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">Switch Workspace</h2>
              <button
                type="button"
                onClick={() => setSwitchOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setWorkspace('personal');
                  setSwitchOpen(false);
                }}
                className="p-3.5 rounded-2xl liquid-cell liquid-cell-hover flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-[#9b8cf2]" />
                  <div>
                    <p className="text-xs font-extrabold">Personal Workspace</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Individual.account</p>
                  </div>
                </div>
                {!isCompany && <Check className="w-4 h-4 tone-gold-text" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkspace('company');
                  setSwitchOpen(false);
                }}
                className="p-3.5 rounded-2xl liquid-cell liquid-cell-hover flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-[#5ba4d6]" />
                  <div>
                    <p className="text-xs font-extrabold">Yazhi Labs Pvt Ltd</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Company workspace · 8 seats</p>
                  </div>
                </div>
                {isCompany && <Check className="w-4 h-4 tone-gold-text" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setInviteOpen(false)}
        >
          <form
            onSubmit={handleInvite}
            className="w-full max-w-md liquid-popover rounded-2xl p-6 flex flex-col gap-4 thinai-modal-glide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">Invite team member</h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">WORK EMAIL</span>
              <input
                required
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@yazhi.ai"
                className="px-3.5 py-2.5 rounded-2xl liquid-cell text-xs"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">ROLE</span>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Exclude<MemberRole, 'Owner'>)}
                className="liquid-select px-3.5 py-2.5 rounded-2xl text-xs font-bold"
              >
                <option value="Developer">Developer</option>
                <option value="Member">Member</option>
                <option value="Admin">Admin</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="px-4 py-2 rounded-full liquid-cell text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Send invite
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
