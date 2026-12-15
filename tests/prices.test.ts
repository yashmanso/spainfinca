import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { areaKeyOf, isIdealistaSearch, parseIdealistaSearch } from "@/lib/parse/idealista-search";
import { areasForListing, areaTrends, compareWithOwn, median, priceChange, priceSeries, snapshotMedian } from "@/lib/prices";
import { emptyFacts, type Listing, type MarketSnapshot } from "@/lib/types";

const house = (id: string, over: Partial<Listing["facts"]>, loc: Partial<Listing["location"]> = {}, history: Listing["history"] = []): Listing => ({
  id,
  source: "idealista.com",
  url: `https://www.idealista.com/en/inmueble/${id}/`,
  title: id,
  addedAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
  activeOnSite: true,
  facts: { ...emptyFacts(), ...over },
  location: { lat: 36.8, lng: -4, precision: "exact", address: null, municipality: "Alcaucín", province: "Malaga", district: "Axarquía", ...loc },
  features: [],
  description: null,
  images: [],
  photos: [],
  nearby: null,
  history: [{ date: "2026-12-01T10:00:00Z", kind: "added", changes: {} }, ...history],
  notes: "",
  verdict: "new",
  rating: null,
});

describe("median", () => {
  it("odd and even", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("price history", () => {
  it("includes the earlier price idealista shows", () => {
    const l = house("a", { price: 399000, previousPrice: 410000 });
    expect(priceSeries(l).map((p) => p.price)).toEqual([410000, 399000]);
    expect(priceChange(l)).toEqual({ from: 410000, to: 399000, pct: -2.7 });
  });
  it("adds changes you recorded later", () => {
    const l = house("b", { price: 280000 }, {}, [{ date: "2026-12-10T10:00:00Z", kind: "updated", changes: { price: [300000, 280000] } }]);
    expect(priceSeries(l).map((p) => p.price)).toEqual([300000, 280000]);
    expect(priceChange(l)!.pct).toBe(-6.7);
  });
  it("reports no change when the price never moved", () => expect(priceChange(house("c", { price: 100000 }))).toBeNull());
});

describe("compare with your own houses", () => {
  const all = [
    house("x", { price: 200000, builtArea: 100, plotArea: 10000 }),
    house("y", { price: 300000, builtArea: 100, plotArea: 10000 }),
    house("z", { price: 400000, builtArea: 100, plotArea: 10000 }, { municipality: "Cómpeta" }),
  ];
  it("uses the median of the others in the same district", () => {
    const d = compareWithOwn(all[0], all).find((c) => c.scope === "district")!;
    expect(d.n).toBe(2);
    expect(d.medianBuilt).toBe(3500);
    expect(d.diffBuilt).toBe(-42.9);
  });
  it("skips a place with fewer than 2 other houses", () => {
    expect(compareWithOwn(all[0], all).some((c) => c.scope === "town")).toBe(false);
  });
});

describe("idealista search page (synthetic)", () => {
  const html = readFileSync(path.join(__dirname, "fixtures", "idealista-search-synthetic.html"), "utf8");
  const url = "https://www.idealista.com/en/venta-viviendas/axarquia/con-chalets,casas-de-campo/pagina-2.htm";
  const s = parseIdealistaSearch(url, html, "2026-12-15");
  it("tells search pages from listings", () => {
    expect(isIdealistaSearch(url)).toBe(true);
    expect(isIdealistaSearch("https://www.idealista.com/en/inmueble/113257222/")).toBe(false);
  });
  it("gives every page of the same search the same key", () => {
    expect(areaKeyOf(url)).toBe(areaKeyOf("https://www.idealista.com/venta-viviendas/axarquia/con-chalets,casas-de-campo/"));
  });
  it("reads each result once", () => {
    expect(s.items).toHaveLength(2);
    expect(s.items[0]).toMatchObject({ id: "idealista-900001", price: 250000, builtArea: 125, bedrooms: 3, previousPrice: 270000 });
    expect(s.items[1]).toMatchObject({ price: 180000, builtArea: 90, previousPrice: null });
    expect(s.totalResults).toBe(132);
    expect(s.areaName).toBe("Country houses for sale in Axarquía");
  });
  it("gives the median asking price per m²", () => expect(snapshotMedian(s)).toBe(2000));
  it("builds a trend and matches it to a house in the district", () => {
    const later: MarketSnapshot = { ...s, date: "2027-01-15", items: s.items.map((i) => ({ ...i, price: i.price! * 0.9 })) };
    const t = areaTrends([later, s]);
    expect(t[0].points.map((p) => p.date)).toEqual(["2026-12-15", "2027-01-15"]);
    expect(areasForListing(house("q", {}), t)).toHaveLength(1);
  });
});
