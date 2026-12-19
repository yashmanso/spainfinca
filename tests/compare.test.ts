import { describe, expect, it } from "vitest";
import { logTicks, MEASURES, rank } from "@/components/compare/measures";
import { emptyFacts, type Listing } from "@/lib/types";

const h = (id: string, price: number, plot: number, built: number, driveSchool: number | null): Listing =>
  ({
    id,
    facts: { ...emptyFacts(), price, plotArea: plot, builtArea: built },
    location: { municipality: id },
    nearby: { computedAt: "", from: "exact", places: { supermarket: [], kindergarten: [], internationalSchool: [], school: driveSchool === null ? [] : [{ name: "s", lat: 0, lng: 0, km: 1, driveMin: driveSchool, driveKm: 1 }] } },
  }) as unknown as Listing;

const list = [h("a", 300000, 2000, 100, 12), h("b", 200000, 90000, 200, null), h("c", 400000, 800, 100, 5)];
const by = (id: string) => MEASURES.find((m) => m.id === id)!;

describe("ranking measures", () => {
  it("puts the cheapest €/m² first", () => expect(rank(list, by("ppm")).map((r) => r.l.id)).toEqual(["b", "a", "c"]));
  it("puts the most land first", () => expect(rank(list, by("land")).map((r) => r.l.id)).toEqual(["b", "a", "c"]));
  it("ranks schools by driving minutes and puts unknown last", () => {
    expect(rank(list, by("school")).map((r) => [r.l.id, r.v])).toEqual([["c", 5], ["a", 12], ["b", null]]);
  });
});

describe("log axis ticks", () => {
  it("steps 1-3-10 from 300 m² to 10 ha", () => expect(logTicks(200, 140000)).toEqual([300, 1000, 3000, 10000, 30000, 100000]));
});
