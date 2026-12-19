"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LLink as Link } from "@/components/layout/llink";
import { useLang } from "@/lib/i18n";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Baby, DownloadCloud, ExternalLink, Printer, GraduationCap, Globe2, Loader2, RefreshCw, ShoppingCart, Star, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { notifyDataChanged } from "@/components/layout/save-to-github";
import type { Listing, Place, PlaceCategory, Verdict } from "@/lib/types";
import { daysAgo, eur, eurSmall, land, m2, num, photoSrc, PRECISION_LABEL, pricePerLandM2, pricePerM2, VERDICTS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { READ_ONLY } from "@/lib/read-only";
import { PriceCard } from "@/components/listings/price-card";
import { DueDiligence } from "@/components/listings/due-diligence";
import { TrueCost } from "@/components/listings/true-cost";
import { PlaceAndClimate } from "@/components/listings/place-and-climate";
import { Visits } from "@/components/listings/visits";
import { useVerdictColor } from "@/lib/use-verdict-color";

const ListingMap = dynamic(() => import("@/components/listings/listing-map"), { ssr: false });

type L = { en: string; fa: string };
const CATEGORIES: Array<{ id: PlaceCategory; label: L; icon: React.ReactNode; hint: L }> = [
  { id: "supermarket", label: { en: "Supermarkets", fa: "سوپرمارکت‌ها" }, icon: <ShoppingCart className="size-4" />, hint: { en: "within 15 km", fa: "تا 15 کیلومتر" } },
  { id: "kindergarten", label: { en: "Kindergartens (escuela infantil)", fa: "مهدکودک‌ها (escuela infantil)" }, icon: <Baby className="size-4" />, hint: { en: "within 15 km", fa: "تا 15 کیلومتر" } },
  { id: "school", label: { en: "Schools", fa: "مدرسه‌ها" }, icon: <GraduationCap className="size-4" />, hint: { en: "within 15 km", fa: "تا 15 کیلومتر" } },
  { id: "internationalSchool", label: { en: "International schools", fa: "مدرسه‌های بین‌المللی" }, icon: <Globe2 className="size-4" />, hint: { en: "within 70 km, found by name", fa: "تا 70 کیلومتر، بر اساس نام" } },
];

function PlaceRow({ p }: { p: Place }) {
  const { t } = useLang();
  return (
    <li className="flex items-baseline justify-between gap-2 text-sm">
      <a className="truncate hover:underline" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`} target="_blank" rel="noreferrer">
        {p.name}
      </a>
      <span className="shrink-0 tabular-nums text-muted-foreground">
        {p.km} km{p.driveMin !== null ? ` · ${p.driveMin} ${t({ en: "min drive", fa: "دقیقه رانندگی" })}` : ""}
      </span>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium tabular-nums">{value}</div>
    </div>
  );
}

export default function ListingPage({ params }: PageProps<"/listing/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const { t, lang } = useLang();
  const verdictColor = useVerdictColor();
  const [l, setL] = useState<Listing | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [notes, setNotes] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ ok: boolean; text: string; blocked?: boolean } | null>(null);
  const autoRan = useRef(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/listings/${id}`, { cache: "no-store" });
    const j = await r.json();
    if (!r.ok) setErr(j.error);
    else {
      setL(j);
      setNotes(j.notes);
    }
  }, [id]);

  const patch = useCallback(
    async (body: Partial<Listing>) => {
      const r = await fetch(`/api/listings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) setL(await r.json());
      notifyDataChanged();
    },
    [id],
  );

  const runNearby = useCallback(async () => {
    setNearbyBusy(true);
    await fetch(`/api/listings/${id}/nearby`, { method: "POST" });
    await load();
    setNearbyBusy(false);
    notifyDataChanged();
  }, [id, load]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  // Distances are looked up once per visit when they are missing or the last lookup failed.
  useEffect(() => {
    if (!READ_ONLY && l && (!l.nearby || l.nearby.error) && l.location.lat !== null && !autoRan.current) {
      autoRan.current = true;
      const t = setTimeout(() => void runNearby(), 0);
      return () => clearTimeout(t);
    }
  }, [l, runNearby]);

  // Travel, terrain and climate are looked up once, the first time you open a house that has none (decision D028).
  const extrasRan = useRef(false);
  useEffect(() => {
    if (!READ_ONLY && l && !l.travel && !l.climate && l.location.lat !== null && !extrasRan.current) {
      extrasRan.current = true;
      void fetch(`/api/listings/${l.id}/extras`, { method: "POST" }).then(() => load().then(() => notifyDataChanged()));
    }
  }, [l, load]);

  /** The Update button: live page if the site allows it, otherwise the saved copy read again (decision D016). */
  async function update() {
    setUpdating(true);
    setUpdateMsg(null);
    try {
      const r = await fetch(`/api/listings/${id}/refresh`, { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setL(j.listing);
      notifyDataChanged();
      const what = j.changes ? `${j.changes} field(s) changed or filled in. See History.` : "Nothing changed.";
      setUpdateMsg(
        j.mode === "fetched"
          ? { ok: true, text: `Downloaded the live page. ${what}` }
          : { ok: true, blocked: true, text: `Read the saved copy of the page again with the current parser. ${what} The live page could not be downloaded (${j.blockedReason}).` },
      );
    } catch (e) {
      setUpdateMsg({ ok: false, text: (e as Error).message });
    }
    setUpdating(false);
  }

  async function remove() {
    if (!l || !window.confirm(`Delete “${l.title}” with its photos and history? You can still undo this until you press Save to GitHub (by restoring with git), after that it is gone from the latest version.`)) return;
    await fetch(`/api/listings/${id}`, { method: "DELETE" });
    notifyDataChanged();
    router.push("/");
  }

  if (err) return <p className="text-destructive">{err}</p>;
  if (!l) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const saved = search.get("saved");
  const ppm = pricePerM2(l);
  const photo = (role: "view" | "house") => l.photos.find((p) => p.role === role);

  return (
    <div className="space-y-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:rotate-180" /> {t({ en: "All houses", fa: "همهٔ خانه‌ها" })}
      </Link>

      {saved && (
        <Alert>
          <AlertTitle>{saved === "new" ? "Listing saved." : `Update saved (${search.get("changes") ?? 0} changed field(s)).`}</AlertTitle>
          <AlertDescription>It is stored in data/listings on this computer. Press “Save to GitHub” in the header to back it up.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" dir="auto">{l.title}</h1>
          <p className="text-sm text-muted-foreground">
            <bdi>{[l.location.municipality, l.location.district, l.location.province].filter(Boolean).join(", ")}</bdi> · <bdi>{l.source}</bdi> · {t({ en: "added", fa: "افزوده" })} {daysAgo(l.addedAt, lang)} · {t({ en: "last checked", fa: "آخرین بررسی" })} {daysAgo(l.updatedAt, lang)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" nativeButton={false} render={<a href={l.url} target="_blank" rel="noreferrer" />}>
            <ExternalLink /> {t({ en: "Open on", fa: "باز کردن در" })} {l.source}
          </Button>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/listing/${l.id}/print`} />}>
            <Printer /> {t({ en: "Print / PDF", fa: "چاپ / PDF" })}
          </Button>
          {!READ_ONLY && (
            <Button size="sm" onClick={update} disabled={updating}>
              {updating ? <Loader2 className="animate-spin" /> : <DownloadCloud />} Update
            </Button>
          )}
          {!READ_ONLY && (
            <Button variant="outline" size="sm" onClick={remove}>
              <Trash2 /> Delete
            </Button>
          )}
        </div>
      </div>

      {updateMsg && (
        <Alert variant={updateMsg.ok ? "default" : "destructive"}>
          <AlertTitle>{updateMsg.ok ? "Update finished" : "Update failed"}</AlertTitle>
          <AlertDescription>
            <p>{updateMsg.text}</p>
            {updateMsg.blocked && (
              <p className="mt-1">
                For the latest price and description,{" "}
                <a href={l.url} target="_blank" rel="noreferrer" className="font-medium underline">
                  open the listing on {l.source}
                </a>{" "}
                and click the “Send to Finca Finder” bookmark there.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {!l.activeOnSite && (
        <Alert variant="destructive">
          <AlertTitle>{t({ en: "No longer advertised", fa: "دیگر آگهی نمی‌شود" })}</AlertTitle>
          <AlertDescription>{t({ en: "The last import found that the listing was taken down (sold or withdrawn). Your copy, photos and notes are kept.", fa: "در آخرین بررسی، آگهی برداشته شده بود (فروخته یا لغو شده). نسخهٔ شما، عکس‌ها و یادداشت‌ها حفظ شده‌اند." })}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(["view", "house"] as const).map((role) => {
          const p = photo(role);
          return (
            <figure key={role} className="overflow-hidden rounded-lg border bg-muted">
              {p ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoSrc(p)} alt={role} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted-foreground">{role === "view" ? t({ en: "No view photo chosen", fa: "عکس منظره انتخاب نشده" }) : t({ en: "No house photo chosen", fa: "عکس خانه انتخاب نشده" })}</div>
              )}
              <figcaption className="px-3 py-1.5 text-xs text-muted-foreground">{role === "view" ? t({ en: "The view", fa: "منظره" }) : t({ en: "The house", fa: "خانه" })}{p && !p.file ? t({ en: " (shown from the site, the copy could not be downloaded)", fa: " (از سایت نمایش داده می‌شود، نسخه‌ای ذخیره نشد)" }) : ""}</figcaption>
            </figure>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Facts", fa: "مشخصات" })}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Fact label={t({ en: "Price", fa: "قیمت" })} value={eur(l.facts.price)} />
              <Fact label={t({ en: "Built", fa: "زیربنا" })} value={m2(l.facts.builtArea)} />
              <Fact label={t({ en: "Land", fa: "زمین" })} value={land(l.facts.plotArea)} />
              <Fact label={t({ en: "€ per built m²", fa: "یورو برای هر متر مربع زیربنا" })} value={eur(ppm)} />
              <Fact label={t({ en: "€ per m² of land", fa: "یورو برای هر متر مربع زمین" })} value={eurSmall(pricePerLandM2(l))} />
              <Fact label={t({ en: "Type", fa: "نوع" })} value={l.facts.propertyType ?? "–"} />
              <Fact label={t({ en: "Bedrooms", fa: "اتاق خواب" })} value={num(l.facts.bedrooms)} />
              <Fact label={t({ en: "Bathrooms", fa: "حمام" })} value={num(l.facts.bathrooms)} />
              <Fact label={t({ en: "Year built", fa: "سال ساخت" })} value={l.facts.yearBuilt ? String(l.facts.yearBuilt) : "–"} />
              <Fact label={t({ en: "Condition", fa: "وضعیت" })} value={l.facts.condition ?? "–"} />
              <Fact label={t({ en: "Energy certificate", fa: "گواهی انرژی" })} value={l.facts.energyCertificate ?? "–"} />
            </CardContent>
          </Card>


          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Your assessment", fa: "ارزیابی شما" })}</CardTitle>
              <CardDescription>{READ_ONLY ? t({ en: "Edit these in the app on your computer.", fa: "این‌ها را در برنامهٔ روی رایانه‌تان ویرایش کنید." }) : "Updates from the site never overwrite these."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {VERDICTS.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => patch({ verdict: v.id as Verdict })}
                    disabled={READ_ONLY}
                    className={cn("rounded-full border px-3 py-1 text-xs", l.verdict === v.id ? "font-semibold text-black" : "text-muted-foreground")}
                    style={l.verdict === v.id ? { backgroundColor: verdictColor(v.id), borderColor: verdictColor(v.id) } : undefined}
                  >
                    {t(v.label)}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} disabled={READ_ONLY} onClick={() => patch({ rating: l.rating === n ? null : n })} aria-label={`${n} stars`}>
                    <Star className={cn("size-5", (l.rating ?? 0) >= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
                  </button>
                ))}
              </div>
              <Textarea rows={5} readOnly={READ_ONLY} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== l.notes && patch({ notes })} placeholder={t({ en: "Your notes: questions for the agent, impressions from a visit, things to check...", fa: "یادداشت‌های شما" })} />
            </CardContent>
          </Card>

          <TrueCost l={l} patch={patch} />
          <DueDiligence l={l} patch={patch} />

          {l.features.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{t({ en: "Features and conditions", fa: "ویژگی‌ها و شرایط" })}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {l.features.map((f) => (
                  <Badge key={f} variant="outline" dir="auto">
                    {f}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}

          {l.description && (
            <Card>
              <CardHeader>
                <CardTitle>{t({ en: "Description", fa: "توضیحات" })}</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground" dir="auto">{l.description}</CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <PriceCard l={l} />
          <PlaceAndClimate l={l} reload={load} />
          <Visits l={l} patch={patch} />
          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "Location", fa: "موقعیت" })}</CardTitle>
              <CardDescription>{t(PRECISION_LABEL[l.location.precision])}{l.location.address ? ` · ${l.location.address}` : ""}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72" dir="ltr">
                {l.location.lat !== null ? (
                  <ListingMap listings={[l]} focus={[l.location.lat, l.location.lng!]} />
                ) : (
                  <p className="text-sm text-muted-foreground">{t({ en: "No position. Import the listing again with the bookmarklet, or the town could not be found.", fa: "موقعیتی ثبت نشده است." })}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{t({ en: "Nearby", fa: "اطراف" })}</CardTitle>
                  <CardDescription>
                    {t({ en: "From OpenStreetMap. Straight-line km and estimated driving time.", fa: "از OpenStreetMap. فاصلهٔ مستقیم به کیلومتر و زمان تقریبی رانندگی." })}
                    {l.location.precision !== "exact" &&
                      t({ en: " Measured from an approximate point, so expect a few km of error.", fa: " از یک نقطهٔ تقریبی اندازه‌گیری شده، پس چند کیلومتر خطا ممکن است." })}
                  </CardDescription>
                </div>
                {!READ_ONLY && (
                  <Button variant="outline" size="sm" onClick={runNearby} disabled={nearbyBusy || l.location.lat === null}>
                    {nearbyBusy ? <Loader2 className="animate-spin" /> : <RefreshCw />} {l.nearby ? "Refresh" : "Look up"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {nearbyBusy && <p className="text-sm text-muted-foreground">Searching OpenStreetMap. This can take up to a minute.</p>}
              {l.nearby?.error && <p className="text-sm text-destructive">{t({ en: "Lookup failed:", fa: "جست‌وجو ناموفق بود:" })} {l.nearby.error}</p>}
              {l.nearby &&
                CATEGORIES.map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                      {c.icon} {t(c.label)} <span className="text-xs font-normal text-muted-foreground">({t(c.hint)})</span>
                    </div>
                    {l.nearby!.places[c.id].length ? (
                      <ul className="space-y-0.5">{l.nearby!.places[c.id].map((p) => <PlaceRow key={`${p.name}${p.lat}`} p={p} />)}</ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">{t({ en: "None found in OpenStreetMap.", fa: "در OpenStreetMap چیزی پیدا نشد." })}</p>
                    )}
                  </div>
                ))}
              {l.nearby && (
                <p className="text-xs text-muted-foreground">
                  {t({ en: "Checked", fa: "بررسی:" })} {daysAgo(l.nearby.computedAt, lang)}.{" "}
                  {t({ en: "OpenStreetMap can miss small shops and new schools, so confirm locally.", fa: "OpenStreetMap ممکن است مغازه‌های کوچک و مدرسه‌های تازه را نداشته باشد، پس در محل هم بررسی کنید." })}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t({ en: "History", fa: "تاریخچه" })}</CardTitle>
              <CardDescription>
                {t({
                  en: `To check for changes, open the listing on ${l.source} and click the “Send to Finca Finder” bookmark again${READ_ONLY ? " while the app runs on your computer." : "."}`,
                  fa: "برای بررسی تغییرات، در برنامهٔ روی رایانه‌تان از «بررسی همه در ایدئالیستا» استفاده کنید.",
                })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 border-s ps-4 text-sm">
                {[...l.history].reverse().map((h, i) => (
                  <li key={i}>
                    <div className="font-medium">
                      {t(
                        h.kind === "added"
                          ? { en: "Added", fa: "افزوده شد" }
                          : h.kind === "edited"
                            ? { en: "Edited by you", fa: "ویرایش توسط شما" }
                            : h.kind === "removed-from-site"
                              ? { en: "Taken off the market", fa: "از بازار خارج شد" }
                              : h.kind === "reparsed"
                                ? { en: "Re-read from the saved page", fa: "خواندن دوباره از صفحهٔ ذخیره‌شده" }
                                : { en: "Updated from the site", fa: "به‌روزرسانی از سایت" },
                      )}
                      <span className="ms-2 text-xs font-normal text-muted-foreground">{new Date(h.date).toLocaleDateString("en-GB")}</span>
                    </div>
                    {Object.entries(h.changes).map(([k, [a, b]]) => (
                      <div key={k} className="text-xs text-muted-foreground">
                        {k}: {k === "price" ? `${eur(a as number)} → ${eur(b as number)}` : typeof b === "object" ? t({ en: "changed", fa: "تغییر کرد" }) : `${String(a ?? "–").slice(0, 60)} → ${String(b).slice(0, 60)}`}
                      </div>
                    ))}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
