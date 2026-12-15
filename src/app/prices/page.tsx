"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { LLink as Link } from "@/components/layout/llink";
import { useLang } from "@/lib/i18n";
import { useSearchParams } from "next/navigation";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ListChecks, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { notifyDataChanged } from "@/components/layout/save-to-github";
import { useListings } from "@/lib/use-listings";
import { daysAgo, eur, eurSmall, pricePerLandM2, pricePerM2 } from "@/lib/format";
import { areaTrends, compareWithOwn, priceChange, staleListings } from "@/lib/prices";
import { READ_ONLY } from "@/lib/read-only";
import type { MarketSnapshot } from "@/lib/types";
import { cn } from "@/lib/utils";

function Diff({ v }: { v: number | null }) {
  if (v === null) return <span className="text-muted-foreground">–</span>;
  return <span className={cn("tabular-nums", v < 0 ? "text-emerald-500" : v > 0 ? "text-amber-500" : "")}>{v > 0 ? `+${v}` : v}%</span>;
}

function PricesInner() {
  const search = useSearchParams();
  const { listings } = useListings();
  const { t, lang } = useLang();
  const [market, setMarket] = useState<MarketSnapshot[] | null>(null);
  const loadMarket = async () => setMarket(await (await fetch("/api/market", { cache: "no-store" })).json());
  useEffect(() => {
    const t = setTimeout(() => void loadMarket(), 0);
    return () => clearTimeout(t);
  }, []);

  const all = useMemo(() => listings ?? [], [listings]);
  const changes = useMemo(() => all.map((l) => ({ l, c: priceChange(l) })).filter((x) => x.c).sort((a, b) => a.c!.pct - b.c!.pct), [all]);
  const stale = useMemo(() => staleListings(all), [all]);
  const trends = useMemo(() => areaTrends(market ?? []), [market]);
  const own = useMemo(
    () =>
      all
        .filter((l) => l.verdict !== "rejected")
        .map((l) => ({ l, cmp: compareWithOwn(l, all).find((c) => c.scope === "district") ?? compareWithOwn(l, all)[0] ?? null }))
        .filter((x) => x.cmp),
    [all],
  );

  async function removeArea(key: string, name: string) {
    if (!window.confirm(`Delete all snapshots of “${name}”?`)) return;
    await fetch(`/api/market?area=${encodeURIComponent(key)}`, { method: "DELETE" });
    notifyDataChanged();
    void loadMarket();
  }

  const found = search.get("found");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Prices", fa: "قیمت‌ها" })}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t({
            en: "How the prices of your houses change, how each compares with your other houses, and what similar houses in the area ask. All prices are asking prices from the listings, not sale prices.",
            fa: "قیمت خانه‌های شما چگونه تغییر می‌کند، هر خانه با خانه‌های دیگر شما چه تفاوتی دارد و خانه‌های مشابه در منطقه چه قیمتی دارند. همهٔ قیمت‌ها قیمت پیشنهادی آگهی‌هاست، نه قیمت فروش واقعی.",
          })}
        </p>
      </div>

      {found !== null && (
        <Alert>
          <AlertTitle>Area snapshot saved with {found} houses</AlertTitle>
          <AlertDescription>
            {Number(found) === 0
              ? "No results could be read from that page. The page was saved, so the reader can be fixed and run again. Tell Claude."
              : "For more results, open page 2 of the same search and click the bookmark again. Pages of the same search on the same day are combined."}
          </AlertDescription>
        </Alert>
      )}

      {!READ_ONLY && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="size-5" /> Check all houses for new prices
            </CardTitle>
            <CardDescription>
              Opens your idealista houses one after another in this tab. On each, click the “Send to Finca Finder” bookmark and the next one opens. About
              10 seconds per house. {stale.length > 0 && `${stale.length} house(s) were last checked more than 30 days ago.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button nativeButton={false} render={<Link href="/check?start=1" />}>
              Start checking ({all.filter((l) => l.activeOnSite && /idealista\./.test(l.url)).length} houses)
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "Price changes of your houses", fa: "تغییر قیمت خانه‌های شما" })}</CardTitle>
          <CardDescription>{t({ en: "Includes cuts idealista showed before you saved a house. Cheapest change first.", fa: "کاهش قیمت‌هایی را هم که ایدئالیستا پیش از ذخیرهٔ خانه نشان داده بود در بر می‌گیرد. بیشترین کاهش اول." })}</CardDescription>
        </CardHeader>
        <CardContent>
          {changes.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t({ en: "No price changes yet. Press “Re-read saved pages” on the map page once (it picks up cuts idealista already showed), then check your houses now and then.", fa: "هنوز تغییر قیمتی ثبت نشده است." })}</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {changes.map(({ l, c }) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/listing/${l.id}`} className="flex items-center gap-2 hover:underline">
                    {c!.pct < 0 ? <TrendingDown className="size-4 text-emerald-500" /> : <TrendingUp className="size-4 text-amber-500" />}
                    {l.location.municipality ?? l.title}
                  </Link>
                  <span className="tabular-nums">
                    {eur(c!.from)} → {eur(c!.to)} <Diff v={c!.pct} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "Compared with your other houses", fa: "در مقایسه با خانه‌های دیگر شما" })}</CardTitle>
          <CardDescription>
            {t({
              en: "Each house against the median of your other saved houses in the same district (or town or province). Green is cheaper than the median, amber is dearer. Needs at least 2 other houses in the same place, and it is only as broad as what you have saved. Land €/m² swings widely between a village plot and a large finca, so read that column with the plot sizes in mind.",
              fa: "هر خانه در برابر میانهٔ خانه‌های ذخیره‌شدهٔ دیگر شما در همان منطقه (یا شهر یا استان). سبز یعنی ارزان‌تر از میانه و کهربایی یعنی گران‌تر. دست‌کم 2 خانهٔ دیگر در همان مکان لازم است و نتیجه فقط به اندازهٔ خانه‌هایی است که ذخیره کرده‌اید. قیمت هر متر مربع زمین بین یک قطعه در روستا و یک فینکای بزرگ بسیار فرق می‌کند، پس این ستون را با توجه به اندازهٔ زمین بخوانید.",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {own.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t({ en: "Save more houses in the same district to see this.", fa: "برای دیدن این بخش، خانه‌های بیشتری در همان منطقه ذخیره کنید." })}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t({ en: "House", fa: "خانه" })}</TableHead>
                  <TableHead>{t({ en: "Compared with", fa: "مقایسه با" })}</TableHead>
                  <TableHead>{t({ en: "€/m² built", fa: "€/m² زیربنا" })}</TableHead>
                  <TableHead>{t({ en: "vs median", fa: "نسبت به میانه" })}</TableHead>
                  <TableHead>{t({ en: "€/m² land", fa: "€/m² زمین" })}</TableHead>
                  <TableHead>{t({ en: "vs median", fa: "نسبت به میانه" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {own.map(({ l, cmp }) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <Link href={`/listing/${l.id}`} className="hover:underline">
                        {l.location.municipality ?? l.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {t({ en: `${cmp!.n} houses in ${cmp!.place}`, fa: `${cmp!.n} خانه در ${cmp!.place}` })}
                    </TableCell>
                    <TableCell className="tabular-nums">{eur(pricePerM2(l))}</TableCell>
                    <TableCell>
                      <Diff v={cmp!.diffBuilt} />
                    </TableCell>
                    <TableCell className="tabular-nums">{eurSmall(pricePerLandM2(l))}</TableCell>
                    <TableCell>
                      <Diff v={cmp!.diffLand} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "Area markets", fa: "بازار منطقه‌ها" })}</CardTitle>
          <CardDescription>
            {t({
              en: "Asking prices of all houses in a search, saved each time you send an idealista search results page with the bookmark. Do it once a month for the same search to see the trend. The line shows the median asking price per built m².",
              fa: "قیمت پیشنهادی همهٔ خانه‌های یک جست‌وجو، که هر بار صفحهٔ نتایج جست‌وجوی ایدئالیستا را با نشانک می‌فرستید ذخیره می‌شود. برای دیدن روند، هر ماه یک بار همان جست‌وجو را بفرستید. خط، میانهٔ قیمت پیشنهادی هر متر مربع زیربنا را نشان می‌دهد.",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!market ? (
            <p className="text-sm text-muted-foreground">{t({ en: "Loading...", fa: "در حال بارگذاری..." })}</p>
          ) : trends.length === 0 ? (
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>{t({ en: "No area snapshots yet. To add one:", fa: "هنوز تصویری از بازار منطقه‌ای ثبت نشده است. برای افزودن:" })}</p>
              <ol className="list-decimal pl-5">
                <li>{t({ en: "On idealista, search for the kind of house you want in an area (for example country houses in Axarquía).", fa: "در ایدئالیستا نوع خانهٔ مورد نظرتان را در یک منطقه جست‌وجو کنید (مثلاً خانه‌های روستایی در آکسارکیا)." })}</li>
                <li>{t({ en: "On the results page, click the “Send to Finca Finder” bookmark.", fa: "در صفحهٔ نتایج، روی نشانک «Send to Finca Finder» بزنید (برنامه باید روی رایانه‌تان اجرا شود)." })}</li>
                <li>{t({ en: "Repeat for page 2 and 3 for more houses, and repeat the same search next month.", fa: "برای خانه‌های بیشتر صفحه‌های 2 و 3 را هم بفرستید و ماه بعد همان جست‌وجو را تکرار کنید." })}</li>
              </ol>
            </div>
          ) : (
            trends.map((tr) => {
              const last = tr.points[tr.points.length - 1];
              return (
                <div key={tr.areaKey} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <a href={tr.url} target="_blank" rel="noreferrer" className="font-medium hover:underline" dir="auto">
                        {tr.areaName}
                      </a>
                      <p className="text-xs text-muted-foreground">
                        {t({
                          en: `Latest ${last.date}: median ${eur(last.median)}/m² from ${last.n} houses, ${last.drops} with a price cut. ${tr.points.length} snapshot(s).`,
                          fa: `آخرین: ${last.date}، میانه ${eur(last.median)}/m² از ${last.n} خانه، ${last.drops} خانه با کاهش قیمت. ${tr.points.length} تصویر.`,
                        })}
                      </p>
                    </div>
                    {!READ_ONLY && (
                      <Button variant="ghost" size="icon-sm" onClick={() => removeArea(tr.areaKey, tr.areaName)} aria-label="Delete area">
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                  {tr.points.length > 1 && (
                    <div className="mt-2 h-40" dir="ltr">
                      <ResponsiveContainer>
                        <LineChart data={tr.points}>
                          <CartesianGrid strokeOpacity={0.15} />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} width={50} domain={["auto", "auto"]} />
                          <Tooltip formatter={(v) => `${eur(Number(v))}/m²`} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 }} />
                          <Line type="monotone" dataKey="median" stroke="#f59e0b" strokeWidth={2} dot />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {stale.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t({ en: "Not checked for over 30 days", fa: "بیش از 30 روز بررسی نشده" })}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {stale.map((l) => (
              <Badge key={l.id} variant="outline">
                <Link href={`/listing/${l.id}`}>
                  {l.location.municipality ?? l.title} · {daysAgo(l.updatedAt, lang)}
                </Link>
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PricesPage() {
  return (
    <Suspense>
      <PricesInner />
    </Suspense>
  );
}
