"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MailCheck } from 'lucide-react';
import { AuthShell } from '../AuthShell';

export function EmailVerificationPage() {
  const [digits, setDigits] = useState(['4', '8', '2', '9', '1', '6']);
  const [resent, setResent] = useState(false);
  const router = useRouter();

  const updateDigit = (idx: number, val: string) => {
    const next = [...digits];
    next[idx] = val.slice(-1);
    setDigits(next);
  };

  return (
    <AuthShell
      rightSlot={
        <span className="font-mono-label !text-[10px] px-2.5 py-1 rounded-full liquid-cell text-[var(--text-secondary)]">
          VERIFICATION
        </span>
      }
      footerRight="Demo prototype · Any 6-digit code verifies"
    >
      <section className="thinai-modal-glide w-full max-w-md liquid-panel p-6 sm:p-7 flex flex-col gap-5">
        <span
          className="w-10 h-10 yz-droplet inline-flex items-center justify-center"
          style={{ ['--droplet-tint' as string]: '#818cf8' }}
        >
          <MailCheck className="w-4 h-4 text-[var(--thinai-hue)]" />
        </span>

        <div>
          <h1 className="font-wordmark text-2xl tracking-tight text-[var(--text-primary)]">
            Check your email
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Enter the 6-digit verification code sent to{' '}
            <span className="font-mono-code text-[var(--text-primary)]">aarav@yazhi.ai</span>.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push('/console/workspaces');
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-6 gap-2" role="group" aria-label="Six-digit verification code">
            {digits.map((d, idx) => (
              <input
                key={idx}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => updateDigit(idx, e.target.value)}
                aria-label={`Digit ${idx + 1}`}
                className="h-11 text-center font-mono-code text-base font-bold rounded-xl liquid-cell text-[var(--text-primary)] focus:outline-none focus:border-[var(--thinai-hue)]"
              />
            ))}
          </div>

          <button
            type="submit"
            className="w-full min-h-10 px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer shadow-lg shadow-indigo-500/20"
            style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
          >
            Verify
          </button>
        </form>

        <div className="flex items-center justify-between text-xs pt-3 border-t border-[var(--hairline)]">
          <button
            type="button"
            onClick={() => {
              setResent(true);
              setTimeout(() => setResent(false), 2500);
            }}
            className="font-bold tone-gold-text hover:underline cursor-pointer"
          >
            {resent ? 'Code resent!' : 'Resend code'}
          </button>
          <Link href="/console/login" className="font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            Change email
          </Link>
        </div>
      </section>
    </AuthShell>
  );
}
