"use client";

import * as React from "react";
import { fill, type Key, type Lang } from "@/lib/i18n/builder";
import { money, type Currency } from "@/lib/money";

/* Where builder links start ("" on build.<domain>, "/build" on the main domain, plus "/de" etc. for other
   languages), the visitor's language and currency, and the builder's words in that language.
   Every builder link goes through useBase(). */
type Ctx = { base: string; root: string; lang: Lang; cur: Currency; words: Record<Key, string> | null; tags: Record<string, string> };
const BaseContext = React.createContext<Ctx>({ base: "/build", root: "/build", lang: "en", cur: "INR", words: null, tags: {} });

export const useBase = () => React.useContext(BaseContext).base;
/** The builder root without the language, for thumbnails and other files. */
export const useRoot = () => React.useContext(BaseContext).root;
export function useLocale() {
  const { lang, cur, root } = React.useContext(BaseContext);
  return { lang, cur, root };
}

export type ClientT = ((k: Key, vars?: Record<string, string | number>) => string) & { tag: (x: string) => string };
export function useT(): ClientT {
  const { words, tags } = React.useContext(BaseContext);
  return React.useMemo(() => {
    const t = ((k: Key, vars?: Record<string, string | number>) => fill(words?.[k] ?? k, vars)) as ClientT;
    t.tag = (x) => tags[x] || x;
    return t;
  }, [words, tags]);
}

/** Formats an amount in the page's language: money(n) for the visitor's currency, money(n, "USD") for another. */
export function useMoney() {
  const { lang, cur } = React.useContext(BaseContext);
  return React.useCallback((n: number | null | undefined, c: Currency = cur) => money(n, c, lang), [lang, cur]);
}

export function BaseProvider({ children, ...v }: Partial<Ctx> & { base: string; children: React.ReactNode }) {
  const value = React.useMemo<Ctx>(
    () => ({ base: v.base, root: v.root ?? v.base, lang: v.lang ?? "en", cur: v.cur ?? "INR", words: v.words ?? null, tags: v.tags ?? {} }),
    [v.base, v.root, v.lang, v.cur, v.words, v.tags],
  );
  // The root layout is shared with the main site and stays static, so it always says lang="en".
  // Builder pages set the page language here once loaded (the content div carries it from the server).
  React.useEffect(() => {
    if (!v.lang) return;
    const el = document.documentElement;
    const before = el.lang;
    el.lang = v.lang;
    return () => {
      el.lang = before;
    };
  }, [v.lang]);
  return <BaseContext.Provider value={value}>{children}</BaseContext.Provider>;
}
