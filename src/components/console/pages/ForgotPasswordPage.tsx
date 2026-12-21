"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { AuthShell } from '../AuthShell';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('aarav@yazhi.ai');
  const [sent, setSent] = useState(false);

  return (
    <AuthShell
      rightSlot={
        <span className="font-mono-label !text-[10px] px-2.5 py-1 rounded-full liquid-cell text-[var(--text-secondary)]">
          PASSWORD RESET
        </span>
      }
      footerRight="Demo prototype · No real reset emails are dispatched"
    >
      <section className="thinai-modal-glide w-full max-w-md liquid-panel p-6 sm:p-7 flex flex-col gap-5">
        <span
          className="w-10 h-10 yz-droplet inline-flex items-center justify-center"
          style={{ ['--droplet-tint' as string]: '#818cf8' }}
        >
          <KeyRound className="w-4 h-4 text-[var(--thinai-hue)]" />
        </span>

        {!sent ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="font-wordmark text-2xl tracking-tight text-[var(--text-primary)]">
                Reset your password
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Enter the email associated with your Yazhi Console account and we&apos;ll send a reset link.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="flex flex-col gap-3.5"
            >
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--text-primary)]">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.in"
                  className="font-mono-code w-full px-3.5 py-2 rounded-xl liquid-cell text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full min-h-10 px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-lg shadow-indigo-500/20"
                style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
              >
                Send reset link
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5" role="status">
            <div className="p-3.5 rounded-2xl liquid-cell border border-[var(--thinai-rim)] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--thinai-hue)] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-extrabold text-[var(--text-primary)]">Reset link sent</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  We sent password recovery instructions to{' '}
                  <span className="font-mono-code text-[var(--text-primary)]">{email}</span>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="w-full min-h-10 px-4 py-2 rounded-full liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-primary)] cursor-pointer transition-all active:scale-[0.98]"
            >
              Send to another email
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--hairline)] flex justify-center">
          <Link href="/console/login" className="inline-flex items-center gap-1.5 text-xs font-bold tone-gold-text hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to login</span>
          </Link>
        </div>
      </section>
    </AuthShell>
  );
}
