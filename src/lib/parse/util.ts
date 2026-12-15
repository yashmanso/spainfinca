/** Small, pure helpers shared by the parsers. Tested in tests/parse.test.ts. */

/**
 * Reads a number written in either English ("10,000.5") or Spanish ("10.000,5") style.
 * A single separator followed by exactly three digits is treated as a thousands separator,
 * because listing pages write areas and prices as whole numbers far more often than decimals.
 */
export function parseNumber(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const s = raw.replace(/[\s  ]/g, "").replace(/[^\d.,-]/g, "");
  if (!/\d/.test(s)) return null;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  let normal: string;
  if (lastDot >= 0 && lastComma >= 0) {
    // Both appear: the later one is the decimal mark.
    normal = lastDot > lastComma ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
  } else {
    const sep = lastDot >= 0 ? "." : lastComma >= 0 ? "," : null;
    if (!sep) normal = s;
    else {
      const parts = s.split(sep);
      const thousands = parts.length > 2 || parts[parts.length - 1].length === 3;
      normal = thousands ? parts.join("") : parts.join(".");
    }
  }
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

/** Distance in km between two points on the earth (haversine). */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** True when the point is inside a generous box around mainland Spain, the Balearics and the Canaries. */
export function plausibleSpain(lat: number, lng: number): boolean {
  return lat > 27 && lat < 44.5 && lng > -18.5 && lng < 4.5;
}

export const clean = (s: string | null | undefined): string | null => {
  if (!s) return null;
  const t = s.replace(/\s+/g, " ").trim();
  return t.length ? t : null;
};

/** Area in m² from a phrase such as "10,000 m²", "1.5 ha" or "2 hectáreas". */
export function parseArea(phrase: string): number | null {
  const ha = phrase.match(/([\d.,]+)\s*(?:ha\b|hect[aá]reas?|hectares?)/i);
  if (ha) {
    const n = parseNumber(ha[1]);
    // Hectares are often written with a decimal ("1,5 ha"), so read a lone separator as a decimal here.
    const dec = Number(ha[1].replace(",", "."));
    const v = /^\d+[.,]\d{1,2}$/.test(ha[1]) ? dec : n;
    return v === null || !Number.isFinite(v) ? null : Math.round(v * 10000);
  }
  const m = phrase.match(/([\d.,]+)\s*(?:m²|m2|sq\.?\s*m|metros?\s*cuadrados?|square\s*met)/i);
  return m ? parseNumber(m[1]) : null;
}

/** A filename-like key for an image address, so the same photo in two sizes counts once. */
export function imageKey(url: string): string {
  const file = url.split("?")[0].split("/").pop() ?? url;
  return file.replace(/\.(jpe?g|webp|png)$/i, "").toLowerCase();
}

export function uniqueImages(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of urls) {
    const k = imageKey(u);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(u);
  }
  return out;
}

/** A safe id fragment from any text. */
export const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

/** Short stable hash (FNV-1a) for ids of sites without a numeric listing id. */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
