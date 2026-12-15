/**
 * Regression test on the real idealista pages saved in data/snapshots.
 * Expected values were checked by hand against the pages on 2026-12-15.
 * A listing you delete is skipped, so the test never blocks deleting data.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parsePage } from "@/lib/parse";

const EXPECTED: Record<string, { town: string; province: string; ppm: number; type: string; built: number; plot: number }> = {
  "idealista-104865258": { town: "Macharaviaya", province: "Malaga", ppm: 1588, type: "Cortijo", built: 170, plot: 8368 },
  "idealista-111985102": { town: "Tabernas", province: "Almeria", ppm: 1439, type: "Cortijo", built: 205, plot: 3920 },
  "idealista-113257222": { town: "Canillas de Aceituno", province: "Malaga", ppm: 1630, type: "Detached house", built: 181, plot: 21992 },
  "idealista-113283017": { town: "Frigiliana", province: "Malaga", ppm: 6077, type: "Country house", built: 65, plot: 2611 },
};

const dir = path.join(__dirname, "..", "data", "snapshots");

describe("real idealista pages", () => {
  for (const [id, want] of Object.entries(EXPECTED)) {
    const folder = path.join(dir, id);
    it.skipIf(!existsSync(folder))(id, () => {
      const file = readdirSync(folder).sort()[0];
      const html = gunzipSync(readFileSync(path.join(folder, file))).toString("utf8");
      const p = parsePage({ url: `https://www.idealista.com/en/inmueble/${id.split("-")[1]}/`, html });
      expect(p.location.municipality).toBe(want.town);
      expect(p.location.province).toBe(want.province);
      expect(p.facts.pricePerM2).toBe(want.ppm);
      expect(p.facts.propertyType).toBe(want.type);
      expect(p.facts.builtArea).toBe(want.built);
      expect(p.facts.plotArea).toBe(want.plot);
      expect(p.location.lat).not.toBeNull();
      expect(p.images.length).toBeGreaterThan(10);
    });
  }
});

describe("real price cut", () => {
  const folder = path.join(dir, "idealista-111985344");
  it.skipIf(!existsSync(folder))("reads the earlier price next to a cut (399,000 € was 410,000 €)", () => {
    const html = gunzipSync(readFileSync(path.join(folder, readdirSync(folder).sort()[0]))).toString("utf8");
    const p = parsePage({ url: "https://www.idealista.com/en/inmueble/111985344/", html });
    expect(p.facts.price).toBe(399000);
    expect(p.facts.previousPrice).toBe(410000);
  });
});
