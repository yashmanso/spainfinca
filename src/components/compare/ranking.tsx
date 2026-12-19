"use client";
import { useState } from "react";
import type { Listing } from "@/lib/types";
import { shortTown, verdictOf } from "@/lib/format";
import { median } from "@/lib/prices";
import { useLang } from "@/lib/i18n";
import { useVerdictColor } from "@/lib/use-verdict-color";
import { LLink } from "@/components/layout/llink";
import { cn } from "@/lib/utils";
import { MEASURES, rank } from "./measures";

/**
 * One bar per house for the chosen measure, best first, with a median line (decision D027).
 * Bars on one baseline compare far more exactly than positions in a scatter, so this answers
 * "which is cheapest per m²" or "which is closest to a school" at a glance.
 */
export function Ranking({ list }: { list: Listing[] }) {
  const { t } = useLang();
  const color = useVerdictColor();
  const [id, setId] = useState("ppm");
  const m = MEASURES.find((x) => x.id === id) ?? MEASURES[0];
  const rows = rank(list, m);
  const values = rows.map((r) => r.v).filter((v): v is number => v !== null);
  const max = Math.max(...values, 1);
  const med = median(values);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t({ en: "Measure", fa: "معیار" })}>
        {MEASURES.map((x) => (
          <button
            key={x.id}
            role="radio"
            aria-checked={x.id === id}
            onClick={() => setId(x.id)}
            className={cn("rounded-full border px-2.5 py-0.5 text-xs", x.id === id ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
          >
            {t(x.label)}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {m.better === "lower" ? t({ en: "Lowest first.", fa: "کمترین اول." }) : t({ en: "Highest first.", fa: "بیشترین اول." })}{" "}
        {med !== null && t({ en: `The line marks the median, ${m.format(med)}.`, fa: `خط، میانه را نشان می‌دهد: ${m.format(med)}.` })}
      </p>
      <ol className="space-y-1">
        {rows.map(({ l, v }, i) => (
          <li key={l.id} className="grid grid-cols-[1.5rem_minmax(0,9rem)_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm sm:grid-cols-[1.5rem_minmax(0,14rem)_minmax(0,1fr)_5.5rem]">
            <span className="text-end text-xs text-muted-foreground tabular-nums">{v === null ? "" : i + 1}</span>
            <LLink href={`/listing/${l.id}`} className="flex min-w-0 items-center gap-1.5 hover:underline" title={l.title}>
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color(l.verdict) }} aria-hidden />
              <span className="truncate">{shortTown(l)}</span>
              {l.verdict !== "new" && <span className="hidden shrink-0 text-[10px] text-muted-foreground lg:inline">{t(verdictOf(l.verdict).label)}</span>}
            </LLink>
            <div className="relative h-3.5">
              {v !== null && (
                <div className="absolute inset-y-0 start-0 rounded-e-[4px]" style={{ width: `${Math.max(1.5, (v / max) * 100)}%`, backgroundColor: color(l.verdict) }} />
              )}
              {med !== null && <div className="absolute -inset-y-0.5 w-px bg-foreground/50" style={{ insetInlineStart: `${(med / max) * 100}%` }} aria-hidden />}
            </div>
            <span className="text-end text-xs tabular-nums">{v === null ? "–" : m.format(v)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
