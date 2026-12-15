import { describe, expect, it } from "vitest";
import { categorise, overpassQuery, type OsmElement } from "@/lib/server/nearby";

const home = { lat: 36.9, lng: -3.42 };

describe("categorise OpenStreetMap results", () => {
  const els: OsmElement[] = [
    { lat: 36.905, lon: -3.42, tags: { shop: "supermarket", name: "Mercadona" } },
    { lat: 36.95, lon: -3.42, tags: { shop: "supermarket", name: "Dia" } },
    { center: { lat: 36.91, lon: -3.41 }, tags: { amenity: "kindergarten", name: "Escuela Infantil Los Olivos" } },
    { lat: 36.92, lon: -3.43, tags: { amenity: "school", name: "CEIP Padre Majón" } },
    { lat: 36.75, lon: -3.9, tags: { amenity: "school", name: "Sunny View International School" } },
    { lat: 36.6, lon: -4.5, tags: { amenity: "school", name: "Colegio Alemán", "school:type": "international" } },
    { lat: 36.6, lon: -4.5, tags: { amenity: "school", name: "Far ordinary school" } },
    { tags: { shop: "supermarket" } } as OsmElement,
  ];
  const r = categorise(home, els);
  it("sorts each category by distance", () => {
    expect(r.supermarket.map((p) => p.name)).toEqual(["Mercadona", "Dia"]);
    expect(r.supermarket[0].km).toBeCloseTo(0.6, 1);
  });
  it("uses the centre of areas", () => expect(r.kindergarten[0].name).toMatch(/Olivos/));
  it("separates international schools from ordinary ones", () => {
    expect(r.school.map((p) => p.name)).toEqual(["CEIP Padre Majón"]);
    expect(r.internationalSchool.map((p) => p.name)).toEqual(["Sunny View International School", "Colegio Alemán"]);
  });
  it("builds a query with both radii", () => {
    const q = overpassQuery(home.lat, home.lng);
    expect(q).toContain("around:15000,36.9,-3.42");
    expect(q).toContain("around:70000,36.9,-3.42");
  });
});
