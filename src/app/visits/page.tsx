"use client";
import { useMemo, useState } from "react";
import { Loader2, MapPinned, Navigation } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LLink } from "@/components/layout/llink";
import { useListings } from "@/lib/use-listings";
import { useLang } from "@/lib/i18n";
import { useVerdictColor } from "@/lib/use-verdict-color";
import { eur, shortTown, VERDICT_RANK, verdictOf } from "@/lib/format";
import places from "../../../data/places.json";

interface Day {
  stops: Array<{ id: string; title: string; town: string | null; lat: number; lng: number }>;
  driveMin: number;
  totalMin: number;
}

const hm = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;

/**
 * Visit planner (decision D028). Pick houses and a base; the app orders them into the shortest round trip
 * and splits it into days that fit your limit. Each day opens in Google Maps for navigation.
 */
export default function VisitsPage() {
  const { listings } = useListings();
  const { t } = useLang();
  const color = useVerdictColor();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [base, setBase] = useState<string>(places.places[0].id);
  const [visitMin, setVisitMin] = useState(60);
  const [maxHours, setMaxHours] = useState(8);
  const [days, setDays] = useState<Day[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const all = useMemo(
    () => (listings ?? []).filter((l) => l.location.lat !== null && l.verdict !== "rejected").sort((a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict]),
    [listings],
  );
  // Your shortlist is preselected until you change the selection.
  const chosen = picked ?? all.filter((l) => ["visit", "favourite", "interested"].includes(l.verdict)).map((l) => l.id);
  const toggle = (id: string) => setPicked(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
  const baseOptions = [
    ...places.places.map((p) => ({ id: p.id, label: t(p.label), lat: p.lat, lng: p.lng })),
    ...all.map((l) => ({ id: `house:${l.id}`, label: `${t({ en: "House in", fa: "خانه در" })} ${shortTown(l)}`, lat: l.location.lat!, lng: l.location.lng! })),
  ];
  const b = baseOptions.find((x) => x.id === base) ?? baseOptions[0];

  async function plan() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/trip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: chosen, base: { lat: b.lat, lng: b.lng }, visitMin, maxHours }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setDays(j.days);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  const mapsLink = (d: Day) =>
    `https://www.google.com/maps/dir/${[b, ...d.stops, b].map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("/")}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Visit planner", fa: "برنامه‌ریز بازدید" })}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t({
            en: "Pick the houses to visit and where you stay. The app finds the shortest round trip and splits it into days. Positions that are approximate can be off by a kilometre, so confirm the address with the agent.",
            fa: "خانه‌هایی را که می‌خواهید ببینید و محل اقامتتان را انتخاب کنید. برنامه کوتاه‌ترین مسیر رفت‌وبرگشت را پیدا می‌کند و آن را به چند روز تقسیم می‌کند. موقعیت‌های تقریبی ممکن است یک کیلومتر خطا داشته باشند، پس نشانی را از بنگاه بپرسید.",
          })}
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{t({ en: "Houses", fa: "خانه‌ها" })}</CardTitle>
            <CardDescription>{t({ en: `${chosen.length} chosen. Your shortlist is ticked first.`, fa: `${chosen.length} انتخاب شده. فهرست کوتاه شما از پیش انتخاب شده است.` })}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="max-h-[28rem] space-y-1 overflow-y-auto text-sm">
              {all.map((l) => (
                <li key={l.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-muted">
                    <input type="checkbox" checked={chosen.includes(l.id)} onChange={() => toggle(l.id)} />
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color(l.verdict) }} />
                    <span className="min-w-0 flex-1 truncate">{shortTown(l)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{t(verdictOf(l.verdict).label)}</span>
                    <span className="shrink-0 text-xs tabular-nums">{eur(l.facts.price)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t({ en: "Your days", fa: "روزهای شما" })}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="grid gap-1 text-xs">
                <span className="text-muted-foreground">{t({ en: "Start and end each day at", fa: "شروع و پایان هر روز در" })}</span>
                <select className="h-8 rounded-md border bg-background px-2 text-sm" value={b.id} onChange={(e) => setBase(e.target.value)}>
                  {baseOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                <span className="text-muted-foreground">{t({ en: "Minutes at each house", fa: "دقیقه در هر خانه" })}</span>
                <input type="number" min={15} max={240} className="h-8 rounded-md border bg-background px-2" value={visitMin} onChange={(e) => setVisitMin(Number(e.target.value) || 60)} />
              </label>
              <label className="grid gap-1 text-xs">
                <span className="text-muted-foreground">{t({ en: "Longest day, hours", fa: "طولانی‌ترین روز (ساعت)" })}</span>
                <input type="number" min={3} max={14} className="h-8 rounded-md border bg-background px-2" value={maxHours} onChange={(e) => setMaxHours(Number(e.target.value) || 8)} />
              </label>
            </div>
            <Button onClick={plan} disabled={busy || chosen.length === 0}>
              {busy ? <Loader2 className="animate-spin" /> : <MapPinned />} {t({ en: "Plan the days", fa: "برنامه‌ریزی روزها" })}
            </Button>
            {err && (
              <Alert variant="destructive">
                <AlertDescription>{err}</AlertDescription>
              </Alert>
            )}
            {days?.map((d, i) => (
              <div key={i} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {t({ en: `Day ${i + 1}`, fa: `روز ${i + 1}` })} · {d.stops.length} {t({ en: "houses", fa: "خانه" })}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t({ en: "driving", fa: "رانندگی" })} {hm(d.driveMin)} · {t({ en: "day", fa: "کل روز" })} {hm(d.totalMin)}
                  </span>
                </div>
                <ol className="mt-1 list-decimal space-y-0.5 ps-5">
                  {d.stops.map((s) => (
                    <li key={s.id}>
                      <LLink href={`/listing/${s.id}`} className="hover:underline">
                        {s.town ?? s.title}
                      </LLink>
                    </li>
                  ))}
                </ol>
                <a href={mapsLink(d)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs underline">
                  <Navigation className="size-3" /> {t({ en: "Open the day in Google Maps", fa: "باز کردن این روز در Google Maps" })}
                </a>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
