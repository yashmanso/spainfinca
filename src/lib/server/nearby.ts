/**
 * Nearby places from OpenStreetMap (Overpass API) and driving times from the public OSRM router.
 * Both are free and need no key. Their usage rules ask for low volume, which one house at a time is.
 */
import type { Listing, Nearby, Place, PlaceCategory } from "@/lib/types";
import { haversineKm } from "@/lib/parse/util";

export const UA = "spainfinca-personal-house-search/0.1";
/**
 * Public Overpass servers, tried in order (decision D016). overpass-api.de is the main one.
 * maps.mail.ru is a full worldwide mirror. The last two were returning "database missing" errors in December 2026
 * and stay only as a last resort.
 */
export const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

/** Words that mark a school as international or foreign-curriculum in its OpenStreetMap name. */
export const INTERNATIONAL_NAME =
  "International|Internacional|British|Británico|Britanico|American|Americano|English|Inglés|Ingles|Deutsche|Alemán|Aleman|Lycée|Lycee|Français|Francés|Frances|Scandinav|Escandinav|Sueco|Swedish|Svenska|Norwegian|Noruego|Finnish|Finlandés|Danish|Danés|IB World";

const LOCAL_RADIUS_M = 15_000;
const INTERNATIONAL_RADIUS_M = 70_000;

/**
 * One query, two parts (decision D016).
 * Supermarkets, kindergartens and childcare (guarderías) within 15 km. Every school inside a box of about 70 km around the house.
 * Filtering school names on the server took about 70 seconds and timed out, while fetching all schools in a box
 * takes about 13 seconds, so the names are matched here instead (in categorise).
 */
export function overpassQuery(lat: number, lng: number): string {
  const a = `(around:${LOCAL_RADIUS_M},${lat},${lng})`;
  const dLat = INTERNATIONAL_RADIUS_M / 111_320;
  const dLng = INTERNATIONAL_RADIUS_M / (111_320 * Math.cos((lat * Math.PI) / 180));
  const box = `(${(lat - dLat).toFixed(4)},${(lng - dLng).toFixed(4)},${(lat + dLat).toFixed(4)},${(lng + dLng).toFixed(4)})`;
  return `[out:json][timeout:90];(
nwr["shop"="supermarket"]${a};
nwr["amenity"="kindergarten"]${a};
nwr["amenity"="childcare"]${a};
nwr["amenity"="school"]${box};
);out center tags;`;
}

