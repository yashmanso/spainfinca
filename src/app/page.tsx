"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ListingCard } from "@/components/listings/listing-card";
import { BulkActions } from "@/components/listings/bulk-actions";
import { useListings } from "@/lib/use-listings";
import { VERDICTS } from "@/lib/format";
import { READ_ONLY } from "@/lib/read-only";
import { useLang } from "@/lib/i18n";
import { LLink } from "@/components/layout/llink";
import { useVerdictColor } from "@/lib/use-verdict-color";
import type { Listing, Verdict } from "@/lib/types";
import { cn } from "@/lib/utils";

// Leaflet needs the browser's window object, so the map is loaded only in the browser.
const ListingMap = dynamic(() => import("@/components/listings/listing-map"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center rounded-lg border text-sm text-muted-foreground">…</div>,
});

type SortKey = "added" | "price" | "plot" | "ppm";

export default function HomePage() {
  const { listings, error, reload } = useListings();
  const { t } = useLang();
  const verdictColor = useVerdictColor();
  const [hidden, setHidden] = useState<Verdict[]>(["rejected"]);
  const [maxPrice, setMaxPrice] = useState("");
  const [minPlot, setMinPlot] = useState("");
  const [sort, setSort] = useState<SortKey>("added");
  const [hover, setHover] = useState<string | null>(null);

  const shown = useMemo(() => {
    const max = Number(maxPrice) || Infinity;
    const min = Number(minPlot) || 0;
    const list = (listings ?? []).filter(
      (l) => !hidden.includes(l.verdict) && (l.facts.price ?? 0) <= max && (min === 0 || (l.facts.plotArea ?? 0) >= min),
    );
    const val = (l: Listing): number =>
      sort === "price" ? l.facts.price ?? Infinity : sort === "plot" ? -(l.facts.plotArea ?? 0) : sort === "ppm" ? (l.facts.price && l.facts.builtArea ? l.facts.price / l.facts.builtArea : Infinity) : -new Date(l.addedAt).getTime();
    return [...list].sort((a, b) => val(a) - val(b));
  }, [listings, hidden, maxPrice, minPlot, sort]);

  const toggle = (v: Verdict) => setHidden((h) => (h.includes(v) ? h.filter((x) => x !== v) : [...h, v]));

  if (error) return <p className="text-destructive">Could not load listings: {error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Your houses", fa: "خانه‌های شما" })}</h1>
          <p className="text-sm text-muted-foreground">
            {listings
              ? t({ en: `${shown.length} shown of ${listings.length} saved.`, fa: `${shown.length} از ${listings.length} خانهٔ ذخیره‌شده نمایش داده می‌شود.` })
              : t({ en: "Loading...", fa: "در حال بارگذاری..." })}{" "}
            {t({ en: "Dashed circles mean the site hides the exact address.", fa: "دایره‌های خط‌چین یعنی سایت نشانی دقیق را پنهان کرده است." })}
            {READ_ONLY && (
              <>
                {" "}
                {t({
                  en: `Online copy built ${process.env.NEXT_PUBLIC_BUILD_TIME}. New saves appear about a minute after Save to GitHub (reload the page).`,
                  fa: `این نسخهٔ آنلاین در ${process.env.NEXT_PUBLIC_BUILD_TIME} ساخته شده است. خانه‌های تازه حدود یک دقیقه پس از ذخیره در گیت‌هاب دیده می‌شوند (صفحه را دوباره بارگذاری کنید).`,
                })}
              </>
            )}
          </p>
        </div>
        <div className="ms-auto flex flex-wrap items-end gap-2">
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="maxp" className="text-xs">{t({ en: "Max price €", fa: "حداکثر قیمت (یورو)" })}</Label>
            <Input id="maxp" inputMode="numeric" className="h-8 w-28" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))} placeholder={t({ en: "any", fa: "همه" })} />
          </div>
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="minl" className="text-xs">{t({ en: "Min land m²", fa: "حداقل زمین (m²)" })}</Label>
            <Input id="minl" inputMode="numeric" className="h-8 w-28" value={minPlot} onChange={(e) => setMinPlot(e.target.value.replace(/\D/g, ""))} placeholder={t({ en: "any", fa: "همه" })} />
          </div>
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="sort" className="text-xs">{t({ en: "Sort", fa: "مرتب‌سازی" })}</Label>
            <select id="sort" className="h-8 rounded-md border bg-background px-2 text-sm" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="added">{t({ en: "Newest first", fa: "جدیدترین" })}</option>
              <option value="price">{t({ en: "Cheapest first", fa: "ارزان‌ترین" })}</option>
              <option value="plot">{t({ en: "Most land first", fa: "بیشترین زمین" })}</option>
              <option value="ppm">{t({ en: "Lowest €/m² first", fa: "کمترین قیمت هر متر مربع" })}</option>
            </select>
          </div>
          {!READ_ONLY && (
            <Button size="sm" nativeButton={false} render={<LLink href="/import" />}>
              <Plus /> Add listing
            </Button>
          )}
        </div>
      </div>
      {!READ_ONLY && listings && listings.length > 0 && <BulkActions listings={listings} onDone={reload} />}
      <div className="flex flex-wrap gap-1.5">
        {VERDICTS.map((v) => (
          <button
            key={v.id}
            onClick={() => toggle(v.id)}
            className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs", hidden.includes(v.id) && "opacity-40 line-through")}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: verdictColor(v.id) }} />
            {t(v.label)}
          </button>
        ))}
      </div>

      {listings && listings.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="font-medium">{t({ en: "No houses yet.", fa: "هنوز خانه‌ای ذخیره نشده است." })}</p>
          {!READ_ONLY && (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Add your first listing from idealista or any other site.</p>
              <Button className="mt-4" nativeButton={false} render={<LLink href="/import" />}>
                <Plus /> Add listing
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="h-[420px] lg:sticky lg:top-20 lg:h-[calc(100vh-11rem)]">
            <div dir="ltr" className="size-full"><ListingMap listings={shown} focus={null} onSelect={setHover} /></div>
          </div>
          <div className="grid grid-cols-1 content-start gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {shown.map((l) => (
              <ListingCard key={l.id} l={l} selected={hover === l.id} onHover={setHover} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
