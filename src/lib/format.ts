import type { Listing, Verdict } from "@/lib/types";
import type { Lang } from "@/lib/i18n";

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

/**
 * Verdict colours (decision D027). "New" is neutral grey because most houses have no decision yet, so your shortlist
 * stands out. The three positive verdicts use the first three slots of the validated chart palette
 * (dataviz skill, checked with validate_palette.js in both themes, safe for colour-blind readers).
 * Every coloured mark also has a text label.
 */
export const VERDICTS: Array<{ id: Verdict; label: { en: string; fa: string }; color: { dark: string; light: string } }> = [
  { id: "new", label: { en: "New", fa: "جدید" }, color: { dark: "#8a8a8a", light: "#8a8a8a" } },
  { id: "interested", label: { en: "Interested", fa: "علاقه‌مند" }, color: { dark: "#338ced", light: "#257de0" } },
  { id: "visit", label: { en: "Want to visit", fa: "برای بازدید" }, color: { dark: "#e76624", light: "#f47230" } },
  { id: "favourite", label: { en: "Favourite", fa: "مورد علاقه" }, color: { dark: "#00a888", light: "#00b894" } },
  { id: "rejected", label: { en: "Rejected", fa: "رد شده" }, color: { dark: "#4b4b4b", light: "#b4b4b4" } },
];
/**
 * A short place name for charts. Idealista sometimes puts the street or neighbourhood before the town
 * ("Avda Pescia - Ctra de Frigiliana, Nerja"), so the part after the last comma is used.
 */
export const shortTown = (l: Pick<Listing, "location" | "title">) => {
  const full = l.location.municipality ?? l.location.district ?? l.title;
  return full.split(",").pop()!.trim() || full;
};

/** Order for sorting: your strongest verdict first. */
export const VERDICT_RANK: Record<Verdict, number> = { favourite: 0, visit: 1, interested: 2, new: 3, rejected: 4 };
export const verdictOf = (v: Verdict) => VERDICTS.find((x) => x.id === v) ?? VERDICTS[0];

export const PRECISION_LABEL: Record<string, { en: string; fa: string }> = {
  exact: { en: "Exact position", fa: "موقعیت دقیق" },
  approximate: { en: "Approximate area (site hides exact address)", fa: "محدودهٔ تقریبی (سایت نشانی دقیق را پنهان کرده است)" },
  town: { en: "Town centre only", fa: "فقط مرکز شهر یا روستا" },
  none: { en: "No position", fa: "بدون موقعیت" },
};

export const daysAgo = (iso: string, lang: Lang = "en") => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (lang === "fa") return d === 0 ? "امروز" : d === 1 ? "دیروز" : `${d} روز پیش`;
  return d === 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};
