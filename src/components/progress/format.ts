import type { Lang } from "@/lib/i18n";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const nf = (_lang: Lang) => new Intl.NumberFormat("en-US");

/** 1 234 567 style, or an em-free dash for missing values. */
export function fmtTokens(lang: Lang, n: number | null | undefined, estimate = false): string {
  if (n === null || n === undefined) return "-";
  return `${estimate ? "~" : ""}${nf(lang).format(n)}`;
}
