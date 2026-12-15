/**
 * Parsers that work on any property website: structured data (JSON-LD, OpenGraph, geo meta tags)
 * and text patterns in English and Spanish. Each returns only what it found.
 */
import type { CheerioAPI } from "cheerio";
import type { Facts, ListingLocation } from "@/lib/types";
import { clean, parseArea, parseNumber, plausibleSpain } from "./util";

export interface Partial {
  title?: string | null;
  facts: Partial_<Facts>;
  location: Partial_<ListingLocation>;
  features?: string[];
  description?: string | null;
  images?: string[];
  imageTags?: Record<string, string>;
  activeOnSite?: boolean;
}
type Partial_<T> = { [K in keyof T]?: T[K] | null };

const empty = (): Partial => ({ facts: {}, location: {} });

/** Walks every JSON-LD block and collects values typical for real estate schema types. */
export function fromJsonLd($: CheerioAPI): Partial {
  const out = empty();
  const nodes: Record<string, unknown>[] = [];
  const visit = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(visit);
    else if (x && typeof x === "object") {
      nodes.push(x as Record<string, unknown>);
      for (const v of Object.values(x)) if (v && typeof v === "object") visit(v);
    }
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      visit(JSON.parse($(el).text()));
    } catch {
      // Broken JSON-LD is common. Skip it.
    }
  });
  const images: string[] = [];
  for (const n of nodes) {
    const geo = n.geo as Record<string, unknown> | undefined;
    const lat = parseNumber(String(n.latitude ?? geo?.latitude ?? ""));
    const lng = Number(String(n.longitude ?? geo?.longitude ?? "").replace(",", "."));
    if (lat !== null && Number.isFinite(lng) && plausibleSpain(lat, lng)) {
      out.location.lat ??= lat;
      out.location.lng ??= lng;
    }
    if (typeof n.price === "number" || typeof n.price === "string") out.facts.price ??= parseNumber(String(n.price));
    const fs = n.floorSize as Record<string, unknown> | undefined;
    if (fs?.value) out.facts.builtArea ??= parseNumber(String(fs.value));
    if (n.numberOfRooms) out.facts.bedrooms ??= parseNumber(String(n.numberOfRooms));
    if (n.numberOfBedrooms) out.facts.bedrooms = parseNumber(String(n.numberOfBedrooms));
    if (n.numberOfBathroomsTotal) out.facts.bathrooms ??= parseNumber(String(n.numberOfBathroomsTotal));
    const addr = n.address as Record<string, unknown> | undefined;
    if (addr && typeof addr === "object") {
      out.location.municipality ??= clean(String(addr.addressLocality ?? "")) ;
      out.location.province ??= clean(String(addr.addressRegion ?? ""));
      out.location.address ??= clean(String(addr.streetAddress ?? ""));
    }
    const img = n.image;
    if (typeof img === "string") images.push(img);
    else if (Array.isArray(img)) for (const i of img) if (typeof i === "string") images.push(i);
    if (typeof n.description === "string") out.description ??= clean(n.description);
    if (typeof n.name === "string" && /Residence|House|Product|Offer|Accommodation|RealEstate/i.test(String(n["@type"]))) out.title ??= clean(n.name);
  }
  if (images.length) out.images = images;
  return out;
}

