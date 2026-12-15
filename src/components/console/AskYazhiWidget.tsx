"use client";

import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';

interface AskYazhiWidgetProps {
  subtitle?: string;
  contextLabel?: string;
  greeting: string;
  presets: string[];
  placeholder?: string;
}

export function AskYazhiWidget({
  subtitle = 'Your console sidekick',
  contextLabel = 'Console context',
  greeting,
  presets,
  placeholder = 'Ask about keys, INR usage, models...',
}: AskYazhiWidgetProps) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'assistant' | 'user'; text: string }[]>([
    { role: 'assistant', text: greeting },
  ]);

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply =
      lang === 'ta'
        ? `உங்கள் கேள்வி ("${trimmed}") குறித்து: Yazhi gRPC :50051 நுழைவாயில் தயாராக உள்ளது.`
        : `Here's a quick answer for "${trimmed}": All endpoints on localhost:50051 (gRPC) are active and ready for your workspace.`;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }, { role: 'assistant', text: reply }]);
    setInput('');
  };

  return (
    <div className="pt-2 flex justify-end relative">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="liquid-panel liquid-cell-hover !rounded-full flex items-center gap-3 px-4 py-2 shadow-xl cursor-pointer transition-transform active:scale-95"
        >
          <span
            className="w-8 h-8 yz-droplet flex items-center justify-center shrink-0"
            style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
          >
            <img src="/console/yazhi-mark.svg" alt="Yazhi three-bubble mark" className="w-4 h-4 object-contain" />
          </span>
          <span className="text-sm font-extrabold whitespace-nowrap">Ask Yazhi AI</span>
          <span className="hidden sm:inline text-xs text-[var(--text-secondary)] whitespace-nowrap">{subtitle}</span>
          <Sparkles className="w-3.5 h-3.5 text-[var(--thinai-hue)] shrink-0" />
        </button>
      )}

      {open && (
        <section
          aria-label="Ask Yazhi AI assistant"
          className="w-80 sm:w-96 liquid-popover rounded-2xl overflow-hidden flex flex-col"
        >
          <header className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 yz-droplet flex items-center justify-center shrink-0"
                style={{ ['--droplet-tint' as string]: '#9b8cf2' }}
              >
                <img src="/console/yazhi-mark.svg" alt="" className="w-4 h-4 object-contain" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold truncate">Ask Yazhi AI</h2>
                  <span className="px-2 py-0.5 rounded-full liquid-cell font-mono-label tone-ok-text whitespace-nowrap">
                    ● Live
                  </span>
                </div>
                <p className="font-mono-label text-[var(--text-muted)] truncate">{contextLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex items-center p-0.5 rounded-full liquid-cell" role="group">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 py-0.5 rounded-full text-[11px] cursor-pointer ${
                    lang === 'en' ? 'font-extrabold liquid-nav-active' : 'font-bold text-[var(--text-secondary)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ta')}
                  className={`px-2 py-0.5 rounded-full text-[11px] cursor-pointer font-tamil ${
                    lang === 'ta' ? 'font-extrabold liquid-nav-active' : 'font-bold text-[var(--text-secondary)]'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Ask Yazhi AI"
                className="p-1.5 rounded-full liquid-cell liquid-cell-hover shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="p-4 max-h-72 overflow-y-auto flex flex-col gap-3 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-2xl leading-relaxed ${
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
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => sendPrompt(p)}
                    className="px-3 py-1.5 rounded-full liquid-cell liquid-cell-hover text-xs font-bold cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 border-t border-[var(--hairline)] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-4 py-2 rounded-full liquid-cell text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--action-bg)', color: 'var(--action-fg)' }}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
