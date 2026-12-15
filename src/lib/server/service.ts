/** Saving a reviewed import: merges with an existing listing, records changes, downloads the chosen photos. */
import type { Listing, ListingPhoto, ParsedListing } from "@/lib/types";
import { diffListing, downloadPhoto, getListing, saveSnapshot, writeListing } from "./store";
import { geocodeTown } from "./nearby";

export interface SaveRequest {
  parsed: ParsedListing;
  /** Indexes into parsed.images, or null for no photo. */
  view: number | null;
  house: number | null;
}

export async function saveImport(req: SaveRequest, html: string | null): Promise<{ listing: Listing; created: boolean; changes: number }> {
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
        ? [...old.history, { date: now, kind: p.activeOnSite ? "updated" : "removed-from-site", changes: diff }]
        : old.history,
    };
  } else {
    listing = { ...base, addedAt: now, updatedAt: now, nearby: null, history: [{ date: now, kind: "added", changes: {} }], notes: "", verdict: "new", rating: null };
  }
  await writeListing(listing);
  if (html) await saveSnapshot(p.id, html);
  return { listing, created: !old, changes };
}
