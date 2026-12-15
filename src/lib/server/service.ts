/** Saving a reviewed import: merges with an existing listing, records changes, downloads the chosen photos. */
import type { Listing, ListingPhoto, ParsedListing } from "@/lib/types";
import { diffListing, downloadPhoto, getListing, latestSnapshot, saveSnapshot, writeListing } from "./store";
import { fetchPage } from "./fetch-page";
import { parsePage } from "@/lib/parse";
import { isIdealista } from "@/lib/parse/idealista";
import { geocodeTown } from "./nearby";

export interface SaveRequest {
  parsed: ParsedListing;
  /** Indexes into parsed.images, or null for no photo. */
  view: number | null;
  house: number | null;
}

export async function saveImport(
  req: SaveRequest,
  html: string | null,
  kind: "updated" | "reparsed" = "updated",
): Promise<{ listing: Listing; created: boolean; changes: number }> {
  const p = req.parsed;
  const now = new Date().toISOString();
  const old = await getListing(p.id);

  // A listing without a position is placed at its town centre, and marked as such.
  const location = { ...p.location };
  if (location.lat === null || location.lng === null) {
    const moved = old?.location.lat != null ? old.location : null;
    const town = moved ? null : await geocodeTown(location.municipality, location.province);
    if (moved) Object.assign(location, { lat: moved.lat, lng: moved.lng, precision: moved.precision });
    else if (town) Object.assign(location, { lat: town.lat, lng: town.lng, precision: "town" as const });
  }

  const photos: ListingPhoto[] = [];
  for (const role of ["view", "house"] as const) {
    const idx = req[role];
    if (idx === null || !p.images[idx]) continue;
    const url = p.images[idx];
    const prev = old?.photos.find((x) => x.role === role);
    const file = prev && prev.sourceUrl === url && prev.file ? prev.file : await downloadPhoto(p.id, role, url, p.url);
    photos.push({ role, sourceUrl: url, file });
  }

  const base = {
    id: p.id,
    source: p.source,
    url: p.url,
    title: p.title,
    activeOnSite: p.activeOnSite,
    facts: p.facts,
    location,
    features: p.features,
    description: p.description,
    images: p.images,
    photos,
  };

  let listing: Listing;
  let changes = 0;
  if (old) {
    const diff = diffListing(old, p);
    changes = Object.keys(diff).length;
    const moved = old.location.lat !== location.lat || old.location.lng !== location.lng;
    listing = {
      ...old,
      ...base,
      // Keep values the new page lacks rather than wiping them.
      facts: Object.fromEntries(Object.entries(p.facts).map(([k, v]) => [k, v ?? (old.facts as unknown as Record<string, unknown>)[k]])) as unknown as Listing["facts"],
      description: p.description ?? old.description,
      features: p.features.length ? p.features : old.features,
      images: p.images.length ? p.images : old.images,
      photos: photos.length ? photos : old.photos,
      updatedAt: now,
      nearby: moved ? null : old.nearby,
      history: changes
        ? [...old.history, { date: now, kind: !p.activeOnSite ? "removed-from-site" : kind, changes: diff }]
        : old.history,
    };
  } else {
    listing = { ...base, addedAt: now, updatedAt: now, nearby: null, history: [{ date: now, kind: "added", changes: {} }], notes: "", verdict: "new", rating: null };
  }
  await writeListing(listing);
  if (html) await saveSnapshot(p.id, html);
  return { listing, created: !old, changes };
}

export interface RefreshResult {
  /** "fetched": the live page was downloaded. "reparsed": the saved copy was read again with the current parser. */
  mode: "fetched" | "reparsed";
  changes: number;
  /** Why the live page could not be downloaded, when mode is "reparsed". */
  blockedReason?: string;
  listing: Listing;
}

/**
 * The Update button (decision D016). For idealista it reads the newest saved copy again with the current parser,
 * which fills fields an older parser missed. Other sites are downloaded live first, with the saved copy as fallback.
 * Your notes, verdict, rating and photo choices are kept.
 */
export async function refreshListing(id: string): Promise<RefreshResult | null> {
  const old = await getListing(id);
  if (!old) return null;
  // Idealista's terms forbid automated downloads (decision D002), so its pages are never fetched by the app.
  const live = isIdealista(old.url)
    ? ({ ok: false, reason: "idealista only allows pages opened in your own browser" } as const)
    : await fetchPage(old.url);
  let html: string | null;
  let mode: RefreshResult["mode"];
  if (live.ok) {
    html = live.html;
    mode = "fetched";
  } else {
    html = await latestSnapshot(id);
    mode = "reparsed";
    if (!html) throw new Error(`No saved copy of this page exists, and ${live.reason}. Open the listing and use the bookmark.`);
  }
  const parsed = parsePage({ url: old.url, html });
  // Keep the photos you chose when they are still on the page.
  const idx = (role: "view" | "house") => {
    const src = old.photos.find((x) => x.role === role)?.sourceUrl;
    const i = src ? parsed.images.indexOf(src) : -1;
    return i >= 0 ? i : null;
  };
  // A position you corrected by hand wins over the page.
  if (old.location.lat !== null) parsed.location = { ...parsed.location, lat: old.location.lat, lng: old.location.lng, precision: old.location.precision };
  const keepPhotos = old.photos.every((ph) => parsed.images.includes(ph.sourceUrl));
  const result = await saveImport({ parsed, view: idx("view"), house: idx("house") }, mode === "fetched" ? html : null, mode === "fetched" ? "updated" : "reparsed");
  if (!keepPhotos && old.photos.length) {
    // The page no longer lists a chosen photo. Keep the saved copies instead of losing them.
    result.listing.photos = old.photos;
    await writeListing(result.listing);
  }
  return { mode, changes: result.changes, blockedReason: live.ok ? undefined : live.reason, listing: result.listing };
}

/**
 * "Check all on idealista" (decision D021): a house you already saved is updated without the review form.
 * Your photo choices, notes, verdict and hand-corrected position are kept. Returns null for a house not saved yet,
 * which then goes to the normal review form.
 */
export async function quickUpdate(parsed: import("@/lib/types").ParsedListing, html: string) {
  const old = await getListing(parsed.id);
  if (!old) return null;
  const idx = (role: "view" | "house") => {
    const src = old.photos.find((x) => x.role === role)?.sourceUrl;
    const i = src ? parsed.images.indexOf(src) : -1;
    return i >= 0 ? i : null;
  };
  if (old.location.lat !== null) parsed.location = { ...parsed.location, lat: old.location.lat, lng: old.location.lng, precision: old.location.precision };
  const r = await saveImport({ parsed, view: idx("view"), house: idx("house") }, html, "updated");
  if (old.photos.length && !old.photos.every((ph) => parsed.images.includes(ph.sourceUrl))) {
    r.listing.photos = old.photos;
    await writeListing(r.listing);
  }
  return { id: parsed.id, changes: r.changes, price: r.listing.facts.price, active: r.listing.activeOnSite };
}
