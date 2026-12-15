"use client";
import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Listing, MarketSnapshot } from "@/lib/types";
import { eur, eurSmall, pricePerM2 } from "@/lib/format";
import { areasForListing, areaTrends, compareWithOwn, pctDiff, priceChange, priceSeries } from "@/lib/prices";
import { cn } from "@/lib/utils";

const SCOPE = { town: "town", district: "district", province: "province" } as const;

function Pct({ v }: { v: number | null }) {
  if (v === null) return <>–</>;
  return <span className={cn("font-medium tabular-nums", v < 0 ? "text-emerald-500" : v > 0 ? "text-amber-500" : "")}>{v > 0 ? `+${v}` : v}%</span>;
}

/** Price history, comparison with your other houses (B1) and with area snapshots (B2). Decision D020. */
export function PriceCard({ l }: { l: Listing }) {
  const [all, setAll] = useState<Listing[]>([]);
  const [market, setMarket] = useState<MarketSnapshot[]>([]);
  useEffect(() => {
    void (async () => {
      const [a, m] = await Promise.all([fetch("/api/listings", { cache: "no-store" }), fetch("/api/market", { cache: "no-store" })]);
      setAll(await a.json());
      setMarket(await m.json());
    })();
  }, []);

  const series = priceSeries(l).map((p, i) => ({ ...p, x: p.date ? new Date(p.date).toLocaleDateString("en-GB") : "earlier", i }));
  const change = priceChange(l);
  const own = compareWithOwn(l, all);
  const areas = areasForListing(l, areaTrends(market));
  const ppm = pricePerM2(l);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Price</CardTitle>
        <CardDescription>
          {change ? (
            <>
              {eur(change.from)} → {eur(change.to)} <Pct v={change.pct} />
            </>
          ) : (
            "No price change recorded yet."
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {series.length > 1 && (
          <div className="h-32">
            <ResponsiveContainer>
              <LineChart data={series}>
                <XAxis dataKey="x" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={60} domain={["auto", "auto"]} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
                <Tooltip formatter={(v) => eur(Number(v))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 }} />
                <Line type="stepAfter" dataKey="price" stroke="#60a5fa" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <div>
          <p className="mb-1 font-medium">Compared with your other houses</p>
          {own.length === 0 ? (
            <p className="text-muted-foreground">You need at least 2 other saved houses in the same town, district or province.</p>
          ) : (
            <ul className="space-y-0.5">
              {own.map((c) => (
                <li key={c.scope} className="flex flex-wrap justify-between gap-2">
                  <span className="text-muted-foreground">
                    {c.n} in {SCOPE[c.scope]} {c.place}
                  </span>
                  <span>
                    built <Pct v={c.diffBuilt} /> (median {eur(c.medianBuilt)}) · land <Pct v={c.diffLand} /> (median {eurSmall(c.medianLand)})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-1 font-medium">Compared with the area market</p>
          {areas.length === 0 ? (
            <p className="text-muted-foreground">No area snapshot for {l.location.municipality ?? l.location.district ?? "this place"} yet. Send an idealista search page of the area with the bookmark (see the Prices tab).</p>
          ) : (
            <ul className="space-y-0.5">
              {areas.map((t) => {
                const last = t.points[t.points.length - 1];
                return (
                  <li key={t.areaKey} className="flex flex-wrap justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t.areaName} ({last.n} houses, {last.date})
                    </span>
                    <span>
                      median {eur(last.median)}/m² · this house <Pct v={ppm !== null && last.median ? pctDiff(ppm, last.median) : null} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
