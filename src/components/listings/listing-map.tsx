"use client";
import { Fragment, useEffect } from "react";
import { Circle, CircleMarker, LayersControl, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { useTheme } from "next-themes";
import { LLink as Link } from "@/components/layout/llink";
import { useLang } from "@/lib/i18n";
import { useVerdictColor } from "@/lib/use-verdict-color";
import type { Listing } from "@/lib/types";
import { eur, land, m2, photoSrc, PRECISION_LABEL } from "@/lib/format";

/** Centre of Andalusia, roughly between Granada, Málaga and Almería. */
const ANDALUSIA: [number, number] = [37.2, -4.3];

function FitBounds({ points, focus }: { points: Array<[number, number]>; focus?: [number, number] | null }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join(";");
  useEffect(() => {
    if (focus) map.setView(focus, 12);
    else if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 12 });
    else if (points.length === 1) map.setView(points[0], 11);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, focus?.[0], focus?.[1], map]);
  return null;
}

export default function ListingMap({
  listings,
  focus,
  height = "100%",
  onSelect,
}: {
  listings: Listing[];
  focus?: [number, number] | null;
  height?: string;
  onSelect?: (id: string) => void;
}) {
  const { resolvedTheme } = useTheme();
  const { t, fa } = useLang();
  const verdictColor = useVerdictColor();
  const dark = resolvedTheme !== "light";
  const placed = listings.filter((l) => l.location.lat !== null && l.location.lng !== null);
  const points = placed.map((l) => [l.location.lat!, l.location.lng!] as [number, number]);

  return (
    <MapContainer center={ANDALUSIA} zoom={7} scrollWheelZoom style={{ height, width: "100%" }} className="rounded-lg border">
      {/* No API key needed for either layer (decision D009). In dark mode the street map is inverted with CSS (.map-dark in globals.css). */}
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name={t({ en: "Map", fa: "نقشه" })}>
          <TileLayer
            className={dark ? "map-dark" : undefined}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name={t({ en: "Satellite", fa: "ماهواره" })}>
          <TileLayer
            attribution="Imagery &copy; Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      <FitBounds points={points} focus={focus} />
      {placed.map((l) => {
        const pos: [number, number] = [l.location.lat!, l.location.lng!];
        const color = verdictColor(l.verdict);
        const house = l.photos.find((p) => p.role === "house") ?? l.photos[0];
        const popup = (
          <Popup>
            <div className="w-56 space-y-1 text-xs" dir={fa ? "rtl" : "ltr"}>
              {house && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoSrc(house)} alt="" className="h-28 w-full rounded object-cover" />
              )}
              <div className="font-semibold">{eur(l.facts.price)}</div>
              <div dir="auto">{l.title}</div>
              <div>
                {m2(l.facts.builtArea)} {t({ en: "built", fa: "زیربنا" })} · {land(l.facts.plotArea)} {t({ en: "land", fa: "زمین" })}
              </div>
              <div className="opacity-70">{t(PRECISION_LABEL[l.location.precision])}</div>
              <Link href={`/listing/${l.id}`} className="font-medium underline">
                {t({ en: "Open details", fa: "مشاهدهٔ جزئیات" })}
              </Link>
            </div>
          </Popup>
        );
        const events = { click: () => onSelect?.(l.id) };
        if (l.location.precision === "exact")
          return (
            <CircleMarker key={l.id} center={pos} radius={9} eventHandlers={events} pathOptions={{ color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95 }}>
              {popup}
            </CircleMarker>
          );
        // Approximate or town-only: a dashed area plus a hollow marker that stays visible when zoomed out.
        return (
          <Fragment key={l.id}>
            <Circle
              center={pos}
              radius={l.location.precision === "town" ? 2500 : 900}
              interactive={false}
              pathOptions={{ color, weight: 1.5, dashArray: "6 6", fillColor: color, fillOpacity: 0.18 }}
            />
            <CircleMarker center={pos} radius={8} eventHandlers={events} pathOptions={{ color, weight: 3, dashArray: "3 3", fillColor: color, fillOpacity: 0.35 }}>
              {popup}
            </CircleMarker>
          </Fragment>
        );
      })}
    </MapContainer>
  );
}
