"use client";
import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { LLink as Link } from "@/components/layout/llink";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ValueMap } from "@/components/compare/value-map";
import { Ranking } from "@/components/compare/ranking";
import { nearest, travelMin } from "@/components/compare/measures";
import { trueCost } from "@/lib/costs";
import { summarise } from "@/data/checklist";
import { useListings } from "@/lib/use-listings";
import { useLang } from "@/lib/i18n";
import { useVerdictColor } from "@/lib/use-verdict-color";
import { eur, eurSmall, land, m2, photoSrc, pricePerLandM2, pricePerM2, shortTown, VERDICT_RANK, VERDICTS, verdictOf } from "@/lib/format";
import type { Listing, PlaceCategory, Verdict } from "@/lib/types";
import { cn } from "@/lib/utils";

type L = { en: string; fa: string };
type Col = { id: string; label: L; value: (l: Listing) => number | null; show: (l: Listing) => React.ReactNode };

const mins = (m: number | null) => (m === null ? "–" : `${m}′`);

/** Driving minutes when known (what you will live with), else straight-line km. */
const near = (c: PlaceCategory) => (l: Listing) => {
  const p = nearest(l, c);
  return p ? (p.driveMin !== null ? `${p.driveMin}′ · ${p.km} km` : `${p.km} km`) : l.nearby ? "✕" : "–";
};
const nearValue = (c: PlaceCategory) => (l: Listing) => {
  const p = nearest(l, c);
  // Sorting uses driving minutes only. Mixing minutes and km would make the order meaningless.
  return p?.driveMin ?? null;
};

const COLS: Col[] = [
  { id: "price", label: { en: "Price", fa: "قیمت" }, value: (l) => l.facts.price, show: (l) => eur(l.facts.price) },
  { id: "built", label: { en: "Built", fa: "زیربنا" }, value: (l) => l.facts.builtArea, show: (l) => m2(l.facts.builtArea) },
  { id: "land", label: { en: "Land", fa: "زمین" }, value: (l) => l.facts.plotArea, show: (l) => land(l.facts.plotArea) },
  { id: "ppm", label: { en: "€/m² built", fa: "€/m² زیربنا" }, value: pricePerM2, show: (l) => eur(pricePerM2(l)) },
  { id: "ppl", label: { en: "€/m² land", fa: "€/m² زمین" }, value: pricePerLandM2, show: (l) => eurSmall(pricePerLandM2(l)) },
  { id: "beds", label: { en: "Beds", fa: "خواب" }, value: (l) => l.facts.bedrooms, show: (l) => l.facts.bedrooms ?? "–" },
  { id: "super", label: { en: "Supermarket", fa: "سوپرمارکت" }, value: nearValue("supermarket"), show: near("supermarket") },
  { id: "kinder", label: { en: "Kindergarten", fa: "مهدکودک" }, value: nearValue("kindergarten"), show: near("kindergarten") },
  { id: "school", label: { en: "School", fa: "مدرسه" }, value: nearValue("school"), show: near("school") },
  { id: "intl", label: { en: "Intl school", fa: "مدرسهٔ بین‌المللی" }, value: nearValue("internationalSchool"), show: near("internationalSchool") },
  { id: "hospital", label: { en: "Hospital", fa: "بیمارستان" }, value: (l) => travelMin(l, "hospital"), show: (l) => mins(travelMin(l, "hospital")) },
  { id: "airport", label: { en: "Airport", fa: "فرودگاه" }, value: (l) => travelMin(l, "airport"), show: (l) => mins(travelMin(l, "airport")) },
  { id: "cost10", label: { en: "10-year cost", fa: "هزینهٔ 10 ساله" }, value: (l) => trueCost(l)?.tenYears ?? null, show: (l) => eur(trueCost(l)?.tenYears ?? null) },
  {
    id: "checks",
    label: { en: "Checks", fa: "بررسی‌ها" },
    // Problems sort first (they matter most), then how much is still unchecked.
    value: (l) => {
      const s = summarise(l);
      return -(s.problems * 100 + s.done);
    },
    show: (l) => {
      const s = summarise(l);
      return (
        <span>
          {s.done}/{s.total}
          {s.problems > 0 && <span className="ms-1 font-medium text-red-500">⚠ {s.problems}</span>}
        </span>
      );
    },
  },
  { id: "rating", label: { en: "Rating", fa: "امتیاز" }, value: (l) => l.rating, show: (l) => (l.rating ? "★".repeat(l.rating) : "–") },
];
const VERDICT_COL: Col = { id: "verdict", label: { en: "Verdict", fa: "نظر شما" }, value: (l) => VERDICT_RANK[l.verdict], show: () => null };

