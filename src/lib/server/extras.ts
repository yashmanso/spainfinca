/**
 * Travel times, terrain and climate for a house (decision D028). Free services, no keys:
 * OpenStreetMap Overpass (hospitals, beaches), OSRM (driving), Open-Meteo (elevation and weather).
 * The calculations are pure functions, tested in tests/extras.test.ts.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Climate, Listing, Terrain, Travel, TravelItem } from "@/lib/types";
import { haversineKm } from "@/lib/parse/util";
import { overpass, UA } from "./nearby";

type LL = { lat: number; lng: number };

interface FixedPlace {
  id: string;
  label: { en: string; fa: string };
  lat: number;
  lng: number;
}

async function fixedPlaces(): Promise<FixedPlace[]> {
  try {
    const j = JSON.parse(await readFile(path.join(process.cwd(), "data", "places.json"), "utf8")) as { places: FixedPlace[] };
    return j.places.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch {
    return [];
  }
}

/** Hospitals with an emergency department are preferred; beaches are any natural=beach. */
export function pickNearest(origin: LL, elements: Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }>) {
  let hospital: (LL & { name: string; km: number }) | null = null;
  let beach: (LL & { name: string; km: number }) | null = null;
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (lat === undefined || lng === undefined) continue;
    const t = e.tags ?? {};
    const km = Math.round(haversineKm(origin, { lat, lng }) * 10) / 10;
    if (t.amenity === "hospital" && t.emergency !== "no") {
      // A hospital that says it has an emergency department beats a closer one that does not say.
      const better = !hospital || (t.emergency === "yes" && km < hospital.km + 15) || km < hospital.km;
      if (better) hospital = { lat, lng, km, name: t.name ?? "Hospital" };
    }
    if (t.natural === "beach" && (!beach || km < beach.km)) beach = { lat, lng, km, name: t.name ?? "Beach" };
  }
  return { hospital, beach };
}

async function driveMinutes(origin: LL, targets: LL[]): Promise<Array<number | null>> {
  if (!targets.length) return [];
  const coords = [origin, ...targets].map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
  try {
    const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
    const j = (await res.json()) as { durations?: (number | null)[][] };
    return targets.map((_, i) => {
      const d = j.durations?.[0]?.[i + 1];
      return typeof d === "number" ? Math.round(d / 60) : null;
    });
  } catch {
    return targets.map(() => null);
  }
}

export async function computeTravel(origin: LL): Promise<Travel> {
  const d = 60_000 / 111_320;
  const dl = 60_000 / (111_320 * Math.cos((origin.lat * Math.PI) / 180));
  const box = `(${(origin.lat - d).toFixed(4)},${(origin.lng - dl).toFixed(4)},${(origin.lat + d).toFixed(4)},${(origin.lng + dl).toFixed(4)})`;
  const items: TravelItem[] = [];
  let error: string | undefined;
  try {
    const els = await overpass(`[out:json][timeout:90];(nwr["amenity"="hospital"]${box};nwr["natural"="beach"]${box};);out center tags;`);
    const { hospital, beach } = pickNearest(origin, els);
    if (hospital) items.push({ id: "hospital", label: { en: "Hospital", fa: "بیمارستان" }, name: hospital.name, km: hospital.km, driveMin: null });
    if (beach) items.push({ id: "beach", label: { en: "Beach", fa: "ساحل" }, name: beach.name, km: beach.km, driveMin: null });
    const targets: LL[] = [hospital, beach].filter((x): x is LL & { name: string; km: number } => !!x);
    const mins = await driveMinutes(origin, targets);
    items.forEach((it, i) => (it.driveMin = mins[i] ?? null));
  } catch (e) {
    error = (e as Error).message;
  }
  const fixed = await fixedPlaces();
  const mins = await driveMinutes(origin, fixed);
  fixed.forEach((p, i) => items.push({ id: p.id, label: p.label, name: p.label.en, km: Math.round(haversineKm(origin, p) * 10) / 10, driveMin: mins[i] ?? null }));
  return { computedAt: new Date().toISOString(), items, ...(error ? { error } : {}) };
}

const ASPECTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/**
 * Slope and the direction the ground faces, from elevations at the centre and 8 points d metres around it,
 * in the order N, NE, E, SE, S, SW, W, NW. Below 3% the ground counts as flat.
 */
export function slopeAspect(center: number, ring: number[], d: number): { slopePct: number; aspect: string } {
  const [n, ne, e, se, s, sw, w, nw] = ring;
  // Sobel-style gradient: east minus west and north minus south, using the corners too.
  const dzdx = (ne + 2 * e + se - (nw + 2 * w + sw)) / (8 * d);
  const dzdy = (nw + 2 * n + ne - (sw + 2 * s + se)) / (8 * d);
  const slopePct = Math.round(Math.hypot(dzdx, dzdy) * 1000) / 10;
  if (slopePct < 3) return { slopePct, aspect: "flat" };
  // The ground faces downhill: opposite to the gradient. Compass degrees, 0 = north.
  const deg = ((Math.atan2(-dzdx, -dzdy) * 180) / Math.PI + 360) % 360;
  void center;
  return { slopePct, aspect: ASPECTS[Math.round(deg / 45) % 8] };
}

