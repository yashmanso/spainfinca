/**
 * The shape of one saved listing. Each listing is one file: data/listings/<id>.json.
 * Every field the parser could not find is null, never a guess.
 */

/** How exact the map position is. Idealista often hides the exact address and shows an area instead. */
export type LocationPrecision = "exact" | "approximate" | "town" | "none";

export interface ListingLocation {
  lat: number | null;
  lng: number | null;
  precision: LocationPrecision;
  /** District (comarca), such as "Costa del Sol Oriental - Axarquía". Optional because older files lack it. */
  district?: string | null;
  /** Free text such as "Calle Real, Órgiva". */
  address: string | null;
  municipality: string | null;
  province: string | null;
}

export interface ListingPhoto {
  /** Role chosen for the card: the view from the house, and the house seen from a distance. */
  role: "view" | "house";
  /** The original image address on the listing site. */
  sourceUrl: string;
  /** Path inside data/photos when a local copy was saved, otherwise null (the app then shows the remote image). */
  file: string | null;
}

export interface Facts {
  price: number | null;
  /** Built area in m². */
  builtArea: number | null;
  /** Plot or land area in m². */
  plotArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  propertyType: string | null;
  /** For example "Second hand, needs renovating". */
  condition: string | null;
  energyCertificate: string | null;
  yearBuilt: number | null;
  /** Price per built m² as the listing site states it. Older files lack it, so it is optional. */
  pricePerM2?: number | null;
  /** The earlier price idealista shows next to a price cut ("410,000 €  3%"). Optional because older files lack it. */
  previousPrice?: number | null;
}

export interface Place {
  name: string;
  lat: number;
  lng: number;
  /** Straight-line distance in km. */
  km: number;
  /** Estimated driving time in minutes, null if the routing service did not answer. */
  driveMin: number | null;
  driveKm: number | null;
}

export type PlaceCategory = "supermarket" | "kindergarten" | "school" | "internationalSchool";

export interface Nearby {
  computedAt: string;
  /** Precision of the point the distances were measured from. */
  from: LocationPrecision;
  places: Record<PlaceCategory, Place[]>;
  error?: string;
}

export interface HistoryEntry {
  date: string;
  kind: "added" | "updated" | "removed-from-site" | "edited" | "reparsed";
  /** Field name to [old, new]. */
  changes: Record<string, [unknown, unknown]>;
}

export type Verdict = "new" | "interested" | "visit" | "rejected" | "favourite";

export interface Listing {
  id: string;
  source: string;
  url: string;
  title: string;
  addedAt: string;
  updatedAt: string;
  /** False once the listing page says the property is no longer advertised. */
  activeOnSite: boolean;
  facts: Facts;
  location: ListingLocation;
  /** Every feature line the page lists (heating, pool, terrace, water, ...). */
  features: string[];
  description: string | null;
  /** Every image address found on the page. Only the two chosen photos are copied into the repo. */
  images: string[];
  photos: ListingPhoto[];
  nearby: Nearby | null;
  history: HistoryEntry[];
  /** Your own fields. Updates from the site never overwrite them. */
  notes: string;
  verdict: Verdict;
  rating: number | null;
  /** Your due-diligence checks, by item id (decision D028). Optional because older files lack it. */
  checklist?: Record<string, CheckEntry>;
  /** Your own cost inputs for the true cost (decision D028). */
  costs?: CostInputs;
  /** Driving times to hospitals, beaches and airports (decision D028). */
  travel?: Travel | null;
  /** Elevation, slope and which way the land faces (decision D028). */
  terrain?: Terrain | null;
  /** Weather of recent years at the house (decision D028). */
  climate?: Climate | null;
  /** Your visits: date and impressions (decision D028). */
  visits?: VisitEntry[];
}

export type CheckStatus = "todo" | "ok" | "problem" | "na";
export interface CheckEntry {
  status: CheckStatus;
  note: string;
  /** Date you checked it, YYYY-MM-DD. */
  date: string | null;
}

export interface CostInputs {
  /** Renovation you expect to spend, €. */
  renovation: number | null;
  /** Yearly property tax (IBI), € per year. Null means the typical value from the guide. */
  ibi: number | null;
  /** Yearly home insurance, €. Null means typical. */
  insurance: number | null;
  /** Yearly maintenance, €. Null means 1% of the price. */
  maintenance: number | null;
}

export interface TravelItem {
  id: string;
  label: { en: string; fa: string };
  name: string;
  km: number;
  driveMin: number | null;
}
export interface Travel {
  computedAt: string;
  items: TravelItem[];
  error?: string;
}

export interface Terrain {
  computedAt: string;
  elevation: number;
  /** Average slope around the point, in percent. */
  slopePct: number;
  /** Which way the ground faces: N, NE, E, SE, S, SW, W, NW, or "flat". */
  aspect: string;
  /** Precision of the point it was measured at. */
  from: LocationPrecision;
}

export interface Climate {
  computedAt: string;
  /** Years the averages cover, for example "2023–2025". */
  period: string;
  source: string;
  julyMax: number;
  januaryMin: number;
  hotDays: number;
  frostDays: number;
  rainMm: number;
  sunHours: number;
  /** Average monthly high and low, January first. */
  monthly: Array<{ max: number; min: number; rain: number }>;
}

export interface VisitEntry {
  date: string;
  text: string;
}

/** What the parser returns before you review and save it. */
export interface ParsedListing {
  id: string;
  source: string;
  url: string;
  title: string;
  activeOnSite: boolean;
  facts: Facts;
  location: ListingLocation;
  features: string[];
  description: string | null;
  images: string[];
  /** Index into images for the suggested view photo and house photo. */
  suggested: { view: number | null; house: number | null };
  /** Which parsing methods found something, so a weak parse is visible. */
  methods: string[];
  warnings: string[];
}

export const emptyFacts = (): Facts => ({
  price: null,
  builtArea: null,
  plotArea: null,
  bedrooms: null,
  bathrooms: null,
  propertyType: null,
  condition: null,
  energyCertificate: null,
  yearBuilt: null,
  pricePerM2: null,
  previousPrice: null,
});

/** One property on a search results page (decision D020). Only what the result card shows. */
export interface MarketItem {
  id: string;
  url: string;
  title: string;
  price: number | null;
  builtArea: number | null;
  bedrooms: number | null;
  /** Previous price when the card shows a price cut. */
  previousPrice: number | null;
}

/** All results you sent from one search page (or several pages of the same search) on one day. */
export interface MarketSnapshot {
  /** Stable key from the search address, for example "venta-viviendas_axarquia_con-chalets". */
  areaKey: string;
  /** The heading of the search page, for example "Country houses for sale in Axarquía". */
  areaName: string;
  url: string;
  date: string;
  /** How many results the site says the search has, when the page states it. */
  totalResults: number | null;
  items: MarketItem[];
}
