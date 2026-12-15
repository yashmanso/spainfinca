"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLang, type Lang } from "@/lib/i18n";
import { budgetCeiling, budgetFloor, sumTokens, tokensByPhase } from "@/app/api/progress/parse";
import type { ProgressData } from "@/app/api/progress/parse";
import { fmtTokens, nf } from "./format";

const ACTUAL = "#2563eb";
const ESTIMATE = "#d97706";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

const range = (lang: Lang, r: [number, number] | null) => (r ? `${nf(lang).format(r[0])} to ${nf(lang).format(r[1])}` : "-");

export function TokenPanel({ data }: { data: ProgressData }) {
  const { lang, t } = useLang();
  const totals = sumTokens(data.steps);
  const ceiling = budgetCeiling(data.budget);
  const floor = budgetFloor(data.budget);
  const rows = tokensByPhase(data.phases, data.steps);
  const scale = Math.max(ceiling ?? 0, totals.total, 1);
  const pct = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  const over = ceiling !== null && totals.total > ceiling;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t({ en: "Total used", sv: "Totalt förbrukat" })} value={fmtTokens(lang, totals.total)} sub={t({ en: "tokens", sv: "tokens" })} />
        <Stat label={t({ en: "Actual (sub-agents)", sv: "Faktiskt (underagenter)" })} value={fmtTokens(lang, totals.actual)} sub={t({ en: "measured by the harness", sv: "uppmätt av körmiljön" })} />
        <Stat label={t({ en: "Estimate (main session)", sv: "Uppskattat (huvudsession)" })} value={fmtTokens(lang, totals.estimate, true)} sub={t({ en: "includes steps with mixed figures", sv: "inkluderar steg med blandade siffror" })} />
        <Stat
          label={t({ en: "Planned ranges", sv: "Planerade intervall" })}
          value={ceiling !== null ? `${nf(lang).format(floor ?? 0)} - ${nf(lang).format(ceiling)}` : "-"}
          sub={t({ en: "research plus build", sv: "research plus bygge" })}
        />
      </div>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3 border-b py-1">
          <dt className="text-muted-foreground">{t({ en: "Research estimate", sv: "Researchuppskattning" })}</dt>
          <dd className="tabular-nums">{range(lang, data.budget.researchEstimate)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-b py-1">
          <dt className="text-muted-foreground">{t({ en: "Build estimate", sv: "Bygguppskattning" })}</dt>
          <dd className="tabular-nums">{range(lang, data.budget.buildEstimate)}</dd>
        </div>
      </dl>

      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>{t({ en: "Used versus the top of the combined range", sv: "Förbrukat jämfört med toppen av det samlade intervallet" })}</span>
          <span className="tabular-nums">
            {fmtTokens(lang, totals.total)} / {ceiling !== null ? nf(lang).format(ceiling) : "-"}
            {ceiling ? ` (${Math.round((totals.total / ceiling) * 100)}%)` : ""}
          </span>
        </div>
        <div
          className="relative h-4 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={ceiling ?? totals.total}
          aria-valuenow={totals.total}
        >
          <div className="absolute inset-y-0 left-0 flex" style={{ width: pct(totals.total) }}>
            <div className="h-full" style={{ width: totals.total ? `${(totals.actual / totals.total) * 100}%` : 0, background: ACTUAL }} />
            <div className="h-full flex-1" style={{ background: ESTIMATE }} />
          </div>
          {floor !== null && <div className="absolute inset-y-0 w-px bg-foreground/50" style={{ left: pct(floor) }} title={t({ en: "Bottom of combined range", sv: "Botten av det samlade intervallet" })} />}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><i className="inline-block size-2 rounded-full" style={{ background: ACTUAL }} />{t({ en: "actual", sv: "faktiskt" })}</span>
          <span className="flex items-center gap-1"><i className="inline-block size-2 rounded-full" style={{ background: ESTIMATE }} />{t({ en: "estimate", sv: "uppskattat" })}</span>
          <span>{t({ en: "Thin line marks the bottom of the combined range.", sv: "Den tunna linjen visar botten av det samlade intervallet." })}</span>
          {over && <span className="font-medium text-destructive">{t({ en: "Above the planned range.", sv: "Över det planerade intervallet." })}</span>}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">{t({ en: "Tokens per phase", sv: "Tokens per fas" })}</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.15} />
              <XAxis dataKey="phase" tick={{ fill: "currentColor", fontSize: 12 }} stroke="currentColor" strokeOpacity={0.4} />
              <YAxis
                tick={{ fill: "currentColor", fontSize: 12 }}
                stroke="currentColor"
                strokeOpacity={0.4}
                width={48}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                formatter={(v) => nf(lang).format(Number(v))}
                contentStyle={{ background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                cursor={{ fill: "currentColor", fillOpacity: 0.08 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="actual" name={t({ en: "Actual", sv: "Faktiskt" })} stackId="a" fill={ACTUAL} />
              <Bar dataKey="estimate" name={t({ en: "Estimate", sv: "Uppskattat" })} stackId="a" fill={ESTIMATE} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
