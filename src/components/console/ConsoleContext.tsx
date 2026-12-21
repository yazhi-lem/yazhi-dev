"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "dark" | "light";
export type WorkspaceType = "personal" | "company";
export type UiLang = "en" | "ta";

interface ConsoleContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
  workspace: WorkspaceType;
  setWorkspace: (w: WorkspaceType) => void;
  uiLang: UiLang;
  setUiLang: (l: UiLang) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapse: () => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const ConsoleContext = createContext<ConsoleContextValue | undefined>(undefined);

export function ConsoleProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [workspace, setWorkspaceState] = useState<WorkspaceType>("personal");
  const [uiLang, setUiLangState] = useState<UiLang>("en");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Hydrate persisted preferences after mount so SSR and initial client render match.
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedTheme = localStorage.getItem("yazhi-theme");
        if (savedTheme === "light" || savedTheme === "dark") setThemeState(savedTheme);
        const savedWs = localStorage.getItem("yazhi-workspace");
        if (savedWs === "company" || savedWs === "personal") setWorkspaceState(savedWs);
        const savedLang = localStorage.getItem("yazhi-lang");
        if (savedLang === "ta" || savedLang === "en") setUiLangState(savedLang);
        if (localStorage.getItem("yazhi-sidebar-collapsed") === "true") {
          setSidebarCollapsed(true);
        }
      } catch {
        // private mode / storage disabled
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setTheme = (t: ThemeMode) => {
    setThemeState(t);
    try {
      localStorage.setItem("yazhi-theme", t);
    } catch {
      /* ignore */
    }
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("yazhi-theme", next);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const setWorkspace = (w: WorkspaceType) => {
    setWorkspaceState(w);
    try {
      localStorage.setItem("yazhi-workspace", w);
    } catch {
      /* ignore */
    }
  };

  const setUiLang = (l: UiLang) => {
    setUiLangState(l);
    try {
      localStorage.setItem("yazhi-lang", l);
    } catch {
      /* ignore */
    }
  };

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("yazhi-sidebar-collapsed", String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleSidebarCollapse();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ConsoleContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        workspace,
        setWorkspace,
        uiLang,
        setUiLang,
        sidebarCollapsed,
        toggleSidebarCollapse,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        searchOpen,
        setSearchOpen,
      }}
    >
      <div
        className="console-root"
        data-theme={theme}
        data-thinai="kurinji"
        data-lang={uiLang}
      >
        {children}
      </div>
    </ConsoleContext.Provider>
  );
}

export function useConsole() {
  const ctx = useContext(ConsoleContext);
  if (!ctx) throw new Error("useConsole must be used inside ConsoleProvider");
  return ctx;
}
