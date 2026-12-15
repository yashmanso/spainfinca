/**
 * Reads an idealista search results page into a market snapshot (decision D020).
 * Built from idealista's known result-card layout (article.item, .item-link, .item-price, .item-detail).
 * It has not yet been checked against a real search page. The raw page is saved with every snapshot,
 * so the reader can be corrected and run again over all saved snapshots.
 */
import * as cheerio from "cheerio";
import type { MarketItem, MarketSnapshot } from "@/lib/types";
import { isIdealista } from "./idealista";
import { clean, parseArea, parseNumber } from "./util";

/** An idealista page that is not a single listing: a search, a map search or an area page. */
export const isIdealistaSearch = (url: string) => isIdealista(url) && !/\/inmueble\/\d+/.test(url);

/** A stable key for "the same search": the path without language prefix, page number or ordering. */
export function areaKeyOf(url: string): string {
  try {
    const u = new URL(url);
    return (
      u.pathname
        .replace(/^\/(en|es|ca|it|pt|de|fr)\//, "/")
        .replace(/\/pagina-\d+\.htm$/, "/")
        .replace(/\/(?:\?.*)?$/, "")
        .replace(/^\//, "")
        .replace(/[^a-z0-9,-]+/gi, "_")
        .slice(0, 120) || "search"
    );
  } catch {
    return "search";
  }
}

export function parseIdealistaSearch(url: string, html: string, date = new Date().toISOString().slice(0, 10)): MarketSnapshot {
  const $ = cheerio.load(html);
  const items: MarketItem[] = [];
  const seen = new Set<string>();

  $("article.item, article[data-element-id], div.item").each((_, el) => {
    const card = $(el);
    const link = card.find("a.item-link, a[href*='/inmueble/']").first();
    const href = link.attr("href") ?? "";
    const num = href.match(/\/inmueble\/(\d+)/)?.[1] ?? card.attr("data-element-id") ?? null;
    if (!num || seen.has(num)) return;
    seen.add(num);
    let built: number | null = null;
    let beds: number | null = null;
    card.find(".item-detail, .item-detail-char span").each((__, d) => {
      const t = clean($(d).text()) ?? "";
      if (/m²|m2/.test(t)) built ??= parseArea(t);
      else if (/bed|hab|dorm/i.test(t)) beds ??= parseNumber(t);
    });
    items.push({
      id: `idealista-${num}`,
      url: new URL(`/en/inmueble/${num}/`, "https://www.idealista.com").toString(),
      title: clean(link.attr("title")) ?? clean(link.text()) ?? `Listing ${num}`,
      price: parseNumber(card.find(".item-price").first().clone().children(".txt-big").remove().end().text()) ?? parseNumber(card.find(".item-price").first().text()),
      builtArea: built,
      bedrooms: beds,
      previousPrice: parseNumber(card.find(".pricedown_price").first().text()),
    });
  });

  const heading = clean($("#h1-container").first().text()) ?? clean($("h1").first().text()) ?? clean($("title").first().text()) ?? "Search";
  const total = parseNumber($("#h1-container").text().match(/([\d.,]+)\s+(?:houses|homes|properties|viviendas|casas|results)/i)?.[1] ?? null);
  return { areaKey: areaKeyOf(url), areaName: heading.replace(/\s*[-|—]\s*idealista.*$/i, "").replace(/^[\d.,]+\s+[^:]{1,30}:\s*/, ""), url, date, totalResults: total, items };
}
