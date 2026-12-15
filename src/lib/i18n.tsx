/**
 * English-only text helper (decision D004).
 * The progress components were copied from skattochsont, which is bilingual.
 * They call t({ en, sv }), so this helper keeps that call shape and returns the English text.
 */
export type Lang = "en";
export type LText = { en: string; sv?: string } | string;

const t = (x: LText): string => (typeof x === "string" ? x : x.en);

export function useLang() {
  return { lang: "en" as Lang, t };
}
