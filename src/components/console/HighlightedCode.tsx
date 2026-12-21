"use client";

import React from 'react';

interface HighlightedCodeProps {
  code: string;
}

const TOKEN_RE =
  /(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\$[A-Z0-9_]+|https?:\/\/[^\s\\]+|localhost:\d+|\b(?:import|from|const|let|await|async|return|def|curl|grpcurl|POST|GET|true|false|null)\b|\s-[A-Za-z-]+|\b\d+(?:\.\d+)?\b)/g;

/**
 * Lightweight syntax highlighter for cURL, gRPC, TypeScript, and Python code blocks.
 */
export function HighlightedCode({ code }: HighlightedCodeProps) {
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const tokenRe = new RegExp(TOKEN_RE.source, TOKEN_RE.flags);
  while ((match = tokenRe.exec(code)) !== null) {
    if (match.index > lastIdx) {
      parts.push(code.slice(lastIdx, match.index));
    }

    const tok = match[0];
    let cls = 'text-slate-200';

    if (tok.startsWith('//') || tok.startsWith('#')) {
      cls = 'text-slate-500 italic';
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      cls = 'text-emerald-300';
    } else if (tok.startsWith('$')) {
      cls = 'text-amber-300';
    } else if (tok.startsWith('http') || tok.startsWith('localhost:')) {
      cls = 'text-sky-300 underline decoration-sky-500/30';
    } else if (/^\s-/.test(tok)) {
      cls = 'text-cyan-300 font-semibold';
    } else if (/^\d/.test(tok)) {
      cls = 'text-amber-200';
    } else {
      cls = 'text-violet-300 font-semibold';
    }

    parts.push(
      <span key={`${match.index}-${tok}`} className={cls}>
        {tok}
      </span>
    );

    lastIdx = TOKEN_RE.lastIndex;
  }

  if (lastIdx < code.length) {
    parts.push(code.slice(lastIdx));
  }

  return <>{parts}</>;
}
