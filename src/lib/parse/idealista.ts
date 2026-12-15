/**
 * Idealista-specific parsing. It reads the page layout idealista used when this was written
 * (class names such as info-data-price, details-property_features and header-map-list) and
 * the data idealista puts in its page scripts (coordinates and the photo gallery with tags).
 * If idealista changes its layout, the generic parsers still run, and the review form shows what is missing.
 */
import type { CheerioAPI } from "cheerio";
import type { Partial } from "./generic";
import { clean, parseArea, parseNumber, plausibleSpain } from "./util";

export const isIdealista = (url: string) => /(^|\.)idealista\.(com|pt|it)/i.test(safeHost(url));

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export function idealistaId(url: string): string | null {
  return url.match(/\/inmueble\/(\d+)/)?.[1] ?? null;
}

/** Idealista serves several sizes of each photo. This picks the large detail version. */
export function idealistaLargeImage(url: string): string {
  return url.replace(/\/blur\/[A-Z_-]+\/\d+\//, "/blur/WEB_DETAIL_TOP-XL-L/0/").replace(/^\/\//, "https://");
}

export function fromIdealista($: CheerioAPI, html: string): Partial {
  const out: Partial = { facts: {}, location: {} };

  out.title = clean($(".main-info__title-main").first().text()) ?? clean($("h1").first().text());
  const minor = clean($(".main-info__title-minor").first().text());

  const priceText = $(".info-data-price").first().text() || $(".price-features__container .price").first().text();
  out.facts.price = parseNumber(priceText);
  // After a price cut idealista shows the earlier price and the drop: "399,000 €  410,000 €  3%" (seen on a real page).
  out.facts.previousPrice = parseNumber($(".info-data .pricedown_price").first().text());
  // Idealista states the price per built m² next to the price ("1,588 €/m²").
  out.facts.pricePerM2 = parseNumber($(".info-data-price-by-area").first().text()) ?? parseNumber($(".squaredmeterprice span").last().text());

  // "Basic features", "Building", "Equipment" lists.
  const features: string[] = [];
  $(".details-property_features li, .details-property-feature-one li, .details-property-feature-two li, .details-property-feature-three li").each((_, el) => {
    const t = clean($(el).text());
    if (t && !features.includes(t)) features.push(t);
  });
  out.features = features;
  // The first feature line is the property type ("Cortijo", "Detached house", "Country house").
  if (features[0] && !/\d/.test(features[0]) && features[0].length < 40) out.facts.propertyType = features[0];

  for (const f of features) {
    const low = f.toLowerCase();
    if (/(plot|parcela|terreno)/.test(low)) out.facts.plotArea ??= parseArea(f);
    else if (/(built|construidos)/.test(low) && /m²|m2/.test(low)) out.facts.builtArea ??= parseArea(f);
    else if (/(bedroom|habitaci|dormitor)/.test(low)) out.facts.bedrooms ??= parseNumber(f);
    else if (/(bathroom|baño)/.test(low)) out.facts.bathrooms ??= parseNumber(f);
    else if (/(built in|construido en)/.test(low)) out.facts.yearBuilt ??= parseNumber(f.match(/\d{4}/)?.[0]);
    if (/(second hand|segunda mano|renovat|reformar|new development|obra nueva|good condition|buen estado)/.test(low)) out.facts.condition ??= f;
  }

  // Energy certificate: a class letter in an icon class such as "icon-energy-c-e", or the text of the row.
  const energyIcon = $('[class*="icon-energy-c-"]').first().attr("class")?.match(/icon-energy-c-([a-g])/i)?.[1];
  const energyRow = features.find((f) => /energy|energétic|consumo|emisiones|certificado/i.test(f));
  out.facts.energyCertificate = energyIcon ? energyIcon.toUpperCase() : energyRow ?? null;

  // Short facts row under the price ("180 m²", "4 bed.").
  $(".info-features > span").each((_, el) => {
    const t = clean($(el).text()) ?? "";
    if (/m²|m2/.test(t)) out.facts.builtArea ??= parseArea(t);
    else if (/bed|hab/i.test(t)) out.facts.bedrooms ??= parseNumber(t);
  });

  out.description =
    clean($(".adCommentsLanguage p").first().text()) ?? clean($(".comment p").first().text()) ?? clean($(".comment").first().text());

  // Address lines in the map header. Checked on real pages (December 2026):
  // the last line is always "District, Province", e.g. "Costa del Sol Oriental - Axarquía, Malaga".
  // With an exact address the lines are street, town, "District, Province".
  // With a hidden address there is only the last line, and the line under the title repeats it,
  // so the town is taken from the title ("Cortijo for sale in Macharaviaya").
  const mapLines = $("#headerMap li, .header-map-list").map((_, el) => clean($(el).text())).get().filter(Boolean) as string[];
  const last = mapLines[mapLines.length - 1] ?? null;
  if (last) {
    const comma = last.lastIndexOf(",");
    out.location.province = comma > 0 ? clean(last.slice(comma + 1)) : null;
    out.location.district = comma > 0 ? clean(last.slice(0, comma)) : last;
  }
  const fromTitle = out.title?.match(/\b(?:in|en)\s+([^,]+?)\s*$/i)?.[1] ?? null;
  const minorIsTown = minor && minor !== last;
  if (mapLines.length >= 3) {
    out.location.address = mapLines[0];
    out.location.municipality = minorIsTown ? minor : mapLines[mapLines.length - 2];
  } else {
    out.location.municipality = minorIsTown ? minor : fromTitle;
    out.location.address = null;
  }

  // Coordinates from the page scripts.
  const lat = html.match(/latitude["']?\s*[:=]\s*["']?(-?\d{1,2}\.\d+)/i)?.[1];
  const lng = html.match(/longitude["']?\s*[:=]\s*["']?(-?\d{1,2}\.\d+)/i)?.[1];
  if (lat && lng && plausibleSpain(Number(lat), Number(lng))) {
    out.location.lat = Number(lat);
    out.location.lng = Number(lng);
  } else {
    const center = html.match(/center=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,2}\.\d+)/i);
    if (center && plausibleSpain(Number(center[1]), Number(center[2]))) {
      out.location.lat = Number(center[1]);
      out.location.lng = Number(center[2]);
    }
  }
  if (out.location.lat !== undefined) {
    const approx = /approximat|aproximad|isApproximated["']?\s*[:=]\s*true|showAddress["']?\s*[:=]\s*false/i.test(html);
    out.location.precision = approx ? "approximate" : "exact";
  }

  // Photo gallery with tags such as "views", "facade", "garden".
  const imageTags: Record<string, string> = {};
  const images: string[] = [];
  const gallery = /imageDataService["']?\s*:\s*["']([^"']+)["'][^{}]*?tag["']?\s*:\s*["']([^"']*)["']/g;
  for (const m of html.matchAll(gallery)) {
    const url = idealistaLargeImage(m[1].replace(/\\u002F/g, "/").replace(/\\\//g, "/"));
    images.push(url);
    if (m[2]) imageTags[url] = m[2].toLowerCase();
  }
  // Any other idealista photo address on the page (some layouts put them only in img tags).
  for (const m of html.matchAll(/(?:https?:)?\/\/img\d*\.idealista\.com\/blur\/[^"'\s)]+?\.(?:jpe?g|webp)/gi)) {
    images.push(idealistaLargeImage(m[0]));
  }
  out.images = images;
  out.imageTags = imageTags;

  if (/(no longer published|ya no está publicado|anuncio desactivado|this ad has been deactivated|deactivated-detail)/i.test(html)) {
    out.activeOnSite = false;
  }
  return out;
}
