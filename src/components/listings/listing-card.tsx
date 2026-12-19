"use client";
import { LLink as Link } from "@/components/layout/llink";
import { useLang } from "@/lib/i18n";
import { Baby, Globe2, GraduationCap, ImageOff, MapPin, ShoppingCart } from "lucide-react";
import { useVerdictColor } from "@/lib/use-verdict-color";
import type { PlaceCategory } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import type { Listing } from "@/lib/types";
import { eur, eurSmall, land, m2, photoSrc, pricePerLandM2, pricePerM2, verdictOf } from "@/lib/format";
import { cn } from "@/lib/utils";
import { priceChange } from "@/lib/prices";

function Photo({ l, role }: { l: Listing; role: "view" | "house" }) {
  const { t } = useLang();
  const name = role === "view" ? t({ en: "View", fa: "منظره" }) : t({ en: "House", fa: "خانه" });
  const p = l.photos.find((x) => x.role === role);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
      {p ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoSrc(p)} alt={name} className="size-full object-cover" loading="lazy" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <ImageOff className="size-5" />
        </div>
      )}
      <span className="absolute start-1 bottom-1 rounded bg-black/60 px-1.5 text-[10px] text-white">{name}</span>
    </div>
  );
}

export function ListingCard({ l, selected, onHover }: { l: Listing; selected?: boolean; onHover?: (id: string | null) => void }) {
  const { t } = useLang();
  const v = verdictOf(l.verdict);
  const color = useVerdictColor();
  const ppm = pricePerM2(l);
  const change = priceChange(l);
  return (
    <Link
      href={`/listing/${l.id}`}
      onMouseEnter={() => onHover?.(l.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn("block rounded-lg border bg-card p-3 transition-colors hover:border-foreground/30", selected && "border-foreground/50")}
    >
      <div className="grid grid-cols-2 gap-2">
        <Photo l={l} role="view" />
        <Photo l={l} role="house" />
      </div>
      <div className="mt-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-lg font-semibold tabular-nums">{eur(l.facts.price)}</div>
          <div className="truncate text-sm" dir="auto">{l.title}</div>
        </div>
        <Badge style={{ backgroundColor: color(l.verdict), color: "#0b0b0b" }}>{t(v.label)}</Badge>
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
        <span>{m2(l.facts.builtArea)} {t({ en: "built", fa: "زیربنا" })}</span>
        <span>{land(l.facts.plotArea)} {t({ en: "land", fa: "زمین" })}</span>
        {l.facts.bedrooms !== null && <span>{l.facts.bedrooms} {t({ en: "bed", fa: "خواب" })}</span>}
        {ppm && <span>{eur(ppm)}/m² {t({ en: "built", fa: "زیربنا" })}</span>}
        {pricePerLandM2(l) !== null && <span>{eurSmall(pricePerLandM2(l))}/m² {t({ en: "land", fa: "زمین" })}</span>}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <MapPin className="size-3" />
          {[l.location.municipality, l.location.province].filter(Boolean).join(", ") || l.location.district || t({ en: "Unknown place", fa: "مکان نامشخص" })}
        </span>
        {!l.activeOnSite && <Badge variant="destructive">{t({ en: "Off the market", fa: "از بازار خارج شده" })}</Badge>}
        {change && (
          <Badge variant="outline" className={change.pct < 0 ? "border-emerald-500/50 text-emerald-500" : "border-amber-500/50 text-amber-500"}>
            {change.pct < 0 ? t({ en: "Dropped", fa: "کاهش" }) : t({ en: "Rose", fa: "افزایش" })} {Math.abs(change.pct)}%
          </Badge>
        )}
      </div>
      {l.nearby && !l.nearby.error && <NearbyRow l={l} />}
    </Link>
  );
}

const NEARBY: Array<{ id: PlaceCategory; icon: React.ReactNode; label: { en: string; fa: string } }> = [
  { id: "supermarket", icon: <ShoppingCart className="size-3" />, label: { en: "Supermarket", fa: "سوپرمارکت" } },
  { id: "kindergarten", icon: <Baby className="size-3" />, label: { en: "Kindergarten", fa: "مهدکودک" } },
  { id: "school", icon: <GraduationCap className="size-3" />, label: { en: "School", fa: "مدرسه" } },
  { id: "internationalSchool", icon: <Globe2 className="size-3" />, label: { en: "Intl school", fa: "مدرسهٔ بین‌المللی" } },
];

/** Nearest supermarket, kindergarten, school and international school, with driving minutes when known (decision D027). */
function NearbyRow({ l }: { l: Listing }) {
  const { t } = useLang();
  return (
    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 border-t pt-2 text-xs text-muted-foreground">
      {NEARBY.map((c) => {
        const p = l.nearby!.places[c.id][0];
        return (
          <span key={c.id} className="flex min-w-0 items-center gap-1" title={p ? `${t(c.label)}: ${p.name}` : t(c.label)}>
            {c.icon}
            <span className="truncate">{t(c.label)}</span>
            <span className="ms-auto shrink-0 tabular-nums text-foreground">{p ? (p.driveMin !== null ? `${p.driveMin}′` : `${p.km} km`) : "–"}</span>
          </span>
        );
      })}
    </div>
  );
}
