import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalUrl, listingId, parsePage } from "@/lib/parse";
import { haversineKm, parseArea, parseNumber } from "@/lib/parse/util";

const fx = (f: string) => readFileSync(path.join(__dirname, "fixtures", f), "utf8");

describe("parseNumber", () => {
  it.each([
    ["295,000", 295000],
    ["295.000", 295000],
    ["1.234.567", 1234567],
    ["1,234,567.5", 1234567.5],
    ["1.234,5", 1234.5],
    ["2,5", 2.5],
    ["180", 180],
    ["abc", null],
  ])("%s -> %s", (raw, want) => expect(parseNumber(raw)).toBe(want));
});

describe("parseArea", () => {
  it("reads m²", () => expect(parseArea("Plot of 12,500 m²")).toBe(12500));
  it("reads hectares with a decimal comma", () => expect(parseArea("finca de 1,5 ha")).toBe(15000));
  it("reads hectares in words", () => expect(parseArea("2 hectáreas")).toBe(20000));
});

describe("ids and urls", () => {
  const url = "https://www.idealista.com/en/inmueble/113305401/?origin=alertOneDailyFull&savedSearchAlertId=121841943&genericSearch=false";
  it("drops tracking parameters", () => expect(canonicalUrl(url)).toBe("https://www.idealista.com/en/inmueble/113305401/"));
  it("uses the idealista number as id", () => expect(listingId(url)).toBe("idealista-113305401"));
  it("gives other sites a stable id", () => expect(listingId("https://www.kyero.com/en/property/12345678-villa")).toBe("kyero-12345678"));
});

describe("idealista page (synthetic)", () => {
  const p = parsePage({ url: "https://www.idealista.com/en/inmueble/113305401/?origin=x", html: fx("idealista-synthetic.html") });
  it("reads the facts", () => {
    expect(p.id).toBe("idealista-113305401");
    expect(p.facts.price).toBe(295000);
    expect(p.facts.builtArea).toBe(180);
    expect(p.facts.plotArea).toBe(12500);
    expect(p.facts.bedrooms).toBe(4);
    expect(p.facts.bathrooms).toBe(2);
    expect(p.facts.yearBuilt).toBe(1925);
    expect(p.facts.energyCertificate).toBe("E");
    expect(p.facts.condition).toMatch(/good condition/);
  });
  it("reads the location and marks it approximate", () => {
    expect(p.location.lat).toBeCloseTo(36.8987);
    expect(p.location.lng).toBeCloseTo(-3.4231);
    expect(p.location.precision).toBe("approximate");
    expect(p.location.municipality).toBe("Órgiva");
    expect(p.location.province).toBe("Granada");
    expect(p.location.district).toBe("Alpujarra Granadina");
  });
  it("finds photos once each and picks view and house by tag", () => {
    expect(p.images).toHaveLength(3);
    expect(p.images[p.suggested.house!]).toMatch(/1111/);
    expect(p.images[p.suggested.view!]).toMatch(/3333/);
    expect(p.images[0]).toContain("WEB_DETAIL_TOP-XL-L");
  });
  it("keeps features and description", () => {
    expect(p.features).toContain("Swimming pool");
    expect(p.description).toMatch(/Sierra Nevada/);
    expect(p.methods[0]).toBe("idealista");
    expect(p.activeOnSite).toBe(true);
  });
});

describe("other site with JSON-LD (synthetic)", () => {
  const p = parsePage({ url: "https://www.example-homes.test/property/998877?utm_source=mail", html: fx("generic-jsonld.html") });
  it("reads structured data and text", () => {
    expect(p.facts.price).toBe(189000);
    expect(p.facts.builtArea).toBe(120);
    expect(p.facts.bedrooms).toBe(3);
    expect(p.facts.bathrooms).toBe(2);
    expect(p.facts.condition).toMatch(/renovat/);
    expect(p.location.municipality).toBe("Cómpeta");
    expect(p.location.lat).toBeCloseTo(36.8336);
    expect(p.images).toHaveLength(2);
    expect(p.url).not.toContain("utm_source");
  });
});

describe("removed listing", () => {
  it("is flagged", () => {
    const p = parsePage({ url: "https://www.idealista.com/en/inmueble/1/", html: "<html><body><p>This ad is no longer published.</p></body></html>" });
    expect(p.activeOnSite).toBe(false);
  });
});

it("haversine Granada to Málaga is about 88 km", () => {
  expect(haversineKm({ lat: 37.1773, lng: -3.5986 }, { lat: 36.7213, lng: -4.4214 })).toBeGreaterThan(85);
});
