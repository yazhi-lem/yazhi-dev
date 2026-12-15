"use client";

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Columns2, Copy, History, Play, RotateCcw } from 'lucide-react';
import { AppShell } from '../AppShell';
import { HighlightedCode } from '../HighlightedCode';

const SERVICES = [
  { id: 'avai', name: 'Avai', tamil: 'அ', path: '/v1/avai/reason' },
  { id: 'guru', name: 'Guru', tamil: 'கு', path: '/v1/guru/discover' },
  { id: 'nyaya', name: 'Nyaya', tamil: 'நி', path: '/v1/nyaya/assist' },
  { id: 'yazh', name: 'Yazh', tamil: 'யா', path: '/v1/yazh/translate' },
] as const;

const SERVICE_MODELS: Record<string, string[]> = {
  avai: ['avai-70b-instruct', 'avai-8b-fast', 'avai-coder-32b'],
  guru: ['guru-edu-32b', 'guru-rag-embed-v2', 'guru-8b-tutor'],
  nyaya: ['nyaya-lex-70b', 'nyaya-dpdp-audit', 'nyaya-cite-14b'],
  yazh: ['yazh-indic-v3', 'yazh-tamil-pro', 'yazh-speech-asr'],
};

const PRESETS = [
  {
    label: 'Fintech Compliance',
    service: 'avai',
    prompt:
      'Explain how sovereign local AI infrastructure reduces latency and improves data compliance for Indian fintech teams, in 3 concise bullet points.',
  },
  {
    label: 'Tamil Reasoning',
    service: 'yazh',
    prompt:
      'திருக்குறளின் அறத்துப்பால் கருத்துக்களை நவீன மென்பொருள் பொறியியலுடன் இணைத்து 3 குறிப்புகளில் விளக்குக.',
  },
  {
    label: 'JSON Extract',
    service: 'nyaya',
    prompt:
      'Extract DPDP Act 2023 Section 6 consent requirements into a structured JSON object with keys: obligation, scope, penalty_inr.',
  },
];

type ResponseTab = 'Formatted' | 'JSON' | 'Trace';
type CodeLang = 'cURL' | 'gRPC' | 'Python' | 'TypeScript';

interface HistoryRow {
  model: string;
  prompt: string;
  latency: string;
  status: string;
}