export interface OsmElement {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/** Sorts OSM elements into the four categories and keeps the nearest few of each. */
export function categorise(origin: { lat: number; lng: number }, elements: OsmElement[]): Record<PlaceCategory, Place[]> {
  const re = new RegExp(INTERNATIONAL_NAME, "i");
  const buckets: Record<PlaceCategory, Place[]> = { supermarket: [], kindergarten: [], school: [], internationalSchool: [] };
  const seen = new Set<string>();
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (lat === undefined || lng === undefined) continue;
    const t = e.tags ?? {};
    const name = t.name ?? t.brand ?? "(unnamed)";
    const place: Place = { name, lat, lng, km: Math.round(haversineKm(origin, { lat, lng }) * 10) / 10, driveMin: null, driveKm: null };
    const key = `${name}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (t.shop === "supermarket") buckets.supermarket.push(place);
    // Spanish nurseries (guarderías) are often tagged childcare instead of kindergarten (decision D027).
    else if (t.amenity === "kindergarten" || t.amenity === "childcare") buckets.kindergarten.push(place);
    else if (t.amenity === "school" || t["school:type"]) {
      const international = re.test(name) || /international/i.test(t["school:type"] ?? "");
      // The box has corners beyond 70 km, so the distance is checked here.
      if (international && place.km <= INTERNATIONAL_RADIUS_M / 1000) buckets.internationalSchool.push(place);
      else if (place.km <= LOCAL_RADIUS_M / 1000) buckets.school.push(place);
    }
  }
  const keep: Record<PlaceCategory, number> = { supermarket: 3, kindergarten: 3, school: 3, internationalSchool: 5 };
  for (const k of Object.keys(buckets) as PlaceCategory[]) buckets[k] = buckets[k].sort((x, y) => x.km - y.km).slice(0, keep[k]);
  return buckets;
}

/**
 * Reads an Overpass answer. Overpass reports many errors as an HTML page with status 200,
 * so the body is checked instead of trusting the status. Returns the elements or throws Overpass's own error text.
 */
export function readOverpassAnswer(body: string): OsmElement[] {
  try {
    const j = JSON.parse(body) as { elements?: OsmElement[]; remark?: string };
    if (!Array.isArray(j.elements)) throw new Error("answer has no elements");
    // A timeout or memory error arrives as a "remark" with partial or no data.
    if (j.remark && /error/i.test(j.remark) && j.elements.length === 0) throw new Error(j.remark.trim());
    return j.elements;
  } catch (e) {
    if (body.trimStart().startsWith("{")) throw e;
    const m = body.match(/<strong[^>]*>\s*Error\s*<\/strong>\s*:?\s*([^<]+)/i);
    throw new Error(m ? m[1].replace(/\s+/g, " ").trim().slice(0, 160) : "the server sent a web page instead of data");
  }
}

const hostOf = (u: string) => new URL(u).hostname;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function overpass(q: string): Promise<OsmElement[]> {
  const problems: string[] = [];
  for (const url of OVERPASS) {
    // The main server limits how often one computer may ask. On "busy" (429/504) it is worth one more try after a pause.
    for (let attempt = 0; attempt < (url === OVERPASS[0] ? 2 : 1); attempt++) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: "data=" + encodeURIComponent(q),
          signal: AbortSignal.timeout(70_000),
        });
        const body = await res.text();
        if (res.status === 429 || res.status === 504) {
          problems.push(`${hostOf(url)}: busy (HTTP ${res.status})`);
          if (attempt === 0) await sleep(5000);
          continue;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return readOverpassAnswer(body);
      } catch (e) {
        problems.push(`${hostOf(url)}: ${(e as Error).message}`);
        break;
      }
    }
  }
  throw new Error(`No map server could answer. ${problems.join(". ")}. Try again in a few minutes.`);
}

/** Adds driving minutes and km from the house to each place with one OSRM table request. */
async function addDriving(origin: { lat: number; lng: number }, places: Place[]): Promise<void> {
  if (!places.length) return;
  const coords = [origin, ...places].map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
  const url = `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration,distance`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) return;
    const j = (await res.json()) as { durations?: (number | null)[][]; distances?: (number | null)[][] };
    places.forEach((p, i) => {
      const d = j.durations?.[0]?.[i + 1];
      const m = j.distances?.[0]?.[i + 1];
      p.driveMin = typeof d === "number" ? Math.round(d / 60) : null;
      p.driveKm = typeof m === "number" ? Math.round(m / 100) / 10 : null;
    });
  } catch {
    // Driving times are a bonus. Straight-line distances are still shown.
  }
}

export async function computeNearby(l: Listing): Promise<Nearby> {
  const empty = { supermarket: [], kindergarten: [], school: [], internationalSchool: [] };
  const now = new Date().toISOString();
  if (l.location.lat === null || l.location.lng === null) {
    return { computedAt: now, from: "none", places: empty, error: "The listing has no map position." };
  }
  const origin = { lat: l.location.lat, lng: l.location.lng };
  try {
    const places = categorise(origin, await overpass(overpassQuery(origin.lat, origin.lng)));
    await addDriving(origin, Object.values(places).flat());
    return { computedAt: now, from: l.location.precision, places };
  } catch (e) {
    return { computedAt: now, from: l.location.precision, places: empty, error: (e as Error).message };
  }
}

/** Finds a town's centre with OpenStreetMap Nominatim, for listings that hide their position. */
export async function geocodeTown(municipality: string | null, province: string | null): Promise<{ lat: number; lng: number } | null> {
  if (!municipality) return null;
  const q = [municipality, province, "Spain"].filter(Boolean).join(", ");
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=es&q=${encodeURIComponent(q)}`, {
      headers: { "User-Agent": UA, "Accept-Language": "en" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as Array<{ lat: string; lon: string }>;
    return j[0] ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
  } catch {
    return null;
  }
}
