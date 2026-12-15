"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, CheckCircle2, CircleAlert, ExternalLink, OctagonAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buyingCosts, MOVING, PROCESS, RENTING, RESIDENT_TAXES, RURAL_FLAGS, type Note, type Source, type Status } from "@/data/guide";
import { eur } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Record<Status, { label: string; cls: string; tip: string }> = {
  checked: { label: "Checked", cls: "border-emerald-500/50 text-emerald-500", tip: "Consistent across official or several independent sources" },
  confirm: { label: "Confirm", cls: "border-amber-500/50 text-amber-500", tip: "Sources disagree or are secondary. Confirm with your lawyer or gestor" },
  estimate: { label: "Typical", cls: "border-sky-500/50 text-sky-400", tip: "A typical range or practice, not a fixed rule" },
};

function StatusBadge({ s }: { s: Status }) {
  return (
    <Badge variant="outline" className={STATUS[s].cls} title={STATUS[s].tip}>
      {STATUS[s].label}
    </Badge>
  );
}

function Sources({ list }: { list: Source[] }) {
  if (!list.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {list.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
          <ExternalLink className="size-3" /> {s.label}
        </a>
      ))}
    </div>
  );
}

const COLORS = ["#f59e0b", "#a78bfa", "#60a5fa", "#34d399", "#f472b6", "#94a3b8", "#fb7185"];

