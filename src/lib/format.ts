import type { Listing, Verdict } from "@/lib/types";

const eurFmt = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat("en-GB");

export const eur = (n: number | null | undefined) => (n === null || n === undefined ? "–" : eurFmt.format(n));
export const num = (n: number | null | undefined) => (n === null || n === undefined ? "–" : numFmt.format(n));
export const m2 = (n: number | null | undefined) => (n === null || n === undefined ? "–" : `${numFmt.format(n)} m²`);

/** Land is easier to picture in hectares once it passes 1 ha (10,000 m²). */
export const land = (n: number | null | undefined) =>
  n === null || n === undefined ? "–" : n >= 10000 ? `${(n / 10000).toLocaleString("en-GB", { maximumFractionDigits: 2 })} ha` : m2(n);

/** Price per built m²: the site's own figure when the page states it, otherwise price divided by built area. */
export const pricePerM2 = (l: Pick<Listing, "facts">) =>
  l.facts.pricePerM2 ?? (l.facts.price && l.facts.builtArea ? Math.round(l.facts.price / l.facts.builtArea) : null);

/** Price per m² of land, which says more than built area for a finca. */
export const pricePerLandM2 = (l: Pick<Listing, "facts">) =>
  l.facts.price && l.facts.plotArea ? Math.round((l.facts.price / l.facts.plotArea) * 10) / 10 : null;

/** Same as eur, with cents for small numbers such as land prices (€32.3/m²). */
export const eurSmall = (n: number | null | undefined) =>
  n === null || n === undefined ? "–" : n < 100 ? `€${n.toLocaleString("en-GB", { maximumFractionDigits: 1 })}` : eur(n);

export const photoSrc = (p: { file: string | null; sourceUrl: string }) => (p.file ? `/api/photos/${p.file}` : p.sourceUrl);

export const VERDICTS: Array<{ id: Verdict; label: string; color: string }> = [
  { id: "new", label: "New", color: "#60a5fa" },
  { id: "interested", label: "Interested", color: "#f59e0b" },
  { id: "visit", label: "Want to visit", color: "#a78bfa" },
  { id: "favourite", label: "Favourite", color: "#22c55e" },
  { id: "rejected", label: "Rejected", color: "#6b7280" },
];
export const verdictOf = (v: Verdict) => VERDICTS.find((x) => x.id === v) ?? VERDICTS[0];

export const PRECISION_LABEL: Record<string, string> = {
  exact: "Exact position",
  approximate: "Approximate area (site hides exact address)",
  town: "Town centre only",
  none: "No position",
};

export const daysAgo = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};
