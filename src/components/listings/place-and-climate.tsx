"use client";
import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Listing } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { READ_ONLY } from "@/lib/read-only";

const ASPECT: Record<string, { en: string; fa: string }> = {
  N: { en: "north", fa: "شمال" },
  NE: { en: "north-east", fa: "شمال‌شرقی" },
  E: { en: "east", fa: "شرق" },
  SE: { en: "south-east", fa: "جنوب‌شرقی" },
  S: { en: "south", fa: "جنوب" },
  SW: { en: "south-west", fa: "جنوب‌غربی" },
  W: { en: "west", fa: "غرب" },
  NW: { en: "north-west", fa: "شمال‌غربی" },
  flat: { en: "flat", fa: "هموار" },
};
const MONTHS = { en: "JFMAMJJASOND".split(""), fa: ["ژا", "فو", "مار", "آو", "مه", "ژو", "ژوی", "اوت", "سپ", "اک", "نو", "دس"] };

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

/** Driving times to hospital, beach and airports, and the land and climate at the house (decision D028). */
export function PlaceAndClimate({ l, reload }: { l: Listing; reload: () => Promise<void> }) {
  const { t, lang } = useLang();
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    await fetch(`/api/listings/${l.id}/extras`, { method: "POST" });
    await reload();
    setBusy(false);
  }
  const c = l.climate;
  const range = c ? { lo: Math.min(...c.monthly.map((m) => m.min)), hi: Math.max(...c.monthly.map((m) => m.max)) } : null;
  const pos = (v: number) => (range ? ((v - range.lo) / (range.hi - range.lo || 1)) * 100 : 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle>{t({ en: "Travel, land and climate", fa: "سفر، زمین و آب‌وهوا" })}</CardTitle>
            <CardDescription>
              {t({ en: "Driving minutes from OSRM, elevation and weather from Open-Meteo.", fa: "دقیقه‌های رانندگی از OSRM، ارتفاع و آب‌وهوا از Open-Meteo." })}
              {l.location.precision !== "exact" &&
                t({ en: " The position is approximate, so slope and facing describe the area, not the exact plot.", fa: " موقعیت تقریبی است، پس شیب و جهت دربارهٔ محدوده است نه خود زمین." })}
            </CardDescription>
          </div>
          {!READ_ONLY && l.location.lat !== null && (
            <Button variant="outline" size="sm" onClick={run} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} {l.travel || l.climate ? "Refresh" : "Look up"}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!l.travel && !l.terrain && !l.climate && (
          <p className="text-muted-foreground">{t({ en: "Not looked up yet.", fa: "هنوز جست‌وجو نشده است." })}</p>
        )}
        {l.travel && (
          <ul className="space-y-0.5">
            {l.travel.items.map((it) => (
              <li key={it.id} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">
                  {t(it.label)}
                  {(it.id === "hospital" || it.id === "beach") && it.name !== it.label.en ? <span className="text-muted-foreground"> · {it.name}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {it.driveMin !== null ? `${it.driveMin} min · ` : ""}
                  {it.km} km
                </span>
              </li>
            ))}
          </ul>
        )}
        {l.terrain && (
          <div className="grid grid-cols-3 gap-2">
            <Tile label={t({ en: "Elevation", fa: "ارتفاع" })} value={`${l.terrain.elevation} m`} />
            <Tile label={t({ en: "Slope", fa: "شیب" })} value={`${l.terrain.slopePct}%`} />
            <Tile label={t({ en: "Faces", fa: "رو به" })} value={t(ASPECT[l.terrain.aspect] ?? ASPECT.flat)} />
          </div>
        )}
        {c && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Tile label={t({ en: "July highs", fa: "بیشینهٔ ژوئیه" })} value={`${c.julyMax}°C`} />
              <Tile label={t({ en: "January lows", fa: "کمینهٔ ژانویه" })} value={`${c.januaryMin}°C`} />
              <Tile label={t({ en: "Days over 35°C", fa: "روزهای بالای 35 درجه" })} value={`${c.hotDays}`} />
              <Tile label={t({ en: "Frost nights", fa: "شب‌های یخبندان" })} value={`${c.frostDays}`} />
              <Tile label={t({ en: "Rain per year", fa: "باران در سال" })} value={`${c.rainMm} mm`} />
              <Tile label={t({ en: "Sun per year", fa: "آفتاب در سال" })} value={`${c.sunHours} h`} />
            </div>
            {/* Monthly range: a bar from the average low to the average high, one per month, on a shared scale. */}
            <div>
              <p className="mb-1 text-xs text-muted-foreground">
                {t({ en: `Average low to high per month, °C (${range!.lo}° to ${range!.hi}°)`, fa: `میانگین کمینه تا بیشینه در هر ماه، درجه (${range!.lo} تا ${range!.hi})` })}
              </p>
              <div className="flex h-28 items-end gap-1" dir="ltr">
                {c.monthly.map((m, i) => (
                  <div key={i} className="relative flex h-full flex-1 flex-col items-center" title={`${m.min}° – ${m.max}° · ${m.rain} mm`}>
                    <div className="relative w-full flex-1">
                      <div className="absolute inset-x-1 rounded-[4px] bg-[#e76624]" style={{ bottom: `${pos(m.min)}%`, height: `${Math.max(2, pos(m.max) - pos(m.min))}%` }} />
                    </div>
                    <span className="mt-1 text-[9px] text-muted-foreground">{MONTHS[lang][i]}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {t({
                en: `Averages of ${c.period}, ${c.source}. Model data on a few-km grid, so valleys and ridges can differ. Model sunshine hours run higher than weather-station records, so use them to compare houses rather than as an exact figure.`,
                fa: `میانگین ${c.period}، ${c.source}. داده‌های مدل با شبکهٔ چندکیلومتری، پس دره‌ها و ستیغ‌ها ممکن است فرق کنند. ساعت‌های آفتابی مدل بیشتر از ثبت ایستگاه‌هاست، پس از آن برای مقایسهٔ خانه‌ها استفاده کنید نه رقم دقیق.`,
              })}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
