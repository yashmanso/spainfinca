import { describe, expect, it } from "vitest";
import { climateStats, pickNearest, slopeAspect } from "@/lib/server/extras";

describe("slope and aspect", () => {
  it("flat ground", () => expect(slopeAspect(100, [100, 100, 100, 100, 100, 100, 100, 100], 60)).toEqual({ slopePct: 0, aspect: "flat" }));
  it("ground falling to the south faces south", () => {
    // North ring points 6 m higher, south 6 m lower, over 60 m: a 10% slope.
    const r = slopeAspect(100, [106, 106, 100, 94, 94, 94, 100, 106], 60);
    expect(r.aspect).toBe("S");
    expect(r.slopePct).toBeCloseTo(10, 0);
  });
  it("ground falling to the east faces east", () => expect(slopeAspect(100, [100, 94, 94, 94, 100, 106, 106, 106], 60).aspect).toBe("E"));
});

describe("nearest hospital and beach", () => {
  const o = { lat: 36.8, lng: -4.1 };
  it("prefers a hospital with an emergency department within 15 km extra", () => {
    const r = pickNearest(o, [
      { lat: 36.81, lon: -4.1, tags: { amenity: "hospital", name: "Clinic" } },
      { lat: 36.85, lon: -4.1, tags: { amenity: "hospital", emergency: "yes", name: "Hospital Comarcal" } },
      { lat: 36.75, lon: -4.1, tags: { natural: "beach", name: "Playa" } },
    ]);
    expect(r.hospital?.name).toBe("Hospital Comarcal");
    expect(r.beach?.name).toBe("Playa");
  });
});

describe("climate figures", () => {
  it("averages per year", () => {
    const d = {
      time: ["2023-01-10", "2023-07-10", "2024-01-10", "2024-07-10"],
      temperature_2m_max: [14, 38, 16, 34],
      temperature_2m_min: [-1, 20, 3, 22],
      precipitation_sum: [20, 0, 40, 0],
      sunshine_duration: [3600 * 5, 3600 * 12, 3600 * 5, 3600 * 12],
    };
    const c = climateStats(d, "2023–2024", "test");
    expect(c).toMatchObject({ julyMax: 36, januaryMin: 1, hotDays: 1, frostDays: 1, rainMm: 30, sunHours: 17 });
  });
});
