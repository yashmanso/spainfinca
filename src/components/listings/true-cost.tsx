"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CostInputs, Listing } from "@/lib/types";
import { trueCost, YEARS } from "@/lib/costs";
import { eur } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { READ_ONLY } from "@/lib/read-only";

/** True cost of one house (decision D028): what you pay at the start and over 10 years. */
export function TrueCost({ l, patch }: { l: Listing; patch: (b: Partial<Listing>) => Promise<void> }) {
  const { t } = useLang();
  const c = trueCost(l);
  if (!c) return null;
  const est = (k: string) => (c.estimated.includes(k) ? <span className="ms-1 text-[10px] text-sky-400">{t({ en: "typical", fa: "معمول" })}</span> : null);
  const input = (k: keyof CostInputs, label: { en: string; fa: string }) => (
    <label className="grid gap-1 text-xs">
      <span className="text-muted-foreground">{t(label)}</span>
      <input
        inputMode="numeric"
        className="h-8 rounded-md border bg-background px-2 tabular-nums"
        defaultValue={l.costs?.[k] ?? ""}
        placeholder={t({ en: "typical", fa: "معمول" })}
        onBlur={(e) => {
          const v = e.target.value.replace(/\D/g, "");
          const n = v === "" ? null : Number(v);
          if (n !== (l.costs?.[k] ?? null)) void patch({ costs: { ...(l.costs ?? { renovation: null, ibi: null, insurance: null, maintenance: null }), [k]: n } });
        }}
      />
    </label>
  );
  const row = (label: { en: string; fa: string }, value: number, k?: string) => (
    <div key={label.en} className="flex justify-between gap-2 text-sm">
      <span className="text-muted-foreground">
        {t(label)}
        {k && est(k)}
      </span>
      <span className="tabular-nums">{eur(value)}</span>
    </div>
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t({ en: "True cost", fa: "هزینهٔ واقعی" })}</CardTitle>
        <CardDescription>
          {t({
            en: "Price plus buying costs, renovation and the yearly costs of owning it. Values marked typical are estimates until you enter your own.",
            fa: "قیمت به‌علاوهٔ هزینه‌های خرید، بازسازی و هزینه‌های سالانهٔ مالکیت. مقادیر «معمول» تخمین‌اند تا رقم خودتان را وارد کنید.",
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border p-2">
            <div className="text-xs text-muted-foreground">{t({ en: "Cash at the start", fa: "پول لازم در آغاز" })}</div>
            <div className="text-xl font-semibold">{eur(c.upfront)}</div>
          </div>
          <div className="rounded-lg border p-2">
            <div className="text-xs text-muted-foreground">{t({ en: `Total over ${YEARS} years`, fa: `جمع در ${YEARS} سال` })}</div>
            <div className="text-xl font-semibold">{eur(c.tenYears)}</div>
          </div>
        </div>
        <div className="space-y-1">
          {row({ en: "Price", fa: "قیمت" }, c.price)}
          {row({ en: "Buying costs (tax, notary, lawyer, surveys)", fa: "هزینه‌های خرید (مالیات، دفترخانه، وکیل، نقشه‌برداری)" }, c.buying)}
          {row({ en: "Renovation", fa: "بازسازی" }, c.renovation, "renovation")}
          <div className="border-t pt-1" />
          {row({ en: "IBI per year", fa: "IBI در سال" }, c.yearly.ibi, "ibi")}
          {row({ en: "Waste (basura) per year", fa: "زباله (basura) در سال" }, c.yearly.basura)}
          {row({ en: "Insurance per year", fa: "بیمه در سال" }, c.yearly.insurance, "insurance")}
          {row({ en: "Maintenance per year", fa: "نگهداری در سال" }, c.yearly.maintenance, "maintenance")}
        </div>
        {!READ_ONLY && (
          <div className="grid grid-cols-2 gap-2 border-t pt-3">
            {input("renovation", { en: "Your renovation budget €", fa: "بودجهٔ بازسازی (یورو)" })}
            {input("ibi", { en: "IBI € per year (from the receipt)", fa: "IBI در سال" })}
            {input("insurance", { en: "Insurance € per year", fa: "بیمه در سال" })}
            {input("maintenance", { en: "Maintenance € per year", fa: "نگهداری در سال" })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
