/**
 * Price calculations (decision D020). Pure functions, tested in tests/prices.test.ts.
 * "Median" is used instead of "average" so one luxury villa does not distort the typical price of an area.
 */
import type { Listing, MarketSnapshot } from "@/lib/types";
import { pricePerLandM2, pricePerM2 } from "@/lib/format";

export function median(xs: number[]): number | null {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round(((v[m - 1] + v[m]) / 2) * 10) / 10;
}

export const pctDiff = (value: number, base: number) => Math.round(((value - base) / base) * 1000) / 10;

export interface PricePoint {
  date: string | null;
  price: number;
  label: string;
}

/**
 * Every known price of a house, oldest first.
 * The price idealista showed as "previous" comes first when it predates the first price you saved.
 */
export function priceSeries(l: Listing): PricePoint[] {
  const points: PricePoint[] = [];
  const changes = l.history.filter((h) => h.changes.price);
  const firstSaved = changes.length ? Number(changes[0].changes.price[0]) : l.facts.price;
  if (l.facts.previousPrice && l.facts.previousPrice !== firstSaved && !changes.some((h) => Number(h.changes.price[0]) === l.facts.previousPrice)) {
    points.push({ date: null, price: l.facts.previousPrice, label: "Before you saved it" });
  }
  if (firstSaved !== null && firstSaved !== undefined) points.push({ date: l.addedAt, price: firstSaved, label: "When you saved it" });
  for (const h of changes) points.push({ date: h.date, price: Number(h.changes.price[1]), label: "Changed" });
  return points;
}

export interface PriceChange {
  from: number;
  to: number;
  pct: number;
}

/** The change from the earliest known price to the current one, or null when the price never changed. */
export function priceChange(l: Listing): PriceChange | null {
  const s = priceSeries(l);
  if (s.length < 2 || l.facts.price === null) return null;
  const from = s[0].price;
  const to = l.facts.price;
  return from === to ? null : { from, to, pct: pctDiff(to, from) };
}

export type Scope = "town" | "district" | "province";

export interface OwnComparison {
  scope: Scope;
  place: string;
  /** How many of your other houses are in that place. */
  n: number;
  medianBuilt: number | null;
  medianLand: number | null;
  /** This house's €/m² compared with the median, in percent. Negative means cheaper. */
  diffBuilt: number | null;
  diffLand: number | null;
}

const norm = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** Compares a house with your other saved houses in the same town, district and province (B1). Needs at least 2 others. */
export function compareWithOwn(l: Listing, all: Listing[]): OwnComparison[] {
  const scopes: Array<[Scope, string | null | undefined]> = [
    ["town", l.location.municipality],
    ["district", l.location.district],
    ["province", l.location.province],
  ];
  const out: OwnComparison[] = [];
  for (const [scope, place] of scopes) {
    if (!place) continue;
    const key = scope === "town" ? "municipality" : scope;
    const others = all.filter((o) => o.id !== l.id && norm(o.location[key]) === norm(place));
    if (others.length < 2) continue;
    const mb = median(others.map(pricePerM2).filter((x): x is number => x !== null));
    const ml = median(others.map(pricePerLandM2).filter((x): x is number => x !== null));
    const b = pricePerM2(l);
    const ld = pricePerLandM2(l);
    out.push({
      scope,
      place,
      n: others.length,
      medianBuilt: mb,
      medianLand: ml,
      diffBuilt: b !== null && mb ? pctDiff(b, mb) : null,
      diffLand: ld !== null && ml ? pctDiff(ld, ml) : null,
    });
  }
  return out;
}

/** Median asking price per built m² of one market snapshot. */
export function snapshotMedian(s: MarketSnapshot): number | null {
  return median(s.items.filter((i) => i.price && i.builtArea).map((i) => Math.round(i.price! / i.builtArea!)));
}

export interface AreaTrend {
  areaKey: string;
  areaName: string;
  url: string;
  points: Array<{ date: string; median: number | null; n: number; drops: number }>;
}

/** Groups snapshots by area and turns them into a trend line, oldest first. */
export function areaTrends(snaps: MarketSnapshot[]): AreaTrend[] {
  const by = new Map<string, MarketSnapshot[]>();
  for (const s of snaps) by.set(s.areaKey, [...(by.get(s.areaKey) ?? []), s]);
  return [...by.values()].map((list) => {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const last = sorted[sorted.length - 1];
    return {
      areaKey: last.areaKey,
      areaName: last.areaName,
      url: last.url,
      points: sorted.map((s) => ({ date: s.date, median: snapshotMedian(s), n: s.items.length, drops: s.items.filter((i) => i.previousPrice).length })),
    };
  });
}

/** Area snapshots whose name mentions the house's town or district (B2), newest median first. */
export function areasForListing(l: Listing, trends: AreaTrend[]): AreaTrend[] {
  const keys = [l.location.municipality, l.location.district].map(norm).filter((k) => k.length > 2);
  return trends.filter((t) => keys.some((k) => norm(t.areaName).includes(k) || norm(t.areaKey).includes(k.replace(/\s+/g, "-"))));
}

/** Houses you have not checked on the site for a while. */
export const staleListings = (all: Listing[], days = 30, now = Date.now()) =>
  all.filter((l) => l.activeOnSite && now - new Date(l.updatedAt).getTime() > days * 86_400_000);