export async function computeTerrain(l: Listing): Promise<Terrain | null> {
  if (l.location.lat === null || l.location.lng === null) return null;
  const { lat, lng } = l.location;
  const d = 60;
  const dLat = d / 111_320;
  const dLng = d / (111_320 * Math.cos((lat * Math.PI) / 180));
  const pts: LL[] = [
    { lat, lng },
    { lat: lat + dLat, lng },
    { lat: lat + dLat, lng: lng + dLng },
    { lat, lng: lng + dLng },
    { lat: lat - dLat, lng: lng + dLng },
    { lat: lat - dLat, lng },
    { lat: lat - dLat, lng: lng - dLng },
    { lat, lng: lng - dLng },
    { lat: lat + dLat, lng: lng - dLng },
  ];
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${pts.map((p) => p.lat.toFixed(6)).join(",")}&longitude=${pts.map((p) => p.lng.toFixed(6)).join(",")}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20_000) });
    const j = (await res.json()) as { elevation?: number[] };
    if (!j.elevation || j.elevation.length !== 9) return null;
    const [c, ...ring] = j.elevation;
    return { computedAt: new Date().toISOString(), elevation: Math.round(c), ...slopeAspect(c, ring, d), from: l.location.precision };
  } catch {
    return null;
  }
}

interface Daily {
  time: string[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
  sunshine_duration: (number | null)[];
}

/** Turns daily weather into the figures the listing page shows. */
export function climateStats(d: Daily, period: string, source: string): Climate {
  const years = new Set(d.time.map((t) => t.slice(0, 4))).size || 1;
  const monthly = Array.from({ length: 12 }, () => ({ maxS: 0, minS: 0, n: 0, rain: 0 }));
  let hot = 0, frost = 0, rain = 0, sun = 0;
  d.time.forEach((t, i) => {
    const m = Number(t.slice(5, 7)) - 1;
    const mx = d.temperature_2m_max[i];
    const mn = d.temperature_2m_min[i];
    const p = d.precipitation_sum[i] ?? 0;
    const s = d.sunshine_duration[i] ?? 0;
    if (mx !== null && mn !== null) {
      monthly[m].maxS += mx;
      monthly[m].minS += mn;
      monthly[m].n++;
      if (mx > 35) hot++;
      if (mn < 0) frost++;
    }
    monthly[m].rain += p;
    rain += p;
    sun += s;
  });
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const mon = monthly.map((m) => ({ max: r1(m.maxS / (m.n || 1)), min: r1(m.minS / (m.n || 1)), rain: Math.round(m.rain / years) }));
  return {
    computedAt: new Date().toISOString(),
    period,
    source,
    julyMax: mon[6].max,
    januaryMin: mon[0].min,
    hotDays: Math.round(hot / years),
    frostDays: Math.round(frost / years),
    rainMm: Math.round(rain / years),
    sunHours: Math.round(sun / 3600 / years),
    monthly: mon,
  };
}

export async function computeClimate(l: Listing): Promise<Climate | null> {
  if (l.location.lat === null || l.location.lng === null) return null;
  const q = `latitude=${l.location.lat.toFixed(4)}&longitude=${l.location.lng.toFixed(4)}&start_date=2023-01-01&end_date=2025-12-31&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration&timezone=Europe%2FMadrid`;
  // The finer-grained archived forecasts first, the reanalysis archive as fallback.
  for (const [host, source] of [
    ["historical-forecast-api.open-meteo.com/v1/forecast", "Open-Meteo historical forecasts"],
    ["archive-api.open-meteo.com/v1/archive", "Open-Meteo archive (ERA5)"],
  ]) {
    try {
      const res = await fetch(`https://${host}?${q}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(40_000) });
      if (!res.ok) continue;
      const j = (await res.json()) as { daily?: Daily };
      if (j.daily?.time?.length) return climateStats(j.daily, "2023–2025", source);
    } catch {
      // try the next service
    }
  }
  return null;
}

export async function computeExtras(l: Listing) {
  const origin = l.location.lat !== null && l.location.lng !== null ? { lat: l.location.lat, lng: l.location.lng } : null;
  const [travel, terrain, climate] = await Promise.all([origin ? computeTravel(origin) : Promise.resolve(null), computeTerrain(l), computeClimate(l)]);
  return { travel, terrain, climate };
}