/** OpenGraph and geo meta tags. */
export function fromMeta($: CheerioAPI): Partial {
  const out = empty();
  const meta = (k: string) => $(`meta[property="${k}"], meta[name="${k}"]`).attr("content") ?? null;
  out.title = clean(meta("og:title")) ?? clean($("title").first().text());
  out.description = clean(meta("og:description")) ?? clean(meta("description"));
  const imgs = $('meta[property="og:image"]').map((_, el) => $(el).attr("content") ?? "").get().filter(Boolean);
  if (imgs.length) out.images = imgs;
  const lat = parseNumber(meta("place:location:latitude") ?? meta("og:latitude"));
  const lng = Number((meta("place:location:longitude") ?? meta("og:longitude") ?? "").replace(",", "."));
  const pos = meta("geo.position") ?? meta("ICBM");
  if (lat !== null && Number.isFinite(lng) && plausibleSpain(lat, lng)) {
    out.location.lat = lat;
    out.location.lng = lng;
  } else if (pos) {
    const [a, b] = pos.split(/[;,]/).map((x) => Number(x.trim()));
    if (plausibleSpain(a, b)) {
      out.location.lat = a;
      out.location.lng = b;
    }
  }
  const price = meta("product:price:amount") ?? meta("og:price:amount");
  if (price) out.facts.price = parseNumber(price);
  return out;
}

/** Patterns in the visible text. Used last, because text is the least precise source. */
export function fromText(text: string): Partial {
  const out = empty();
  const t = text.replace(/ /g, " ");

  const price =
    t.match(/(?:€|EUR)\s?([\d][\d.,\s]{3,12}\d)/) ?? t.match(/([\d][\d.,]{3,12}\d)\s?(?:€|EUR|euros?)\b/i);
  if (price) {
    const n = parseNumber(price[1]);
    if (n !== null && n >= 5000) out.facts.price = n;
  }

  const plot = t.match(
    /(?:plot|land|parcela|terreno|finca de|solar|grounds)[^\n\d]{0,25}([\d.,]+\s*(?:m²|m2|ha\b|hect[aá]reas?|hectares?|metros))/i,
  ) ?? t.match(/([\d.,]+\s*(?:m²|m2|ha\b|hect[aá]reas?|hectares?))\s*(?:of\s+)?(?:plot|land|parcela|de parcela|de terreno|terreno)/i);
  if (plot) out.facts.plotArea = parseArea(plot[1]);

  const built =
    t.match(/([\d.,]+)\s*(?:m²|m2)\s*(?:built|construidos|constructed|living|útiles|utiles)/i) ??
    t.match(/(?:built|construidos|living area|superficie construida)[^\n\d]{0,20}([\d.,]+)\s*(?:m²|m2)/i);
  if (built) out.facts.builtArea = parseNumber(built[1]);

  const beds = t.match(/(\d{1,2})\s*(?:bed(?:room)?s?\b|bed\.|dormitorios?|habitaciones?|hab\.)/i);
  if (beds) out.facts.bedrooms = Number(beds[1]);
  const baths = t.match(/(\d{1,2})\s*(?:bath(?:room)?s?\b|baños?|wc\b|aseos?)/i);
  if (baths) out.facts.bathrooms = Number(baths[1]);

  const year = t.match(/(?:built in|construido en|año de construcción|year built)[^\d]{0,5}(1[5-9]\d\d|20\d\d)/i);
  if (year) out.facts.yearBuilt = Number(year[1]);

  const cond = t.match(
    /(second[- ]hand\/?[^\n.]{0,30}|needs renovat\w*|to (?:be )?renovat\w*|new (?:build|development)|a reformar|para reformar|buen estado|obra nueva|en ruinas?|ruin\b)/i,
  );
  if (cond) out.facts.condition = clean(cond[1]);

  const lat = t.match(/["']?lat(?:itude)?["']?\s*[:=]\s*["']?(-?\d{1,2}\.\d{3,})/i);
  const lng = t.match(/["']?(?:lng|lon|longitude)["']?\s*[:=]\s*["']?(-?\d{1,2}\.\d{3,})/i);
  if (lat && lng && plausibleSpain(Number(lat[1]), Number(lng[1]))) {
    out.location.lat = Number(lat[1]);
    out.location.lng = Number(lng[1]);
  }
  if (/no longer (?:published|available|advertised)|ya no está publicado|anuncio (?:ya )?no (?:está )?disponible|este anuncio ha sido (?:dado de baja|retirado)/i.test(t)) {
    out.activeOnSite = false;
  }
  return out;
}
