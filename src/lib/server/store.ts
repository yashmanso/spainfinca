/**
 * File storage for listings. Server only.
 *
 * data/listings/<id>.json        one file per listing (committed to GitHub)
 * data/photos/<id>/<role>.jpg    the two chosen photos, resized (committed)
 * data/snapshots/<id>/<date>.html.gz  the raw page at each import, so the parser can be improved and re-run later (committed)
 * data/.pending/<token>.json     imports waiting for your review (not committed)
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { HistoryEntry, Listing, ListingPhoto, ParsedListing } from "@/lib/types";

export const DATA = path.join(process.cwd(), "data");
const LISTINGS = path.join(DATA, "listings");
const PHOTOS = path.join(DATA, "photos");
const SNAPSHOTS = path.join(DATA, "snapshots");
const PENDING = path.join(DATA, ".pending");

/** Ids come from URLs, so they are checked before they touch the file system. */
export const validId = (id: string) => /^[a-z0-9][a-z0-9-]{1,80}$/.test(id);

function assertId(id: string) {
  if (!validId(id)) throw new Error(`Invalid listing id: ${id}`);
}

export async function listListings(): Promise<Listing[]> {
  if (!existsSync(LISTINGS)) return [];
  const files = (await readdir(LISTINGS)).filter((f) => f.endsWith(".json"));
  const all = await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(LISTINGS, f), "utf8")) as Listing));
  return all.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export async function getListing(id: string): Promise<Listing | null> {
  assertId(id);
  const f = path.join(LISTINGS, `${id}.json`);
  return existsSync(f) ? (JSON.parse(await readFile(f, "utf8")) as Listing) : null;
}

export async function writeListing(l: Listing): Promise<void> {
  assertId(l.id);
  await mkdir(LISTINGS, { recursive: true });
  // Stable key order and 2-space indent keep GitHub diffs small and readable.
  await writeFile(path.join(LISTINGS, `${l.id}.json`), JSON.stringify(l, null, 2) + "\n");
}

/** Deletes the listing file, its photos and its snapshots. */
export async function deleteListing(id: string): Promise<void> {
  assertId(id);
  await rm(path.join(LISTINGS, `${id}.json`), { force: true });
  await rm(path.join(PHOTOS, id), { recursive: true, force: true });
  await rm(path.join(SNAPSHOTS, id), { recursive: true, force: true });
}

