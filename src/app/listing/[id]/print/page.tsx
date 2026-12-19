"use client";
import { use, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Listing, PlaceCategory } from "@/lib/types";
import { eur, eurSmall, land, m2, photoSrc, pricePerLandM2, pricePerM2, shortTown, verdictOf } from "@/lib/format";
import { trueCost, YEARS } from "@/lib/costs";
import { CHECKLIST, summarise } from "@/data/checklist";
import { useLang } from "@/lib/i18n";

const NEAR: Array<{ id: PlaceCategory; label: { en: string; fa: string } }> = [
  { id: "supermarket", label: { en: "Supermarket", fa: "سوپرمارکت" } },
  { id: "kindergarten", label: { en: "Kindergarten", fa: "مهدکودک" } },
  { id: "school", label: { en: "School", fa: "مدرسه" } },
  { id: "internationalSchool", label: { en: "Intl school", fa: "مدرسهٔ بین‌المللی" } },
];

/**
 * One printable page per house (decision D028). The browser's Print, then Save as PDF, makes the file.
 * Always black on white, whatever the theme, and the site menu is hidden in print.
 */
export default function PrintPage({ params }: PageProps<"/listing/[id]/print">) {
  const { id } = use(params);
  const { t } = useLang();
  const [l, setL] = useState<Listing | null>(null);
  useEffect(() => {
    void (async () => setL(await (await fetch(`/api/listings/${id}`, { cache: "no-store" })).json()))();
  }, [id]);
  if (!l) return null;
  const c = trueCost(l);
  const s = summarise(l);
  const problems = CHECKLIST.flatMap((g) => g.items).filter((it) => l.checklist?.[it.id]?.status === "problem");
  const row = (k: string, v: string) => (
    <div key={k} className="flex justify-between gap-2 border-b border-neutral-200 py-0.5">
      <span className="text-neutral-500">{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );

  return (
    <div className="mx-auto max-w-[190mm] bg-white p-6 text-[11px] leading-snug text-black print:max-w-none print:p-0">
      <div className="mb-3 flex justify-end print:hidden">
        <Button onClick={() => window.print()}>
          <Printer /> {t({ en: "Print or save as PDF", fa: "چاپ یا ذخیره به‌صورت PDF" })}
        </Button>
      </div>
      <header className="flex items-start justify-between gap-4 border-b-2 border-black pb-2">
        <div>
          <h1 className="text-lg font-bold" dir="auto">{l.title}</h1>
          <p className="text-neutral-600">
            {[shortTown(l), l.location.district, l.location.province].filter(Boolean).join(" · ")} · {t(verdictOf(l.verdict).label)}
            {l.rating ? ` · ${"★".repeat(l.rating)}` : ""}
          </p>
        </div>
        <div className="text-end">
          <div className="text-xl font-bold">{eur(l.facts.price)}</div>
          <div className="text-neutral-600">{eur(pricePerM2(l))}/m²</div>
        </div>
      </header>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["view", "house"] as const).map((role) => {
          const p = l.photos.find((x) => x.role === role);
          return p ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={role} src={photoSrc(p)} alt="" className="aspect-[4/3] w-full rounded object-cover" />
          ) : (
            <div key={role} className="aspect-[4/3] rounded bg-neutral-100" />
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-4">
        <section>
          <h2 className="mb-1 font-bold">{t({ en: "Facts", fa: "مشخصات" })}</h2>
          {row(t({ en: "Built", fa: "زیربنا" }), m2(l.facts.builtArea))}
          {row(t({ en: "Land", fa: "زمین" }), land(l.facts.plotArea))}
          {row(t({ en: "€ per m² land", fa: "یورو هر متر زمین" }), eurSmall(pricePerLandM2(l)))}
          {row(t({ en: "Bedrooms", fa: "خواب" }), String(l.facts.bedrooms ?? "–"))}
          {row(t({ en: "Bathrooms", fa: "حمام" }), String(l.facts.bathrooms ?? "–"))}
          {row(t({ en: "Type", fa: "نوع" }), l.facts.propertyType ?? "–")}
          {row(t({ en: "Energy", fa: "انرژی" }), l.facts.energyCertificate ?? "–")}
          {l.terrain && row(t({ en: "Elevation, slope", fa: "ارتفاع، شیب" }), `${l.terrain.elevation} m, ${l.terrain.slopePct}% ${l.terrain.aspect}`)}
        </section>
        <section>
          <h2 className="mb-1 font-bold">{t({ en: "True cost", fa: "هزینهٔ واقعی" })}</h2>
          {c && (
            <>
              {row(t({ en: "Buying costs", fa: "هزینه‌های خرید" }), eur(c.buying))}
              {row(t({ en: "Renovation", fa: "بازسازی" }), eur(c.renovation))}
              {row(t({ en: "Cash at the start", fa: "پول لازم در آغاز" }), eur(c.upfront))}
              {row(t({ en: "Yearly costs", fa: "هزینه‌های سالانه" }), eur(c.yearly.total))}
              {row(t({ en: `Total over ${YEARS} years`, fa: `جمع ${YEARS} سال` }), eur(c.tenYears))}
            </>
          )}
          {l.climate && (
            <>
              <h2 className="mt-2 mb-1 font-bold">{t({ en: "Climate", fa: "آب‌وهوا" })} ({l.climate.period})</h2>
              {row(t({ en: "July highs / January lows", fa: "بیشینهٔ ژوئیه / کمینهٔ ژانویه" }), `${l.climate.julyMax}° / ${l.climate.januaryMin}°`)}
              {row(t({ en: "Days over 35° / frost nights", fa: "روز بالای 35 / شب یخبندان" }), `${l.climate.hotDays} / ${l.climate.frostDays}`)}
              {row(t({ en: "Rain / sun per year", fa: "باران / آفتاب در سال" }), `${l.climate.rainMm} mm / ${l.climate.sunHours} h`)}
            </>
          )}
        </section>
        <section>
          <h2 className="mb-1 font-bold">{t({ en: "Driving times", fa: "زمان رانندگی" })}</h2>
          {NEAR.map((n) => {
            const p = l.nearby?.places[n.id]?.[0];
            return row(t(n.label), p ? `${p.driveMin ?? "?"} min · ${p.km} km` : "–");
          })}
          {l.travel?.items.map((it) => row(t(it.label), `${it.driveMin ?? "?"} min · ${it.km} km`))}
        </section>
      </div>

      <section className="mt-3">
        <h2 className="mb-1 font-bold">
          {t({ en: "Due diligence", fa: "بررسی‌های پیش از خرید" })}: {s.done}/{s.total} {t({ en: "checked", fa: "بررسی شده" })}, {s.problems} {t({ en: "problem(s)", fa: "مشکل" })}
        </h2>
        {problems.length > 0 && (
          <ul className="list-disc ps-4">
            {problems.map((it) => (
              <li key={it.id}>
                {t(it.title)}
                {l.checklist?.[it.id]?.note ? `: ${l.checklist[it.id].note}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(l.notes || l.visits?.length) && (
        <section className="mt-3">
          <h2 className="mb-1 font-bold">{t({ en: "Notes and visits", fa: "یادداشت‌ها و بازدیدها" })}</h2>
          {l.notes && <p className="whitespace-pre-line" dir="auto">{l.notes}</p>}
          {[...(l.visits ?? [])].sort((a, b) => a.date.localeCompare(b.date)).map((v, i) => (
            <p key={i} dir="auto">
              <b>{v.date}</b> {v.text}
            </p>
          ))}
        </section>
      )}

      <footer className="mt-4 border-t border-neutral-300 pt-1 text-[9px] text-neutral-500">
        {l.url} · Spain Finca Finder · {new Date().toLocaleDateString("en-GB")}
      </footer>
    </div>
  );
}