export function PlaygroundPage() {
  const searchParams = useSearchParams();
  const initialService = searchParams.get('service') || 'avai';
  const validService = SERVICE_MODELS[initialService] ? initialService : 'avai';

  const [service, setService] = useState<string>(validService);
  const [model, setModel] = useState<string>(SERVICE_MODELS[validService][0]);
  const [apiKeyName, setApiKeyName] = useState<string>('prod-gateway-01');
  const [systemPrompt, setSystemPrompt] = useState(
    'You are a sovereign Indian enterprise AI assistant...'
  );
  const [prompt, setPrompt] = useState<string>(PRESETS[0].prompt);

  const [temperature, setTemperature] = useState<number>(0.7);
  const [maxTokens, setMaxTokens] = useState<number>(2048);
  const [topP, setTopP] = useState<number>(0.95);
  const [stream, setStream] = useState<boolean>(true);
  const [jsonMode, setJsonMode] = useState<boolean>(false);
  const [groundCitations, setGroundCitations] = useState<boolean>(true);
  const [transport, setTransport] = useState<'grpc' | 'http'>('grpc');

  const [responseTab, setResponseTab] = useState<ResponseTab>('Formatted');
  const [codeLang, setCodeLang] = useState<CodeLang>('cURL');
  const [running, setRunning] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<'response' | 'code' | null>(null);

  const [telemetry, setTelemetry] = useState({
    ttft: '48ms',
    total: '340ms',
    tokens: '48 in / 112 out',
    speed: '94 tok/s',
    cost: '₹0.04',
  });

  const [responseItems, setResponseItems] = useState<{ title: string; body: string }[]>([
    {
      title: 'Sub-20ms regional routing:',
      body: 'Hosting inference in Bengaluru and Mumbai nodes eliminates cross-oceanic round trips.',
    },
    {
      title: 'RBI & DPDP alignment:',
      body: 'Prompts and PII stay within Indian sovereign data centres with zero third-party egress.',
    },
    {
      title: 'Predictable INR billing:',
      body: 'Transparent per-token metering in ₹ avoids FX volatility.',
    },
  ]);

  const [history, setHistory] = useState<HistoryRow[]>([
    {
      model: 'avai-70b-instruct',
      prompt: PRESETS[0].prompt.slice(0, 62) + '...',
      latency: '340 ms',
      status: '200 OK',
    },
  ]);

  useEffect(() => {
    const models = SERVICE_MODELS[service] || SERVICE_MODELS.avai;
    if (!models.includes(model)) {
      let active = true;
      queueMicrotask(() => {
        if (active) setModel(models[0]);
      });
      return () => { active = false; };
    }
  }, [service, model]);

  const activeServiceObj = SERVICES.find((s) => s.id === service) ?? SERVICES[0];

  const handleRun = async () => {
    if (!prompt.trim()) return;
    setRunning(true);
    const started = performance.now();
    try {
      const res = await fetch('/api/console/playground/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service,
          model,
          prompt,
          temperature,
          maxTokens,
          citations: groundCitations,
          stream,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.mode === 'live' && data?.upstream) {
        const elapsed = Math.max(1, Math.round(performance.now() - started));
        const totalMs = data.upstream.latencyMs || elapsed;
        const outTok = data.upstream.tokens || Math.min(maxTokens, 95);
        setTelemetry({
          ttft: `${Math.max(12, Math.round(totalMs * 0.2))}ms`,
          total: `${totalMs}ms`,
          tokens: `${Math.max(1, Math.round(prompt.length / 4))} in / ${outTok} out`,
          speed: `${Math.round((outTok / Math.max(1, totalMs)) * 1000)} tok/s`,
          cost: `₹${Number(data.upstream.cost ?? 0).toFixed(2)}`,
        });
        setResponseItems([
          {
            title: `${data.upstream.model || model} (${service.toUpperCase()} · Live BFF):`,
            body: String(data.upstream.html || '').replace(/<[^>]+>/g, ' ').trim() || 'Completed via yazhi-api portal.',
          },
          {
            title: 'Request telemetry:',
            body: `Request ID: ${data.upstream.requestId || 'live'} · Completed in ${totalMs}ms.`,
          },
        ]);
        setHistory((prev) => [
          {
            model: data.upstream.model || model,
            prompt: prompt.slice(0, 62) + (prompt.length > 62 ? '...' : ''),
            latency: `${totalMs} ms`,
            status: '200 OK',
          },
          ...prev,
        ]);
        setRunning(false);
        return;
      }
    } catch {
      // fall back to local-preview simulation
    }

    const totalMs = 210 + Math.floor(Math.random() * 190);
    const ttftMs = 32 + Math.floor(Math.random() * 28);
    const inTok = Math.max(12, Math.round(prompt.length / 4));
    const outTok = Math.min(maxTokens, 95 + Math.floor(Math.random() * 60));
    const tokSec = Math.round((outTok / totalMs) * 1000);
    const costVal = ((inTok + outTok) * 0.00025).toFixed(2);

    setTelemetry({
      ttft: `${ttftMs}ms`,
      total: `${totalMs}ms`,
      tokens: `${inTok} in / ${outTok} out`,
      speed: `${tokSec} tok/s`,
      cost: `₹${costVal}`,
    });

    setResponseItems([
      {
        title: `${model} (${service.toUpperCase()}):`,
        body: jsonMode
          ? `Executed in strict JSON mode at temp ${temperature}, top_p ${topP}.`
          : `Executed via ${transport === 'grpc' ? 'localhost:50051 gRPC' : 'HTTPS /v1'} gateway at temperature ${temperature}${stream ? ' (streamed)' : ''}.`,
      },
      {
        title: 'Sovereign node telemetry:',
        body: `Zero external egress · ${groundCitations ? 'Citations grounded · ' : ''}Completed in ${totalMs}ms.`,
      },
    ]);

    setHistory((prev) => [
      {
        model,
        prompt: prompt.slice(0, 62) + (prompt.length > 62 ? '...' : ''),
        latency: `${totalMs} ms`,
        status: '200 OK',
      },
      ...prev,
    ]);
    setRunning(false);
  };

  const handleReset = () => {
    setService('avai');
    setModel(SERVICE_MODELS.avai[0]);
    setTemperature(0.7);
    setMaxTokens(2048);
    setTopP(0.95);
    setPrompt(PRESETS[0].prompt);
  };

  const snippets: Record<CodeLang, string> = {
    cURL: `curl -X POST https://gw.local.yazhi.ai${activeServiceObj.path} \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer $YAZHI_API_KEY" \\\n  -d '{"model": "${model}", "temperature": ${temperature}, "max_tokens": ${maxTokens}, "prompt": "..."}'`,
    gRPC: `grpcurl -plaintext \\\n  -H "Authorization: Bearer $YAZHI_API_KEY" \\\n  -d '{"model": "${model}", "temperature": ${temperature}, "max_tokens": ${maxTokens}}' \\\n  localhost:50051 yazhi.${service}.v1.Gateway/Infer`,
    Python: `from yazhi import YazhiClient\n\nclient = YazhiClient(transport="${transport}")\nres = client.${service}.infer(model="${model}", temperature=${temperature}, max_tokens=${maxTokens}, prompt="...")`,
    TypeScript: `import { YazhiClient } from '@yazhi/sdk';\n\nconst client = new YazhiClient({ transport: '${transport}' });\nconst res = await client.${service}.infer({ model: '${model}', temperature: ${temperature}, maxTokens: ${maxTokens}, prompt: '...' });`,
  };

  const copyText = (val: string, field: 'response' | 'code') => {
    navigator.clipboard?.writeText(val);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const jsonPayload = JSON.stringify(
    {
      status: '200 OK',
      service,
      model,
      transport,
      telemetry,
      output: responseItems,
    },
    null,
    2
  );

  return (
    <AppShell breadcrumb="Playground">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-wordmark text-xl sm:text-2xl tracking-tight">Developer Playground</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Test prompts, tune parameters, and inspect sovereign gateway latency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCompareMode((c) => !c)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              compareMode ? 'liquid-nav-active' : 'liquid-cell liquid-cell-hover text-[var(--text-secondary)]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((h) => !h)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              showHistory ? 'liquid-nav-active' : 'liquid-cell liquid-cell-hover text-[var(--text-secondary)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-cell liquid-cell-hover text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Top Controls Bar: Service / Model / Presets */}
      <section className="flex flex-wrap items-end gap-4 px-1">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">SERVICE</span>
          <div className="inline-flex items-center p-1 rounded-full liquid-cell gap-0.5">
            {SERVICES.map((s) => {
              const active = service === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setService(s.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    active ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <span lang="ta" className="font-tamil text-[11px]" style={{ letterSpacing: 0 }}>
                    {s.tamil}
                  </span>
                  <span>{s.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">MODEL</span>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="liquid-select px-3.5 py-1.5 rounded-full text-xs font-bold"
          >
            {(SERVICE_MODELS[service] || SERVICE_MODELS.avai).map((m) => (
              <option key={m} value={m}>
                {m} · 128k
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">PRESETS</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setService(p.service);
                  setPrompt(p.prompt);
                }}
                className="px-3 py-1.5 rounded-full liquid-cell liquid-cell-hover text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main 2-Column Layout: (Unified Dark Prompt + Light Response Split Card + Dark Code Card) | Parameters Sidebar */}
      <section className="grid grid-cols-1 xl:grid-cols-[1fr_276px] gap-4 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          {/* Unified Split Card: Dark Obsidian Prompt Editor (Left) + Frosted Model Response (Right) */}
          <div className="liquid-panel !rounded-[20px] overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch">
            {/* Left Half: Full Dark Obsidian Prompt Editor */}
            <article className="bg-[#12141f] text-slate-100 p-4 sm:p-5 flex flex-col justify-between gap-3.5 border-b lg:border-b-0 lg:border-r border-white/10">
              <div className="flex flex-col gap-3 flex-1">
                <header className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold tracking-tight text-white">Prompt editor</h2>
                </header>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                  <span className="font-mono-label !text-[9.5px] text-slate-400 shrink-0">
                    SYSTEM PROMPT
                  </span>
                  <input
                    type="text"
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    className="w-full bg-transparent border-0 p-0 text-xs text-slate-300 focus:ring-0 focus:outline-none"
                  />
                </div>

                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleRun();
                    }
                  }}
                  rows={8}
                  placeholder="Write your prompt here..."
                  className="w-full flex-1 min-h-[210px] rounded-2xl p-3.5 bg-[#0c0e17] border border-white/10 text-[13px] leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none focus:border-[#818cf8]/60"
                />
              </div>

              <footer className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPrompt('')}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-slate-200 cursor-pointer transition-colors"
                >
                  Clear
                </button>
                <div className="flex items-center gap-2">
                  <kbd className="font-mono-code text-[11px] px-2 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-slate-400">
                    ⌘↵
                  </kbd>
                  <button
                    type="button"
                    onClick={handleRun}
                    disabled={running}
                    className="min-h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-transform active:scale-95"
                    style={{ backgroundColor: '#5b52f0', color: '#ffffff' }}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{running ? 'Running...' : 'Run'}</span>
                  </button>
                </div>
              </footer>
            </article>

            {/* Right Half: Frosted Model Response */}
            <article className="p-4 sm:p-5 flex flex-col justify-between gap-3.5">
              <div className="flex flex-col gap-3 flex-1">
                <header className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold tracking-tight">Model response</h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full liquid-cell font-mono-label !text-[9.5px] tone-ok-text">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4f9d6b]" />
                      200 OK
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        responseTab === 'JSON'
                          ? jsonPayload
                          : responseItems.map((r) => `${r.title} ${r.body}`).join('\n'),
                        'response'
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedField === 'response' ? (
                      <Check className="w-3.5 h-3.5 tone-ok-text" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'response' ? 'Copied' : 'Copy'}</span>
                  </button>
                </header>

                <div className="inline-flex items-center p-0.5 rounded-xl liquid-cell self-start">
                  {(['Formatted', 'JSON', 'Trace'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setResponseTab(t)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        responseTab === t ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="flex-1 min-h-[200px] rounded-2xl liquid-cell p-4 text-xs leading-relaxed">
                  {responseTab === 'Formatted' && (
                    <ul className="flex flex-col gap-3 list-disc pl-4">
                      {responseItems.map((item, idx) => (
                        <li key={idx}>
                          <span className="font-extrabold text-[var(--text-primary)]">{item.title}</span>{' '}
                          <span className="text-[var(--text-secondary)]">{item.body}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {responseTab === 'JSON' && (
                    <pre className="font-mono-code text-[11px] text-[var(--text-secondary)] overflow-x-auto">
                      {jsonPayload}
                    </pre>
                  )}

                  {responseTab === 'Trace' && (
                    <div className="flex flex-col gap-2.5 font-mono-code text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">gateway.route</span>
                        <span className="tone-ok-text">localhost:50051 ({transport.toUpperCase()})</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">model.dispatch</span>
                        <span>{model}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">ttft.latency</span>
                        <span>{telemetry.ttft}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">egress.policy</span>
                        <span className="tone-ok-text">DPDP_ZERO_EGRESS</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <footer className="pt-1 font-mono-code text-[11px] text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>TTFT {telemetry.ttft}</span>
                <span>·</span>
                <span>{telemetry.total}</span>
                <span>·</span>
                <span>{telemetry.tokens}</span>
                <span>·</span>
                <span>{telemetry.speed}</span>
                <span>·</span>
                <span className="tone-gold-text font-semibold">{telemetry.cost}</span>
              </footer>
            </article>
          </div>

          {/* Bottom Dark Obsidian Code Snippet Panel */}
          <section className="rounded-[20px] overflow-hidden bg-[#12141f] border border-white/10 shadow-lg text-slate-100">
            <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1" role="tablist">
                {(['cURL', 'gRPC', 'Python', 'TypeScript'] as const).map((lang) => {
                  const active = codeLang === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCodeLang(lang)}
                      className={`relative px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
                        active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lang}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-1.5 right-1.5 -bottom-[11px] h-[2px] rounded-full bg-[#818cf8]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => copyText(snippets[codeLang], 'code')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                {copiedField === 'code' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedField === 'code' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 font-mono-code text-xs text-slate-200 overflow-x-auto leading-relaxed">
              <HighlightedCode code={snippets[codeLang]} />
            </pre>
          </section>
        </div>

        {/* Right: Parameters Sidebar */}
        <aside className="liquid-panel !rounded-[20px] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <h2 className="text-sm font-extrabold tracking-tight">Parameters</h2>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">API KEY</span>
              <select
                value={apiKeyName}
                onChange={(e) => setApiKeyName(e.target.value)}
                className="liquid-select px-3 py-2 rounded-xl text-xs font-semibold"
              >
                <option value="prod-gateway-01">prod-gateway-01</option>
                <option value="dev-local-02">dev-local-02</option>
                <option value="ci-eval-key">ci-eval-key</option>
              </select>
            </label>

            <div className="flex flex-col gap-3 pt-1">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">
                GENERATION PARAMETERS
              </span>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold">Temperature</span>
                  <span className="font-mono-code tabular-nums">{temperature}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="accent-[#d3b36a] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold">Max tokens</span>
                  <span className="font-mono-code tabular-nums">{maxTokens}</span>
                </div>
                <input
                  type="range"
                  min={256}
                  max={4096}
                  step={128}
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(Number(e.target.value))}
                  className="accent-[#d3b36a] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold">Top-P</span>
                  <span className="font-mono-code tabular-nums">{topP}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={topP}
                  onChange={(e) => setTopP(Number(e.target.value))}
                  className="accent-[#d3b36a] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2.5 pt-2 border-t border-[var(--hairline)]">
              <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">
                REQUEST SETTINGS
              </span>
              {[
                { label: 'Stream response', val: stream, set: setStream },
                { label: 'JSON output mode', val: jsonMode, set: setJsonMode },
                { label: 'Ground with citations', val: groundCitations, set: setGroundCitations },
              ].map((opt) => (
                <div key={opt.label} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">{opt.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={opt.val}
                    onClick={() => opt.set(!opt.val)}
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      opt.val ? 'bg-[#5b52f0]' : 'bg-slate-400/35'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        opt.val ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--hairline)]">
            <span className="font-mono-label !text-[10px] text-[var(--text-muted)]">TRANSPORT</span>
            <div className="grid grid-cols-2 p-0.5 rounded-xl liquid-cell">
              <button
                type="button"
                onClick={() => setTransport('grpc')}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  transport === 'grpc' ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                gRPC :50051
              </button>
              <button
                type="button"
                onClick={() => setTransport('http')}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  transport === 'http' ? 'liquid-nav-active text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                HTTP
              </button>
            </div>
          </div>
        </aside>
      </section>

      {/* Optional History Drawer */}
      {showHistory && (
        <section className="liquid-panel p-4 flex flex-col gap-2">
          <h3 className="font-mono-label !text-[10px] text-[var(--text-muted)]">RECENT RUNS</h3>
          <div className="divide-y divide-[var(--hairline)]">
            {history.map((h, i) => (
              <div key={i} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-mono-code font-bold">{h.model}</span>
                <span className="text-[var(--text-secondary)] truncate flex-1">{h.prompt}</span>
                <span className="font-mono-code tone-ok-text shrink-0">{h.latency}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
