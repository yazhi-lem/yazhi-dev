"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ShieldAlert, Terminal, X } from 'lucide-react';

interface ThinaiCheerBurstProps {
  keyName: string;
  keyValue: string;
  onDone: () => void;
}

const THINAI_DOTS = [
  { label: 'Kurinji', color: '#818cf8' },
  { label: 'Mullai', color: '#5ec282' },
  { label: 'Marutham', color: '#2dd4bf' },
  { label: 'Neithal', color: '#5ba4d6' },
  { label: 'Paalai', color: '#d3b36a' },
];

export function ThinaiCheerBurst({ keyName, keyValue, onDone }: ThinaiCheerBurstProps) {
  const [copied, setCopied] = useState(false);

  // Continuous, natural floating water-droplet bubbles drifting smoothly around the modal tile
  const bubbles = useMemo(() => {
    const tints = ['#818cf8', '#5ec282', '#2dd4bf', '#5ba4d6', '#d3b36a', '#9b8cf2'];
    const anchors = [
      { left: '16%', top: '18%', size: 22 },
      { left: '82%', top: '16%', size: 28 },
      { left: '12%', top: '52%', size: 16 },
      { left: '88%', top: '48%', size: 20 },
      { left: '20%', top: '84%', size: 26 },
      { left: '80%', top: '82%', size: 18 },
      { left: '34%', top: '12%', size: 14 },
      { left: '66%', top: '10%', size: 18 },
      { left: '32%', top: '88%', size: 15 },
      { left: '64%', top: '90%', size: 24 },
      { left: '6%', top: '34%', size: 12 },
      { left: '93%', top: '32%', size: 14 },
      { left: '8%', top: '70%', size: 19 },
      { left: '91%', top: '68%', size: 13 },
      { left: '48%', top: '7%', size: 11 },
      { left: '50%', top: '92%', size: 16 },
    ];
    return anchors.map((a, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      return {
        id: i,
        left: a.left,
        top: a.top,
        size: a.size,
        tint: tints[i % tints.length],
        bx1: `${dir * (14 + (i % 4) * 5)}px`,
        by1: `${-(14 + (i % 3) * 6)}px`,
        bx2: `${-dir * (10 + (i % 3) * 5)}px`,
        by2: `${-(26 + (i % 4) * 6)}px`,
        bx3: `${-dir * (16 + (i % 3) * 4)}px`,
        by3: `${-(10 + (i % 3) * 5)}px`,
        delay: `${-(i * 0.9)}s`,
        dur: `${7.5 + (i % 4) * 1.4}s`,
        op: a.size >= 22 ? '0.52' : '0.72',
      };
    });
  }, []);

  const copyNewKey = () => {
    navigator.clipboard?.writeText(keyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="thinai-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
      onClick={onDone}
    >
      {/* Full Organic Bubble Field around and over the Modal */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {bubbles.map((b) => (
          <span
            key={b.id}
            className="mini-bubble yz-droplet absolute"
            style={{
              width: `${b.size}px`,
              height: `${b.size}px`,
              left: b.left,
              top: b.top,
              ['--droplet-tint' as string]: b.tint,
              ['--bx1' as string]: b.bx1,
              ['--by1' as string]: b.by1,
              ['--bx2' as string]: b.bx2,
              ['--by2' as string]: b.by2,
              ['--bx3' as string]: b.bx3,
              ['--by3' as string]: b.by3,
              ['--bdelay' as string]: b.delay,
              ['--bdur' as string]: b.dur,
              ['--bop' as string]: b.op,
            }}
          />
        ))}
      </div>

      {/* Centered Liquid-Glass Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-key-created-title"
        onClick={(e) => e.stopPropagation()}
        className="thinai-modal-glide relative z-40 w-full max-w-md liquid-popover rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
      >
        {/* Modal Header */}
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span
              className="thinai-droplet-seal w-10 h-10 yz-droplet inline-flex items-center justify-center shrink-0"
              style={{ ['--droplet-tint' as string]: '#818cf8' }}
            >
              <img src="/console/yazhi-mark.svg" alt="" className="w-5 h-5 object-contain" />
            </span>
            <div>
              <h2 id="api-key-created-title" className="text-base font-extrabold tracking-tight">
                API key created
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Your new sovereign credential is ready.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDone}
            aria-label="Close modal"
            className="p-1.5 rounded-full liquid-cell liquid-cell-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Key Name & Status */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl liquid-cell">
          <div className="min-w-0">
            <span className="font-mono-label !text-[10px] text-[var(--text-muted)] block">KEY NAME</span>
            <p className="text-xs font-extrabold truncate mt-0.5">{keyName}</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full liquid-cell font-mono-label !text-[10px] tone-ok-text shrink-0">
            ● Active
          </span>
        </div>

        {/* Full Secret Key Display */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-label !text-[10px] text-[var(--text-muted)] px-1">
            YOUR API KEY
          </span>
          <div
            className={`flex items-center justify-between gap-2 p-1.5 pl-3.5 rounded-2xl liquid-cell transition-colors duration-300 border ${
              copied ? 'border-[#5ec282]' : 'border-[var(--thinai-rim)]'
            }`}
          >
            <code className="font-mono-code text-xs text-[var(--text-primary)] truncate select-all">
              {keyValue}
            </code>
            <button
              type="button"
              onClick={copyNewKey}
              className="px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Mini Security Note */}
        <div className="p-3 rounded-2xl liquid-cell flex items-start gap-2.5 border border-[rgba(211,179,106,0.22)]">
          <ShieldAlert className="w-4 h-4 tone-gold-text shrink-0 mt-0.5" />
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)]">Keep this key secret.</strong> It won&apos;t be shown in full again. Store it in an environment variable (<code className="font-mono-code">YAZHI_API_KEY</code>) and never expose it in client code.
          </p>
        </div>

        {/* Footer with 5-Dot Ainthinai Note */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--hairline)]">
          <div className="flex items-center gap-1.5" title="Kurinji · Mullai · Marutham · Neithal · Paalai">
            {THINAI_DOTS.map((d) => (
              <span
                key={d.label}
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: d.color }}
              />
            ))}
            <span className="font-mono-label !text-[9px] text-[var(--text-muted)] ml-1">
              ALL THINAIS BLESSED
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Link href="/console/playground"
              onClick={onDone}
              className="px-3.5 py-1.5 rounded-full liquid-cell liquid-cell-hover inline-flex items-center gap-1.5 text-xs font-bold"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Test in Playground</span>
            </Link>
            <button
              type="button"
              onClick={onDone}
              className="px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              Done
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
