"use client";
import { useMemo, useState } from "react";
import { LLink as Link } from "@/components/layout/llink";
import { useLang } from "@/lib/i18n";
import { CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { ArrowUpDown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListings } from "@/lib/use-listings";
import { eur, eurSmall, land, m2, photoSrc, pricePerLandM2, pricePerM2, verdictOf } from "@/lib/format";
import type { Listing, PlaceCategory } from "@/lib/types";

const nearest = (l: Listing, c: PlaceCategory) => l.nearby?.places[c]?.[0] ?? null;

type Col = { id: string; label: { en: string; fa: string }; value: (l: Listing) => number | null; show: (l: Listing) => React.ReactNode };

const near = (c: PlaceCategory) => (l: Listing) => {
  const p = nearest(l, c);
  return p ? `${p.km} km${p.driveMin !== null ? ` / ${p.driveMin}′` : ""}` : l.nearby ? "✕" : "–";
};

const COLS: Col[] = [
  { id: "price", label: { en: "Price", fa: "قیمت" }, value: (l) => l.facts.price, show: (l) => eur(l.facts.price) },
  { id: "built", label: { en: "Built", fa: "زیربنا" }, value: (l) => l.facts.builtArea, show: (l) => m2(l.facts.builtArea) },
  { id: "land", label: { en: "Land", fa: "زمین" }, value: (l) => l.facts.plotArea, show: (l) => land(l.facts.plotArea) },
  { id: "ppm", label: { en: "€/m² built", fa: "€/m² زیربنا" }, value: pricePerM2, show: (l) => eur(pricePerM2(l)) },
  { id: "ppl", label: { en: "€/m² land", fa: "€/m² زمین" }, value: pricePerLandM2, show: (l) => eurSmall(pricePerLandM2(l)) },
  { id: "beds", label: { en: "Beds", fa: "خواب" }, value: (l) => l.facts.bedrooms, show: (l) => l.facts.bedrooms ?? "–" },
  { id: "super", label: { en: "Supermarket", fa: "سوپرمارکت" }, value: (l) => nearest(l, "supermarket")?.km ?? null, show: near("supermarket") },
  { id: "kinder", label: { en: "Kindergarten", fa: "مهدکودک" }, value: (l) => nearest(l, "kindergarten")?.km ?? null, show: near("kindergarten") },
  { id: "school", label: { en: "School", fa: "مدرسه" }, value: (l) => nearest(l, "school")?.km ?? null, show: near("school") },
  { id: "intl", label: { en: "Intl school", fa: "مدرسهٔ بین‌المللی" }, value: (l) => nearest(l, "internationalSchool")?.km ?? null, show: near("internationalSchool") },
  { id: "rating", label: { en: "Rating", fa: "امتیاز" }, value: (l) => l.rating, show: (l) => (l.rating ? "★".repeat(l.rating) : "–") },
];

export default function ComparePage() {
  const { listings } = useListings();
  const { t } = useLang();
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
        <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Compare", fa: "مقایسه" })}</h1>
        <p className="text-sm text-muted-foreground">{t({ en: "Click a column to sort. Distances show straight-line km / driving minutes to the nearest place.", fa: "برای مرتب‌سازی روی یک ستون بزنید. فاصله‌ها کیلومتر مستقیم / دقیقهٔ رانندگی تا نزدیک‌ترین مکان است." })}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "Price against land", fa: "قیمت در برابر زمین" })}</CardTitle>
          <CardDescription>{t({ en: "Each dot is a house, coloured by your verdict and sized by built area. Lower right means more land for less money.", fa: "هر نقطه یک خانه است، رنگ آن بر اساس نظر شما و اندازه‌اش بر اساس زیربناست. پایین و راست یعنی زمین بیشتر با پول کمتر." })}</CardDescription>
        </CardHeader>
        <CardContent className="h-72" dir="ltr">
          {points.length ? (
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                <CartesianGrid strokeOpacity={0.15} />
                <XAxis type="number" dataKey="x" name="Land" unit=" ha" tick={{ fontSize: 12 }} label={{ value: t({ en: "Land (ha)", fa: "زمین (هکتار)" }), position: "insideBottom", offset: -10, fontSize: 12 }} />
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
            <p className="text-sm text-muted-foreground">{t({ en: "Needs listings with both a price and a land size.", fa: "به آگهی‌هایی با قیمت و اندازهٔ زمین نیاز دارد." })}</p>
          )}
        </CardContent>
      </Card>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showRejected} onChange={(e) => setShowRejected(e.target.checked)} /> {t({ en: "Show rejected houses", fa: "نمایش خانه‌های رد شده" })}
      </label>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t({ en: "House", fa: "خانه" })}</TableHead>
              {COLS.map((c) => (
                <TableHead key={c.id}>
                  <button className="inline-flex items-center gap-1" onClick={() => setSort((s) => ({ id: c.id, dir: s.id === c.id ? (s.dir === 1 ? -1 : 1) : 1 }))}>
                    {t(c.label)} <ArrowUpDown className="size-3 opacity-50" />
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
                        <span className="me-1 inline-block size-2 rounded-full" style={{ backgroundColor: verdictOf(l.verdict).color }} />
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
