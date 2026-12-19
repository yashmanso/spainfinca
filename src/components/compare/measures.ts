/**
 * The measures the Compare page can rank and sort by (decision D027). Pure, tested in tests/compare.test.ts.
 * "better" says which direction is good for you, so rankings put the best house first.
 */
import type { Listing, PlaceCategory } from "@/lib/types";
import { eur, eurSmall, land, m2, pricePerLandM2, pricePerM2 } from "@/lib/format";
import { trueCost } from "@/lib/costs";

export type L = { en: string; fa: string };

export interface Measure {
  id: string;
  label: L;
  value: (l: Listing) => number | null;
  format: (n: number) => string;
  better: "lower" | "higher";
}

export const nearest = (l: Listing, c: PlaceCategory) => l.nearby?.places[c]?.[0] ?? null;

/** Driving minutes when the router answered, otherwise straight-line km is not comparable, so null. */
const drive = (c: PlaceCategory) => (l: Listing) => nearest(l, c)?.driveMin ?? null;
const minutes = (n: number) => `${n} min`;

/** Driving minutes to a travel item (hospital, beach) or to the nearest of the airports (decision D028). */
export const travelMin = (l: Listing, which: "hospital" | "beach" | "airport") => {
  const items = l.travel?.items ?? [];
  if (which !== "airport") return items.find((i) => i.id === which)?.driveMin ?? null;
  const air = items.filter((i) => !["hospital", "beach"].includes(i.id) && i.driveMin !== null).map((i) => i.driveMin!);
  return air.length ? Math.min(...air) : null;
};

export const MEASURES: Measure[] = [
  { id: "price", label: { en: "Price", fa: "قیمت" }, value: (l) => l.facts.price, format: (n) => eur(n), better: "lower" },
  { id: "ppm", label: { en: "€/m² built", fa: "€/m² زیربنا" }, value: pricePerM2, format: (n) => eur(n), better: "lower" },
  { id: "ppl", label: { en: "€/m² land", fa: "€/m² زمین" }, value: pricePerLandM2, format: (n) => eurSmall(n), better: "lower" },
  { id: "land", label: { en: "Land", fa: "زمین" }, value: (l) => l.facts.plotArea, format: (n) => land(n), better: "higher" },
  { id: "built", label: { en: "Built area", fa: "زیربنا" }, value: (l) => l.facts.builtArea, format: (n) => m2(n), better: "higher" },
  { id: "super", label: { en: "Supermarket (drive)", fa: "سوپرمارکت (رانندگی)" }, value: drive("supermarket"), format: minutes, better: "lower" },
  { id: "kinder", label: { en: "Kindergarten (drive)", fa: "مهدکودک (رانندگی)" }, value: drive("kindergarten"), format: minutes, better: "lower" },
  { id: "school", label: { en: "School (drive)", fa: "مدرسه (رانندگی)" }, value: drive("school"), format: minutes, better: "lower" },
  { id: "intl", label: { en: "International school (drive)", fa: "مدرسهٔ بین‌المللی (رانندگی)" }, value: drive("internationalSchool"), format: minutes, better: "lower" },
  { id: "hospital", label: { en: "Hospital (drive)", fa: "بیمارستان (رانندگی)" }, value: (l) => travelMin(l, "hospital"), format: minutes, better: "lower" },
  { id: "airport", label: { en: "Nearest airport (drive)", fa: "نزدیک‌ترین فرودگاه (رانندگی)" }, value: (l) => travelMin(l, "airport"), format: minutes, better: "lower" },
  { id: "beach", label: { en: "Beach (drive)", fa: "ساحل (رانندگی)" }, value: (l) => travelMin(l, "beach"), format: minutes, better: "lower" },
  { id: "cost10", label: { en: "10-year cost", fa: "هزینهٔ 10 ساله" }, value: (l) => trueCost(l)?.tenYears ?? null, format: (n) => eur(n), better: "lower" },
];

/** Houses ranked best first for a measure. Houses without a value go last. */
export function rank(list: Listing[], m: Measure): Array<{ l: Listing; v: number | null }> {
  const rows = list.map((l) => ({ l, v: m.value(l) }));
  const dir = m.better === "lower" ? 1 : -1;
  return rows.sort((a, b) => (a.v === null ? 1 : b.v === null ? -1 : (a.v - b.v) * dir));
}

/** Tick values for a log axis over [min, max] using 1-3-10 steps (300 m², 1,000 m², 3,000 m², 1 ha, 3 ha, 10 ha). */
export function logTicks(min: number, max: number): number[] {
  const out: number[] = [];
  for (let p = Math.floor(Math.log10(min)); p <= Math.ceil(Math.log10(max)); p++) {
    for (const k of [1, 3]) {
      const v = k * 10 ** p;
      if (v >= min && v <= max) out.push(v);
    }
  }
  return out;
}