function CostCalculator() {
  const [price, setPrice] = useState("250000");
  const [newBuild, setNewBuild] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [rural, setRural] = useState(true);
  const p = Number(price) || 0;
  const lines = useMemo(() => buyingCosts(p, { newBuild, reducedItp: reduced, rural }), [p, newBuild, reduced, rural]);
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const row = Object.fromEntries(lines.map((l) => [l.label, l.amount]));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>What buying will cost on top of the price</CardTitle>
          <CardDescription>Change the price and options. Taxes are exact rates. Fees are typical amounts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="grid gap-1">
              <Label htmlFor="price">Price (€)</Label>
              <Input id="price" inputMode="numeric" className="w-40" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={rural} onChange={(e) => setRural(e.target.checked)} /> Rural finca (add surveys)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={newBuild} onChange={(e) => setNewBuild(e.target.checked)} /> New build from a developer
            </label>
            <label className={cn("flex items-center gap-2 text-sm", newBuild && "opacity-40")}>
              <input type="checkbox" disabled={newBuild} checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduced ITP group (≤ €150k)
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Extra costs</div>
              <div className="text-2xl font-semibold tabular-nums">{eur(total)}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">As share of price</div>
              <div className="text-2xl font-semibold tabular-nums">{p ? ((total / p) * 100).toFixed(1) : "–"}%</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Cash needed without mortgage</div>
              <div className="text-2xl font-semibold tabular-nums">{eur(p + total)}</div>
            </div>
          </div>
          <div className="h-24">
            <ResponsiveContainer>
              <BarChart data={[row]} layout="vertical" margin={{ left: 0, right: 0 }}>
                <XAxis type="number" hide domain={[0, total || 1]} />
                <YAxis type="category" dataKey={() => ""} hide />
                <Tooltip formatter={(v) => eur(Number(v))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 }} />
                {lines.map((l, i) => (
                  <Bar key={l.label} dataKey={l.label} stackId="a" fill={COLORS[i % COLORS.length]} radius={i === 0 ? [6, 0, 0, 6] : i === lines.length - 1 ? [0, 6, 6, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2">
            {lines.map((l, i) => (
              <li key={l.label} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 size-3 shrink-0 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{l.label}</span>
                    <StatusBadge s={l.status} />
                  </div>
                  <p className="text-muted-foreground">{l.note}</p>
                </div>
                <span className="tabular-nums font-medium">{eur(l.amount)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function NoteCards({ notes }: { notes: Note[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {notes.map((n) => (
        <Card key={n.title}>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {n.title} <StatusBadge s={n.status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="text-muted-foreground">{n.text}</p>
            <Sources list={n.sources} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CALENDAR = [
  { label: "Modelo 720 (foreign assets)", from: 0, to: 2, color: "#a78bfa" },
  { label: "Income tax return (IRPF) + wealth return if > €2M", from: 3, to: 5, color: "#f59e0b" },
  { label: "IBI and basura (month set by each town hall)", from: 4, to: 10, color: "#60a5fa", dashed: true },
];

export default function GuidePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Laws, regulations and taxes</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          For buying a rural finca or village house in Andalusia and moving there as a Spanish tax resident. Every figure carries a source and a
          status. Checked on 15 December 2026.
        </p>
      </div>
      <Alert>
        <AlertTriangle />
        <AlertTitle>Orientation, not advice</AlertTitle>
        <AlertDescription>
          Use this to know what to ask. Before you sign, have an independent lawyer check the property and a tax adviser plan your move.
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <StatusBadge s={s} /> {STATUS[s].tip}
          </span>
        ))}
      </div>

      <Tabs defaultValue="costs">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="costs">Buying costs</TabsTrigger>
          <TabsTrigger value="process">Buying process</TabsTrigger>
          <TabsTrigger value="rural">Rural land</TabsTrigger>
          <TabsTrigger value="taxes">Taxes as resident</TabsTrigger>
          <TabsTrigger value="moving">Moving to Spain</TabsTrigger>
          <TabsTrigger value="renting">Renting out</TabsTrigger>
        </TabsList>

        <TabsContent value="costs" className="mt-4">
          <CostCalculator />
        </TabsContent>

        <TabsContent value="process" className="mt-4">
          <ol className="relative space-y-4 border-l-2 border-muted pl-6">
            {PROCESS.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="absolute -left-[37px] flex size-7 items-center justify-center rounded-full border-2 bg-background text-xs font-semibold">{i + 1}</span>
                <div className="rounded-lg border bg-card p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-medium">{s.title}</h3>
                    <span className="text-xs text-muted-foreground">{s.when}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Who: {s.who}</p>
                  <p className="mt-1 text-sm">{s.text}</p>
                  {s.warn && <p className="mt-1 text-sm font-medium text-amber-500">{s.warn}</p>}
                </div>
              </li>
            ))}
          </ol>
        </TabsContent>

        <TabsContent value="rural" className="mt-4 space-y-3">
          <p className="max-w-3xl text-sm text-muted-foreground">
            On rustic land (suelo rústico) the legal status of the building matters more than its condition. The Andalusian planning law is LISTA (Ley
            7/2021) with its regulation (Decreto 550/2022). Red means do not buy until solved, amber means check carefully, green is what a clean
            purchase looks like.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {RURAL_FLAGS.map((f) => {
              const Icon = f.level === "red" ? OctagonAlert : f.level === "amber" ? CircleAlert : CheckCircle2;
              const color = f.level === "red" ? "border-l-red-500" : f.level === "amber" ? "border-l-amber-500" : "border-l-emerald-500";
              const ic = f.level === "red" ? "text-red-500" : f.level === "amber" ? "text-amber-500" : "text-emerald-500";
              return (
                <Card key={f.title} className={cn("border-l-4", color)}>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      <Icon className={cn("size-5", ic)} /> {f.title} <StatusBadge s={f.status} />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-muted-foreground">{f.text}</p>
                    <p>
                      <span className="font-medium">What to ask: </span>
                      {f.ask}
                    </p>
                    <Sources list={f.sources} />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="taxes" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Your tax year</CardTitle>
              <CardDescription>When the yearly filings and payments fall.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-12 text-center text-xs text-muted-foreground">
                {MONTHS.map((m) => (
                  <div key={m}>{m}</div>
                ))}
              </div>
              {CALENDAR.map((c) => (
                <div key={c.label} className="grid grid-cols-12 items-center gap-y-1">
                  <div
                    className={cn("h-6 rounded-md", c.dashed && "border-2 border-dashed")}
                    style={{ gridColumn: `${c.from + 1} / ${c.to + 2}`, backgroundColor: c.dashed ? "transparent" : c.color, borderColor: c.color }}
                  />
                  <div className="col-span-12 text-xs">{c.label}</div>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="grid gap-3 md:grid-cols-2">
            {RESIDENT_TAXES.map((t) => (
              <Card key={t.name}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                    {t.name} <span className="text-sm font-normal text-muted-foreground">({t.spanish})</span> <StatusBadge s={t.status} />
                  </CardTitle>
                  <CardDescription>{t.when}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p className="font-medium">{t.amount}</p>
                  <p className="text-muted-foreground">{t.what}</p>
                  <Sources list={t.sources} />
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="moving" className="mt-4">
          <NoteCards notes={MOVING} />
        </TabsContent>

        <TabsContent value="renting" className="mt-4">
          <NoteCards notes={RENTING} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