export default function ComparePage() {
  const { listings } = useListings();
  const { t } = useLang();
  const color = useVerdictColor();
  const [sort, setSort] = useState<{ id: string; dir: 1 | -1 }>({ id: "verdict", dir: 1 });
  const [hidden, setHidden] = useState<Verdict[]>(["rejected"]);

  // One filter row scopes both charts and the table, so they always show the same houses.
  const shown = useMemo(() => (listings ?? []).filter((l) => !hidden.includes(l.verdict)), [listings, hidden]);
  const rows = useMemo(() => {
    const col = [VERDICT_COL, ...COLS].find((c) => c.id === sort.id) ?? COLS[0];
    return [...shown].sort((a, b) => {
      const x = col.value(a);
      const y = col.value(b);
      if (x === null) return 1;
      if (y === null) return -1;
      return (x - y) * sort.dir || (a.facts.price ?? 0) - (b.facts.price ?? 0);
    });
  }, [shown, sort]);

  const toggle = (v: Verdict) => setHidden((h) => (h.includes(v) ? h.filter((x) => x !== v) : [...h, v]));
  const head = (c: Col) => (
    <TableHead key={c.id}>
      <button className="inline-flex items-center gap-1" onClick={() => setSort((s) => ({ id: c.id, dir: s.id === c.id ? (s.dir === 1 ? -1 : 1) : 1 }))}>
        {t(c.label)} <ArrowUpDown className="size-3 opacity-50" />
      </button>
    </TableHead>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Compare", fa: "مقایسه" })}</h1>
        <p className="text-sm text-muted-foreground">
          {t({
            en: "Choose which verdicts to show. The charts and the table below follow the same choice.",
            fa: "انتخاب کنید کدام نظرها نمایش داده شوند. نمودارها و جدول زیر از همین انتخاب پیروی می‌کنند.",
          })}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {VERDICTS.map((v) => {
          const n = (listings ?? []).filter((l) => l.verdict === v.id).length;
          return (
            <button
              key={v.id}
              onClick={() => toggle(v.id)}
              aria-pressed={!hidden.includes(v.id)}
              className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs", hidden.includes(v.id) && "line-through opacity-40")}
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: color(v.id) }} />
              {t(v.label)} <span className="text-muted-foreground tabular-nums">{n}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t({ en: "Value map: price against land", fa: "نقشهٔ ارزش: قیمت در برابر زمین" })}</CardTitle>
            <CardDescription>
              {t({
                en: "Each dot is a house in its verdict colour. Your shortlisted houses carry their town name. Bottom right gives the most land for the least money.",
                fa: "هر نقطه یک خانه با رنگ نظر شماست. خانه‌های فهرست کوتاه شما نام شهرشان را دارند. پایین و راست یعنی بیشترین زمین با کمترین پول.",
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ValueMap list={shown} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t({ en: "Ranking", fa: "رتبه‌بندی" })}</CardTitle>
            <CardDescription>
              {t({
                en: "Pick a measure. Every house becomes one bar, best first, so differences are easy to read.",
                fa: "یک معیار انتخاب کنید. هر خانه یک میله می‌شود، بهترین اول، تا تفاوت‌ها آسان خوانده شوند.",
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Ranking list={shown} />
          </CardContent>
        </Card>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t({ en: "House", fa: "خانه" })}</TableHead>
              {head(VERDICT_COL)}
              {COLS.map(head)}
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
                      <span className="max-w-48 truncate" title={l.location.municipality ?? l.title}>{shortTown(l)}</span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    {/* The verdict as a word on its colour, so it reads without relying on colour alone (decision D027). */}
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap text-black" style={{ backgroundColor: color(l.verdict) }}>
                      {t(verdictOf(l.verdict).label)}
                    </span>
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
