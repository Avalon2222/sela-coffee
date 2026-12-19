"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { copy, type Copy } from "@/content/copy";
import type { Lang } from "@/content/site";

type LangState = { lang: Lang; t: Copy; setLang: (lang: Lang) => void };

const LangContext = createContext<LangState>({ lang: "id", t: copy.id, setLang: () => {} });

const KEY = "sela-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("id");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a saved preference after hydration
    if (saved === "en" || saved === "id") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem(KEY, next);
  }, []);

  return <LangContext.Provider value={{ lang, t: copy[lang] as Copy, setLang }}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  return useContext(LangContext);
}
