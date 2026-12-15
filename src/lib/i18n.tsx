"use client";
/**
 * Languages (decision D023). English everywhere, Farsi under the /fa address prefix (no switch button).
 * src/proxy.ts serves /fa/... from the normal pages and tells the layout the language, which passes it here.
 * Texts are written inline as { en, fa }. A text without fa falls back to English
 * (the local-only screens such as the review form and Decisions stay English on purpose).
 */
import { createContext, useContext } from "react";

export type Lang = "en" | "fa";
export type LText = string | { en: string; fa?: string; sv?: string };

const Ctx = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

/** Adds the /fa prefix to an address inside the app when the page is in Farsi. API and external addresses are left alone. */
export function localHref(lang: Lang, href: string): string {
  if (lang !== "fa" || !href.startsWith("/") || href.startsWith("/api/") || href.startsWith("/fa")) return href;
  return href === "/" ? "/fa" : `/fa${href}`;
}

/** Removes the /fa prefix, so the menu can tell which tab is open. */
export const stripLang = (path: string) => (path === "/fa" ? "/" : path.startsWith("/fa/") ? path.slice(3) : path);

export function useLang() {
  const lang = useContext(Ctx);
  const t = (x: LText): string => (typeof x === "string" ? x : lang === "fa" && x.fa ? x.fa : x.en);
  return { lang, fa: lang === "fa", t, href: (h: string) => localHref(lang, h) };
}