export async function saveSnapshot(id: string, html: string): Promise<void> {
  assertId(id);
  const dir = path.join(SNAPSHOTS, id);
  await mkdir(dir, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  await writeFile(path.join(dir, `${stamp}.html.gz`), gzipSync(html, { level: 9 }));
}

/** The newest saved copy of a listing's page, or null when there is none. */
export async function latestSnapshot(id: string): Promise<string | null> {
  assertId(id);
  const dir = path.join(SNAPSHOTS, id);
  if (!existsSync(dir)) return null;
  const files = (await readdir(dir)).filter((f) => f.endsWith(".html.gz")).sort();
  if (!files.length) return null;
  const { gunzipSync } = await import("node:zlib");
  return gunzipSync(await readFile(path.join(dir, files[files.length - 1]))).toString("utf8");
}

export interface PendingImport {
  token: string;
  createdAt: string;
  parsed: ParsedListing;
  html: string;
}

export async function savePending(parsed: ParsedListing, html: string): Promise<string> {
  await mkdir(PENDING, { recursive: true });
  const token = randomUUID();
  const p: PendingImport = { token, createdAt: new Date().toISOString(), parsed, html };
  await writeFile(path.join(PENDING, `${token}.json`), JSON.stringify(p));
  return token;
}

export async function getPending(token: string): Promise<PendingImport | null> {
  if (!/^[0-9a-f-]{36}$/.test(token)) return null;
  const f = path.join(PENDING, `${token}.json`);
  return existsSync(f) ? (JSON.parse(await readFile(f, "utf8")) as PendingImport) : null;
}

export async function dropPending(token: string): Promise<void> {
  if (/^[0-9a-f-]{36}$/.test(token)) await rm(path.join(PENDING, `${token}.json`), { force: true });
}

/** Downloads one photo, shrinks it to at most 1280 px wide and saves it as JPEG. Returns the file path relative to data/photos, or null. */
export async function downloadPhoto(id: string, role: ListingPhoto["role"], url: string, referer: string): Promise<string | null> {
  assertId(id);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        Referer: referer,
        Accept: "image/avif,image/webp,image/jpeg,*/*",
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const sharp = (await import("sharp")).default;
    const jpg = await sharp(buf).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
    const dir = path.join(PHOTOS, id);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${role}.jpg`), jpg);
    return `${id}/${role}.jpg`;
  } catch {
    return null;
  }
}

export async function readPhoto(rel: string): Promise<Buffer | null> {
  const full = path.normalize(path.join(PHOTOS, rel));
  if (!full.startsWith(PHOTOS + path.sep) || !existsSync(full)) return null;
  return readFile(full);
}

/** Fields compared when a listing is imported again. Changes go into the listing's history. */
const TRACKED: Array<[string, (l: ParsedListing | Listing) => unknown]> = [
  ["price", (l) => l.facts.price],
  ["builtArea", (l) => l.facts.builtArea],
  ["plotArea", (l) => l.facts.plotArea],
  ["bedrooms", (l) => l.facts.bedrooms],
  ["bathrooms", (l) => l.facts.bathrooms],
  ["condition", (l) => l.facts.condition],
  ["energyCertificate", (l) => l.facts.energyCertificate],
  ["title", (l) => l.title],
  ["description", (l) => l.description],
  ["activeOnSite", (l) => l.activeOnSite],
  ["features", (l) => l.features.join(" | ")],
  ["pricePerM2", (l) => l.facts.pricePerM2 ?? null],
  ["propertyType", (l) => l.facts.propertyType],
  ["town", (l) => l.location.municipality],
  ["province", (l) => l.location.province],
];

export function diffListing(old: Listing, next: ParsedListing): HistoryEntry["changes"] {
  const changes: HistoryEntry["changes"] = {};
  for (const [k, get] of TRACKED) {
    const a = get(old);
    const b = get(next);
    // A value the new page lacks is not a change (the parser may simply have missed it).
    if (b === null || b === undefined || b === "") continue;
    if (JSON.stringify(a) !== JSON.stringify(b)) changes[k] = [a, b];
  }
  return changes;
}

// ---- Market snapshots (decision D020): data/market/<areaKey>/<date>.json and the raw page as <date>-<n>.html.gz ----

const MARKET = path.join(DATA, "market");
const validAreaKey = (k: string) => /^[a-z0-9,_-]{1,120}$/i.test(k);

/** Saves one search page. Results from more pages of the same search on the same day are merged. */
export async function saveMarketSnapshot(s: import("@/lib/types").MarketSnapshot, html: string): Promise<import("@/lib/types").MarketSnapshot> {
  if (!validAreaKey(s.areaKey)) throw new Error(`Invalid area: ${s.areaKey}`);
  const dir = path.join(MARKET, s.areaKey);
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${s.date}.json`);
  let merged = s;
  if (existsSync(file)) {
    const old = JSON.parse(await readFile(file, "utf8")) as import("@/lib/types").MarketSnapshot;
    const byId = new Map(old.items.map((i) => [i.id, i]));
    for (const i of s.items) byId.set(i.id, i);
    merged = { ...old, totalResults: s.totalResults ?? old.totalResults, items: [...byId.values()] };
  }
  await writeFile(file, JSON.stringify(merged, null, 2) + "\n");
  const n = (await readdir(dir)).filter((f) => f.startsWith(s.date) && f.endsWith(".html.gz")).length + 1;
  await writeFile(path.join(dir, `${s.date}-${n}.html.gz`), gzipSync(html, { level: 9 }));
  return merged;
}

export async function listMarket(): Promise<Array<import("@/lib/types").MarketSnapshot>> {
  if (!existsSync(MARKET)) return [];
  const out: Array<import("@/lib/types").MarketSnapshot> = [];
  for (const area of await readdir(MARKET)) {
    const dir = path.join(MARKET, area);
    if (!validAreaKey(area) || !existsSync(dir)) continue;
    for (const f of (await readdir(dir)).filter((x) => x.endsWith(".json"))) out.push(JSON.parse(await readFile(path.join(dir, f), "utf8")));
  }
  return out;
}

export async function deleteMarketArea(areaKey: string): Promise<void> {
  if (!validAreaKey(areaKey)) throw new Error(`Invalid area: ${areaKey}`);
  await rm(path.join(MARKET, areaKey), { recursive: true, force: true });
}
