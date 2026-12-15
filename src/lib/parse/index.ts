/**
 * Turns a listing page (its HTML and, if available, its visible text) into a ParsedListing.
 * Layers, in priority order: the site-specific parser, JSON-LD, meta tags, then text patterns.
 * The first layer that finds a value wins. Nothing is invented: missing values stay null.
 */
import * as cheerio from "cheerio";
import { emptyFacts, type Facts, type ListingLocation, type ParsedListing } from "@/lib/types";
import { fromJsonLd, fromMeta, fromText, type Partial } from "./generic";
import { fromIdealista, idealistaId, isIdealista } from "./idealista";
import { imageKey, shortHash, slug, uniqueImages } from "./util";

export interface PageInput {
  url: string;
  html: string;
  /** document.body.innerText from the browser. Optional: derived from the HTML when missing. */
  text?: string;
}

const VIEW_TAGS = ["views", "vistas", "view", "terrace", "terraza", "balcony", "balcon"];
const HOUSE_TAGS = ["facade", "fachada", "exterior", "garden", "jardin", "jardín", "patio", "plot"];

export function listingId(url: string): string {
  const ide = idealistaId(url);
  if (ide) return `idealista-${ide}`;
  let host = "site";
  try {
    host = new URL(url).hostname.replace(/^www\./, "").split(".")[0];
  } catch {
    // keep default
  }
  const numeric = url.match(/(\d{5,})/)?.[1];
  return `${slug(host)}-${numeric ?? shortHash(url.split("?")[0])}`;
}

export function sourceName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

/** Drops tracking parameters such as ?origin=alertOneDailyFull so the same listing always has the same address. */
export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    if (isIdealista(url)) return `${u.origin}${u.pathname}`;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|origin|saved|alert|generic|ref|fbclid|gclid)/i.test(k)) u.searchParams.delete(k);
    return u.toString();
  } catch {
    return url;
  }
}

export function parsePage(input: PageInput): ParsedListing {
  const $ = cheerio.load(input.html);
  const text = input.text && input.text.trim().length > 50 ? input.text : $("body").text();

  const layers: Array<[string, Partial]> = [];
  if (isIdealista(input.url)) layers.push(["idealista", fromIdealista($, input.html)]);
  layers.push(["json-ld", fromJsonLd($)], ["meta", fromMeta($)], ["text", fromText(text)]);

  const methods: string[] = [];
  const facts: Facts = emptyFacts();
  const location: ListingLocation = { lat: null, lng: null, precision: "none", address: null, municipality: null, province: null, district: null };
  let title: string | null = null;
  let description: string | null = null;
  let features: string[] = [];
  let images: string[] = [];
  const imageTags: Record<string, string> = {};
  let activeOnSite = true;

  for (const [name, p] of layers) {
    let used = false;
    for (const k of Object.keys(p.facts) as Array<keyof Facts>) {
      const v = p.facts[k];
      if (v !== null && v !== undefined && facts[k] === null) {
        (facts as unknown as Record<string, unknown>)[k] = v;
        used = true;
      }
    }
    for (const k of ["address", "municipality", "province", "district"] as const) {
      const v = p.location[k];
      if (v && !location[k]) {
        location[k] = v;
        used = true;
      }
    }
    if (location.lat === null && typeof p.location.lat === "number" && typeof p.location.lng === "number") {
      location.lat = p.location.lat;
      location.lng = p.location.lng;
      location.precision = p.location.precision ?? (name === "text" ? "approximate" : "exact");
      used = true;
    }
    if (!title && p.title) title = p.title;
    if (!description && p.description) description = p.description;
    if (!features.length && p.features?.length) features = p.features;
    if (p.images?.length) {
      images = images.concat(p.images);
      used = true;
    }
    Object.assign(imageTags, p.imageTags ?? {});
    if (p.activeOnSite === false) activeOnSite = false;
    if (used) methods.push(name);
  }

  images = uniqueImages(images.filter((u) => /^https?:\/\//.test(u) && !/logo|icon|sprite|avatar|placeholder|\.svg/i.test(u)));

  const tagOf = (u: string) => imageTags[u] ?? Object.entries(imageTags).find(([k]) => imageKey(k) === imageKey(u))?.[1];
  const findTag = (tags: string[], exclude: number | null) =>
    images.findIndex((u, i) => i !== exclude && tags.some((t) => tagOf(u)?.includes(t)));
  let house = findTag(HOUSE_TAGS, null);
  let view = findTag(VIEW_TAGS, house);
  // Without tags, the first photo is usually the main exterior shot, so it becomes the house photo.
  if (house < 0) house = images.length ? 0 : -1;
  if (view < 0) view = images.length > 1 ? (house === 0 ? 1 : 0) : -1;

  const warnings: string[] = [];
  if (facts.price === null) warnings.push("No price found.");
  if (location.lat === null) warnings.push("No map position found. The town will be looked up on the map instead.");
  if (facts.plotArea === null) warnings.push("No plot (land) size found.");
  if (facts.builtArea === null) warnings.push("No built size found.");
  if (images.length === 0) warnings.push("No photos found.");
  if (!activeOnSite) warnings.push("The page says this listing is no longer advertised.");

  if (!location.municipality && location.address) location.municipality = location.address.split(",").pop()?.trim() ?? null;
  if (facts.pricePerM2 === null && facts.price && facts.builtArea) facts.pricePerM2 = Math.round(facts.price / facts.builtArea);

  const url = canonicalUrl(input.url);
  return {
    id: listingId(url),
    source: sourceName(url),
    url,
    title: title ?? "Untitled listing",
    activeOnSite,
    facts,
    location,
    features,
    description,
    images,
    suggested: { view: view >= 0 ? view : null, house: house >= 0 ? house : null },
    methods,
    warnings,
  };
}
