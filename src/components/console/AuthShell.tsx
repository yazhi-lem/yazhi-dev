"use client";

import React from "react";
import Link from "next/link";
import { Languages, Moon, Sun } from "lucide-react";
import { useConsole } from "./ConsoleContext";
import { PixelYazhiWordmark } from "./PixelYazhiWordmark";

interface AuthShellProps {
  rightSlot?: React.ReactNode;
  footerLeft?: string;
  footerRight?: string;
  children: React.ReactNode;
}

export function AuthShell({
  rightSlot,
  children,
}: AuthShellProps) {
  const { theme, toggleTheme, uiLang, setUiLang } = useConsole();

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col justify-between relative antialiased">
      {/* Unified Top Nav Bar (exact same h-[52px] px-6 as /console/login so header never shifts) */}
      <header className="fixed top-0 inset-x-0 z-40 h-[52px] px-6 flex items-center justify-between gap-3 shrink-0">
        <Link href="/console/login" className="inline-flex items-center gap-2 shrink-0">
          <img src="/console/yazhi-mark.svg" alt="Yazhi mark" className="w-7 h-7 object-contain shrink-0" />
          <PixelYazhiWordmark widthPx={60} heightPx={30} />
          <span className="font-mono-label !text-[9.5px] px-1.5 py-0.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--glass-pill)] text-[var(--text-secondary)]">
            CONSOLE
          </span>
        </Link>

        <div className="flex items-center gap-2.5 shrink-0">
          {rightSlot}

          {/* Direct 1-Click Language Switch (EN <-> தமிழ்) */}
          <button
            type="button"
            onClick={() => setUiLang(uiLang === "en" ? "ta" : "en")}
            aria-label="Switch interface language"
            title={uiLang === "ta" ? "Switch to English" : "தமிழுக்கு மாற்று"}
            className="w-8 h-8 rounded-full liquid-cell liquid-cell-hover inline-flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            <Languages className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
            className="w-8 h-8 rounded-full liquid-cell liquid-cell-hover inline-flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Centered Content cleanly above the persistent blurred horizon */}
      <main className="auth-glass-stage relative z-20 flex-1 flex items-center justify-center px-5 py-4 min-h-0 pointer-events-none">
        <div className="pointer-events-auto w-full flex justify-center">
          {children}
        </div>
      </main>
    </div>
  );
}
