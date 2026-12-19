"use client";
import { useRouter } from "next/navigation";
import { CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import type { Listing } from "@/lib/types";
import { eur, land, m2, pricePerM2, shortTown, VERDICT_RANK, verdictOf } from "@/lib/format";
import { median } from "@/lib/prices";
import { useLang } from "@/lib/i18n";
import { useVerdictColor } from "@/lib/use-verdict-color";
import { logTicks } from "./measures";

interface Point {
  id: string;
  x: number;
  y: number;
  town: string;
  label: string;
  l: Listing;
}

/**
 * Price against land (decision D027). Land is on a log scale because it spans 300 m² to 9 ha in your houses,
 * and a straight scale squeezed all but one house into a corner. Thin lines at the median price and median land
 * split the chart into four areas. All dots have the same size, and only your shortlisted houses get a name label.
 */
export function ValueMap({ list }: { list: Listing[] }) {
  const { t, href } = useLang();
  const router = useRouter();
  const color = useVerdictColor();
  const pts: Point[] = list
    .filter((l) => l.facts.price && l.facts.plotArea)
    // Shortlisted houses are drawn last, so an undecided grey dot never covers one.
    .sort((a, b) => VERDICT_RANK[b.verdict] - VERDICT_RANK[a.verdict])
    .map((l) => {
      const town = shortTown(l);
      return { id: l.id, x: l.facts.plotArea!, y: l.facts.price!, town, label: l.verdict === "new" || l.verdict === "rejected" ? "" : town, l };
    });
  if (pts.length < 2) return <p className="text-sm text-muted-foreground">{t({ en: "Needs at least two houses with a price and a land size.", fa: "دست‌کم دو خانه با قیمت و اندازهٔ زمین لازم است." })}</p>;

  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const xMin = Math.min(...xs) / 1.6;
  const xMax = Math.max(...xs) * 1.6;
  const pad = (Math.max(...ys) - Math.min(...ys)) * 0.12 || 20000;
  const yMin = Math.floor((Math.min(...ys) - pad) / 10000) * 10000;
  const yMax = Math.ceil((Math.max(...ys) + pad) / 10000) * 10000;
  const mx = median(xs)!;
  const my = median(ys)!;

  return (
    <div className="space-y-2">
      <div className="relative h-80" dir="ltr">
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 20, bottom: 24, left: 8 }}>
            <CartesianGrid stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis
              type="number"
              dataKey="x"
              scale="log"
              domain={[xMin, xMax]}
              ticks={logTicks(xMin, xMax)}
              tickFormatter={(v: number) => land(v)}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              stroke="var(--border)"
              allowDataOverflow
              label={{ value: t({ en: "Land (log scale)", fa: "زمین (مقیاس لگاریتمی)" }), position: "insideBottom", offset: -14, fontSize: 11, fill: "var(--muted-foreground)" }}
            />
            <YAxis
              type="number"
              dataKey="y"
              domain={[yMin, yMax]}
              tickFormatter={(v: number) => `${Math.round(v / 1000)}k €`}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              stroke="var(--border)"
              width={58}
            />
            <ReferenceLine x={mx} stroke="var(--muted-foreground)" strokeOpacity={0.5} />
            <ReferenceLine y={my} stroke="var(--muted-foreground)" strokeOpacity={0.5} />
            <Tooltip
              cursor={false}
              content={({ payload }) => {
                const p = payload?.[0]?.payload as Point | undefined;
                if (!p) return null;
                return (
                  <div className="rounded-md border bg-popover p-2 text-xs text-popover-foreground shadow-md">
                    <div className="text-sm font-semibold">{eur(p.y)}</div>
                    <div className="text-muted-foreground">{p.town}</div>
                    <div>
                      {land(p.x)} · {m2(p.l.facts.builtArea)} · {eur(pricePerM2(p.l))}/m²
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="inline-block h-0.5 w-3" style={{ backgroundColor: color(p.l.verdict) }} />
                      {t(verdictOf(p.l.verdict).label)}
                    </div>
                  </div>
                );
              }}
            />
            <Scatter
              data={pts}
              onClick={(p: { id?: string; payload?: Point }) => router.push(href(`/listing/${p.payload?.id ?? p.id}`))}
              shape={(props: { cx?: number; cy?: number; payload?: Point }) => (
                <g style={{ cursor: "pointer" }}>
                  {/* Transparent 24px hit area so the dot is easy to hover and click. */}
                  <circle cx={props.cx} cy={props.cy} r={12} fill="transparent" />
                  <circle cx={props.cx} cy={props.cy} r={5.5} fill={color(props.payload!.l.verdict)} stroke="var(--card)" strokeWidth={2} />
                </g>
              )}
            >
              <LabelList dataKey="label" position="top" offset={9} style={{ fontSize: 11, fill: "var(--foreground)" }} />
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">
        {t({
          en: `The lines mark the median price (${eur(my)}) and median land (${land(mx)}) of the houses shown. Click a dot to open the house.`,
          fa: `خط‌ها میانهٔ قیمت (${eur(my)}) و میانهٔ زمین (${land(mx)}) خانه‌های نمایش‌داده‌شده را نشان می‌دهند. برای باز کردن خانه روی نقطه بزنید.`,
        })}
      </p>
    </div>
  );
}
