"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useConsole } from "./ConsoleContext";
import { AinthinaiPanoramaCanvas } from "./YazhiCanvasLogin";

/**
 * Persistent layout for the pre-console flow (/console/login -> /console/workspaces -> /console/onboarding/*).
 * Keeps the 60fps Ainthinai pixel-art horizon mounted uninterrupted across route changes
 * while smoothly fading in the mild glass blur veil after /console/login.
 */
export function AuthFlowLayout({ children }: { children: React.ReactNode }) {
  const { theme, uiLang } = useConsole();
  const pathname = usePathname();
  const isDark = theme === "dark";
  const isLogin = pathname === "/console/login";

  return (
    <div
      lang={uiLang}
      className={`min-h-screen lg:h-screen lg:overflow-hidden relative flex flex-col justify-between antialiased transition-colors duration-300 ${
        isDark ? "text-[#F3F2EE]" : "text-[#0F172A]"
      }`}
      style={{
        backgroundColor: isDark ? "#080910" : "#F7F7FC",
        backgroundImage: isDark
          ? "radial-gradient(circle at 50% 45%, #161936 0%, #0D0F20 52%, #080910 100%)"
          : "radial-gradient(circle at 50% 45%, #ECEBFC 0%, #F7F7FC 58%, #F7F7FC 100%)",
      }}
    >
      {/* Persistent 60fps Interactive Ainthinai Horizon (never unmounts between auth screens) */}
      <AinthinaiPanoramaCanvas isDark={isDark} />

      {/* Smoothly fading mild glass blur veil (off on /console/login, gentle blur on /console/workspaces & /console/onboarding) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[15] backdrop-blur-[5px] backdrop-saturate-125 transition-opacity duration-500 ease-out ${
          isLogin ? "opacity-0" : "opacity-100"
        }`}
        style={{
          background: isDark
            ? "rgba(8, 9, 16, 0.24)"
            : "rgba(247, 247, 252, 0.24)",
        }}
      />

      {children}
    </div>
  );
}
