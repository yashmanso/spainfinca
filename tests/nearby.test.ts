import { describe, expect, it } from "vitest";
import { categorise, overpassQuery, type OsmElement } from "@/lib/server/nearby";

const home = { lat: 36.9, lng: -3.42 };

describe("categorise OpenStreetMap results", () => {
  const els: OsmElement[] = [
    { lat: 36.905, lon: -3.42, tags: { shop: "supermarket", name: "Mercadona" } },
    { lat: 36.95, lon: -3.42, tags: { shop: "supermarket", name: "Dia" } },
    { center: { lat: 36.91, lon: -3.41 }, tags: { amenity: "kindergarten", name: "Escuela Infantil Los Olivos" } },
    { lat: 36.93, lon: -3.42, tags: { amenity: "childcare", name: "Guardería Pequeñines" } },
    { lat: 36.92, lon: -3.43, tags: { amenity: "school", name: "CEIP Padre Majón" } },
    { lat: 36.75, lon: -3.9, tags: { amenity: "school", name: "Sunny View International School" } },
    { lat: 36.75, lon: -3.95, tags: { amenity: "school", name: "Colegio Alemán", "school:type": "international" } },
    { lat: 36.6, lon: -4.5, tags: { amenity: "school", name: "Far ordinary school" } },
    { tags: { shop: "supermarket" } } as OsmElement,
  ];
  const r = categorise(home, els);
  it("sorts each category by distance", () => {
    expect(r.supermarket.map((p) => p.name)).toEqual(["Mercadona", "Dia"]);
    expect(r.supermarket[0].km).toBeCloseTo(0.6, 1);
  });
  it("uses the centre of areas", () => expect(r.kindergarten[0].name).toMatch(/Olivos/));
  it("counts childcare (guardería) as a kindergarten", () => expect(r.kindergarten.map((p) => p.name)).toContain("Guardería Pequeñines"));
  it("separates international schools from ordinary ones", () => {
    expect(r.school.map((p) => p.name)).toEqual(["CEIP Padre Majón"]);
    expect(r.internationalSchool.map((p) => p.name)).toEqual(["Sunny View International School", "Colegio Alemán"]);
  });
  it("builds a fast query: local circle plus a school box", () => {
    const q = overpassQuery(home.lat, home.lng);
    expect(q).toContain("around:15000,36.9,-3.42");
    // A box of about 70 km each way: 0.6288 degrees of latitude.
    expect(q).toContain('nwr["amenity"="school"](36.2712,');
    expect(q).not.toContain('"name"~');
  });
});

import { readOverpassAnswer } from "@/lib/server/nearby";

describe("readOverpassAnswer", () => {
  it("reads normal JSON", () => {
    expect(readOverpassAnswer('{"version":0.6,"elements":[{"lat":1,"lon":2}]}')).toHaveLength(1);
  });
  it("turns the HTML error page from the screenshot into a readable error", () => {
    const html = `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html><body><p>The data included in this document is from www.openstreetmap.org.</p>
<p><strong style="color:#FF0000">Error</strong>: runtime error: open64: 2 No such file or directory /opt/osm/db//osm3s_osm_base Unix_Socket::4 </p></body></html>`;
    expect(() => readOverpassAnswer(html)).toThrow(/runtime error: open64/);
  });
  it("treats a timeout remark without data as an error", () => {
    expect(() => readOverpassAnswer('{"elements":[],"remark":"runtime error: Query timed out in \\"query\\" at line 3 after 61 seconds."}')).toThrow(/timed out/);
  });
});
