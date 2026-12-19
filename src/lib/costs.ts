/**
 * True cost of a house (decision D028): price, one-off buying costs, renovation, and yearly costs over 10 years.
 * Pure, tested in tests/costs.test.ts. Numbers come from src/data/guide.ts, your own inputs win.
 */
import { buyingCosts, YEARLY } from "@/data/guide";
import type { Listing } from "@/lib/types";

export const YEARS = 10;

export interface TrueCost {
  price: number;
  buying: number;
  renovation: number;
  yearly: { ibi: number; basura: number; insurance: number; maintenance: number; total: number };
  /** Price + buying + renovation: the cash you need at the start. */
  upfront: number;
  /** Upfront + 10 years of yearly costs. */
  tenYears: number;
  /** Which values are typical estimates rather than your own figures. */
  estimated: string[];
}

export function trueCost(l: Pick<Listing, "facts" | "costs">): TrueCost | null {
  const price = l.facts.price;
  if (!price) return null;
  const c = l.costs ?? { renovation: null, ibi: null, insurance: null, maintenance: null };
  const rural = (l.facts.plotArea ?? 0) >= 1000;
  const buying = buyingCosts(price, { newBuild: false, reducedItp: false, rural }).reduce((a, x) => a + x.amount, 0);
  const estimated: string[] = [];
  const pick = (own: number | null | undefined, typical: number, name: string) => {
    if (own === null || own === undefined) {
      estimated.push(name);
      return typical;
    }
    return own;
  };
  const ibi = pick(c.ibi, YEARLY.ibi.value, "ibi");
  const insurance = pick(c.insurance, YEARLY.insurance.value, "insurance");
  const maintenance = pick(c.maintenance, Math.round(price * YEARLY.maintenance.value), "maintenance");
  const basura = YEARLY.basura.value;
  const renovation = c.renovation ?? 0;
  if (c.renovation === null || c.renovation === undefined) estimated.push("renovation");
  const total = ibi + basura + insurance + maintenance;
  const upfront = price + buying + renovation;
  return { price, buying, renovation, yearly: { ibi, basura, insurance, maintenance, total }, upfront, tenYears: upfront + total * YEARS, estimated };
}
