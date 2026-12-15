"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { ArrowUpDown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListings } from "@/lib/use-listings";
import { eur, eurSmall, land, m2, photoSrc, pricePerLandM2, pricePerM2, verdictOf } from "@/lib/format";
import type { Listing, PlaceCategory } from "@/lib/types";

const nearest = (l: Listing, c: PlaceCategory) => l.nearby?.places[c]?.[0] ?? null;

type Col = { id: string; label: string; value: (l: Listing) => number | null; show: (l: Listing) => React.ReactNode };

const near = (c: PlaceCategory) => (l: Listing) => {
  const p = nearest(l, c);
  return p ? `${p.km} km${p.driveMin !== null ? ` / ${p.driveMin}′` : ""}` : l.nearby ? "none" : "–";
};

const COLS: Col[] = [
  { id: "price", label: "Price", value: (l) => l.facts.price, show: (l) => eur(l.facts.price) },
  { id: "built", label: "Built", value: (l) => l.facts.builtArea, show: (l) => m2(l.facts.builtArea) },
  { id: "land", label: "Land", value: (l) => l.facts.plotArea, show: (l) => land(l.facts.plotArea) },
  { id: "ppm", label: "€/m² built", value: pricePerM2, show: (l) => eur(pricePerM2(l)) },
  { id: "ppl", label: "€/m² land", value: pricePerLandM2, show: (l) => eurSmall(pricePerLandM2(l)) },
  { id: "beds", label: "Beds", value: (l) => l.facts.bedrooms, show: (l) => l.facts.bedrooms ?? "–" },
  { id: "super", label: "Supermarket", value: (l) => nearest(l, "supermarket")?.km ?? null, show: near("supermarket") },
  { id: "kinder", label: "Kindergarten", value: (l) => nearest(l, "kindergarten")?.km ?? null, show: near("kindergarten") },
  { id: "school", label: "School", value: (l) => nearest(l, "school")?.km ?? null, show: near("school") },
  { id: "intl", label: "Intl school", value: (l) => nearest(l, "internationalSchool")?.km ?? null, show: near("internationalSchool") },
  { id: "rating", label: "Rating", value: (l) => l.rating, show: (l) => (l.rating ? "★".repeat(l.rating) : "–") },
];

export default function ComparePage() {
  const { listings } = useListings();
  const [sort, setSort] = useState<{ id: string; dir: 1 | -1 }>({ id: "price", dir: 1 });
  const [showRejected, setShowRejected] = useState(false);

  const rows = useMemo(() => {
    const col = COLS.find((c) => c.id === sort.id) ?? COLS[0];
    return (listings ?? [])
      .filter((l) => showRejected || l.verdict !== "rejected")
      .sort((a, b) => {
        const x = col.value(a);
        const y = col.value(b);
        if (x === null) return 1;
        if (y === null) return -1;
        return (x - y) * sort.dir;
      });
  }, [listings, sort, showRejected]);

  const points = rows
    .filter((l) => l.facts.price && l.facts.plotArea)
    .map((l) => ({ x: l.facts.plotArea! / 10000, y: l.facts.price! / 1000, z: l.facts.builtArea ?? 100, name: l.title, fill: verdictOf(l.verdict).color }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Compare</h1>
        <p className="text-sm text-muted-foreground">Click a column to sort. Distances show straight-line km / driving minutes to the nearest place.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Price against land</CardTitle>
          <CardDescription>Each dot is a house, coloured by your verdict and sized by built area. Lower right means more land for less money.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {points.length ? (
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeOpacity={0.15} />
                <XAxis type="number" dataKey="x" name="Land" unit=" ha" tick={{ fontSize: 12 }} label={{ value: "Land (ha)", position: "insideBottom", offset: -10, fontSize: 12 }} />
                <YAxis type="number" dataKey="y" name="Price" unit="k€" tick={{ fontSize: 12 }} />
                <ZAxis type="number" dataKey="z" range={[40, 400]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ payload }) =>
                    payload?.[0] ? (
                      <div className="rounded-md border bg-popover p-2 text-xs text-popover-foreground">
                        <div className="font-medium">{payload[0].payload.name}</div>
                        <div>
                          {payload[0].payload.y}k € · {payload[0].payload.x} ha
                        </div>
                      </div>
                    ) : null
                  }
                />
                <Scatter data={points}>{points.map((p, i) => <Cell key={i} fill={p.fill} />)}</Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground">Needs listings with both a price and a land size.</p>
          )}
        </CardContent>
      </Card>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showRejected} onChange={(e) => setShowRejected(e.target.checked)} /> Show rejected houses
      </label>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>House</TableHead>
              {COLS.map((c) => (
                <TableHead key={c.id}>
                  <button className="inline-flex items-center gap-1" onClick={() => setSort((s) => ({ id: c.id, dir: s.id === c.id ? (s.dir === 1 ? -1 : 1) : 1 }))}>
                    {c.label} <ArrowUpDown className="size-3 opacity-50" />
                  </button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((l) => {
              const p = l.photos.find((x) => x.role === "house") ?? l.photos[0];
              return (
                <TableRow key={l.id}>
                  <TableCell>
                    <Link href={`/listing/${l.id}`} className="flex items-center gap-2 hover:underline">
                      {p && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoSrc(p)} alt="" className="h-10 w-14 rounded object-cover" />
                      )}
                      <span className="max-w-48 truncate">
                        <span className="mr-1 inline-block size-2 rounded-full" style={{ backgroundColor: verdictOf(l.verdict).color }} />
                        {l.location.municipality ?? l.title}
                      </span>
                    </Link>
                  </TableCell>
                  {COLS.map((c) => (
                    <TableCell key={c.id} className="tabular-nums whitespace-nowrap">
                      {c.show(l)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
