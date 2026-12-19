"use client";
import { useEffect, useMemo, useState } from "react";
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
import { useLang } from "@/lib/i18n";

const STATUS: Record<Status, { label: { en: string; fa: string }; cls: string; tip: { en: string; fa: string } }> = {
  checked: {
    label: { en: "Checked", fa: "بررسی‌شده" },
    cls: "border-emerald-500/50 text-emerald-500",
    tip: { en: "Consistent across official or several independent sources", fa: "در منابع رسمی یا چند منبع مستقل یکسان است" },
  },
  confirm: {
    label: { en: "Confirm", fa: "تأیید شود" },
    cls: "border-amber-500/50 text-amber-500",
    tip: { en: "Sources disagree or are secondary. Confirm with your lawyer or gestor", fa: "منابع هم‌نظر نیستند یا دست‌دوم‌اند. با وکیل یا گستور تأیید کنید" },
  },
  estimate: {
    label: { en: "Typical", fa: "معمول" },
    cls: "border-sky-500/50 text-sky-400",
    tip: { en: "A typical range or practice, not a fixed rule", fa: "یک بازه یا روال معمول، نه قاعده‌ای ثابت" },
  },
};

function StatusBadge({ s }: { s: Status }) {
  const { t } = useLang();
  return (
    <Badge variant="outline" className={STATUS[s].cls} title={t(STATUS[s].tip)}>
      {t(STATUS[s].label)}
    </Badge>
  );
}

function Sources({ list }: { list: Source[] }) {
  if (!list.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {list.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
          <ExternalLink className="size-3" /> <span dir="auto">{s.label}</span>
        </a>
      ))}
    </div>
  );
}

const COLORS = ["#f59e0b", "#a78bfa", "#60a5fa", "#34d399", "#f472b6", "#94a3b8", "#fb7185"];

function CostCalculator() {
  const { t } = useLang();
  const [price, setPrice] = useState("250000");
  const [newBuild, setNewBuild] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [rural, setRural] = useState(true);
  const p = Number(price) || 0;
  const lines = useMemo(() => buyingCosts(p, { newBuild, reducedItp: reduced, rural }), [p, newBuild, reduced, rural]);
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const row = Object.fromEntries(lines.map((l) => [t(l.label), l.amount]));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t({ en: "What buying will cost on top of the price", fa: "هزینه‌های خرید، علاوه بر قیمت" })}</CardTitle>
          <CardDescription>{t({ en: "Change the price and options. Taxes are exact rates. Fees are typical amounts.", fa: "قیمت و گزینه‌ها را تغییر دهید. مالیات‌ها نرخ دقیق‌اند و هزینه‌های دیگر مبالغ معمول." })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="price">{t({ en: "Price (€)", fa: "قیمت (یورو)" })}</Label>
              <Input id="price" inputMode="numeric" className="w-40" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={rural} onChange={(e) => setRural(e.target.checked)} /> {t({ en: "Rural finca (add surveys)", fa: "فینکای روستایی (با نقشه‌برداری)" })}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={newBuild} onChange={(e) => setNewBuild(e.target.checked)} /> {t({ en: "New build from a developer", fa: "ساخت جدید از سازنده" })}
            </label>
            <label className={cn("flex items-center gap-2 text-sm", newBuild && "opacity-40")}>
              <input type="checkbox" disabled={newBuild} checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> {t({ en: "Reduced ITP group (≤ €150k)", fa: "گروه مشمول ITP کاهش‌یافته (تا €150k)" })}
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">{t({ en: "Extra costs", fa: "هزینه‌های اضافی" })}</div>
              <div className="text-2xl font-semibold tabular-nums">{eur(total)}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">{t({ en: "As share of price", fa: "سهم از قیمت" })}</div>
              <div className="text-2xl font-semibold tabular-nums">{p ? ((total / p) * 100).toFixed(1) : "–"}%</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">{t({ en: "Cash needed without mortgage", fa: "نقدینگی لازم بدون وام" })}</div>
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
                  <Bar key={l.label.en} dataKey={t(l.label)} stackId="a" fill={COLORS[i % COLORS.length]} radius={i === 0 ? [6, 0, 0, 6] : i === lines.length - 1 ? [0, 6, 6, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2">
            {lines.map((l, i) => (
              <li key={l.label.en} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 size-3 shrink-0 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t(l.label)}</span>
                    <StatusBadge s={l.status} />
                  </div>
                  <p className="text-muted-foreground">{t(l.note)}</p>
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
  const { t } = useLang();
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {notes.map((n) => (
        <Card key={n.title.en}>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {t(n.title)} <StatusBadge s={n.status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="text-muted-foreground">{t(n.text)}</p>
            <Sources list={n.sources} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  fa: ["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"],
};
const CALENDAR = [
  { label: { en: "Modelo 720 (foreign assets)", fa: "Modelo 720 (دارایی‌های خارجی)" }, from: 0, to: 2, color: "#a78bfa" },
  { label: { en: "Income tax return (IRPF) + wealth return if > €2M", fa: "اظهارنامهٔ مالیات بر درآمد (IRPF) و اظهارنامهٔ ثروت اگر بیش از 2 میلیون یورو" }, from: 3, to: 5, color: "#f59e0b" },
  { label: { en: "IBI and basura (month set by each town hall)", fa: "IBI و basura (ماه را هر شهرداری تعیین می‌کند)" }, from: 4, to: 10, color: "#60a5fa", dashed: true },
];

export default function GuidePage() {
  const { t, lang } = useLang();
  // Links such as /guide?tab=rural (from the due-diligence checklist) open that tab.
  const [tab, setTab] = useState("costs");
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("tab");
    if (want && ["costs", "process", "rural", "taxes", "moving", "renting"].includes(want)) {
      const id = setTimeout(() => setTab(want), 0);
      return () => clearTimeout(id);
    }
  }, []);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t({ en: "Laws, regulations and taxes", fa: "قوانین، مقررات و مالیات‌ها" })}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t({
            en: "For buying a rural finca or village house in Andalusia and moving there as a Spanish tax resident. Every figure carries a source and a status. Checked on 15 December 2026.",
            fa: "برای خرید یک فینکای روستایی یا خانه‌ای در روستاهای اندلس و مهاجرت به آنجا به‌عنوان مقیم مالیاتی اسپانیا. هر رقم منبع و وضعیت دارد. آخرین بررسی: 15 دسامبر 2026\u200F.",
          })}
        </p>
      </div>
      <Alert>
        <AlertTriangle />
        <AlertTitle>{t({ en: "Orientation, not advice", fa: "راهنما، نه مشاورهٔ حقوقی" })}</AlertTitle>
        <AlertDescription>
          {t({
            en: "Use this to know what to ask. Before you sign, have an independent lawyer check the property and a tax adviser plan your move.",
            fa: "از این صفحه برای دانستن اینکه چه بپرسید استفاده کنید. پیش از امضا، از یک وکیل مستقل بخواهید ملک را بررسی کند و از یک مشاور مالیاتی بخواهید مهاجرتتان را برنامه‌ریزی کند. ترجمهٔ فارسی ماشینی است.",
          })}
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <StatusBadge s={s} /> {t(STATUS[s].tip)}
          </span>
        ))}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="flex !h-auto w-full flex-wrap justify-start sm:w-fit">
          <TabsTrigger value="costs">{t({ en: "Buying costs", fa: "هزینه‌های خرید" })}</TabsTrigger>
          <TabsTrigger value="process">{t({ en: "Buying process", fa: "مراحل خرید" })}</TabsTrigger>
          <TabsTrigger value="rural">{t({ en: "Rural land", fa: "زمین روستایی" })}</TabsTrigger>
          <TabsTrigger value="taxes">{t({ en: "Taxes as resident", fa: "مالیات به‌عنوان مقیم" })}</TabsTrigger>
          <TabsTrigger value="moving">{t({ en: "Moving to Spain", fa: "مهاجرت به اسپانیا" })}</TabsTrigger>
          <TabsTrigger value="renting">{t({ en: "Renting out", fa: "اجاره دادن" })}</TabsTrigger>
        </TabsList>

        <TabsContent value="costs" className="mt-4">
          <CostCalculator />
        </TabsContent>

        <TabsContent value="process" className="mt-4">
          <ol className="relative space-y-4 border-s-2 border-muted ps-6">
            {PROCESS.map((s, i) => (
              <li key={s.title.en} className="relative">
                <span className="absolute -start-[37px] flex size-7 items-center justify-center rounded-full border-2 bg-background text-xs font-semibold">{i + 1}</span>
                <div className="rounded-lg border bg-card p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-medium">{t(s.title)}</h3>
                    <span className="text-xs text-muted-foreground">{t(s.when)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{t({ en: "Who:", fa: "چه کسی:" })} {t(s.who)}</p>
                  <p className="mt-1 text-sm">{t(s.text)}</p>
                  {s.warn && <p className="mt-1 text-sm font-medium text-amber-500">{t(s.warn)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </TabsContent>

        <TabsContent value="rural" className="mt-4 space-y-3">
          <p className="max-w-3xl text-sm text-muted-foreground">
            {t({
              en: "On rustic land (suelo rústico) the legal status of the building matters more than its condition. The Andalusian planning law is LISTA (Ley 7/2021) with its regulation (Decreto 550/2022). Red means do not buy until solved, amber means check carefully, green is what a clean purchase looks like.",
              fa: "در زمین روستایی (suelo rústico) وضعیت قانونی ساختمان از وضعیت فنی آن مهم‌تر است. قانون شهرسازی اندلس LISTA (Ley 7/2021) و آیین‌نامهٔ آن (Decreto 550/2022) است. قرمز یعنی تا حل نشده نخرید، کهربایی یعنی با دقت بررسی کنید و سبز نشان می‌دهد یک خرید سالم چگونه است.",
            })}
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {RURAL_FLAGS.map((f) => {
              const Icon = f.level === "red" ? OctagonAlert : f.level === "amber" ? CircleAlert : CheckCircle2;
              const color = f.level === "red" ? "border-s-red-500" : f.level === "amber" ? "border-s-amber-500" : "border-s-emerald-500";
              const ic = f.level === "red" ? "text-red-500" : f.level === "amber" ? "text-amber-500" : "text-emerald-500";
              return (
                <Card key={f.title.en} className={cn("border-s-4", color)}>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      <Icon className={cn("size-5", ic)} /> {t(f.title)} <StatusBadge s={f.status} />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-muted-foreground">{t(f.text)}</p>
                    <p>
                      <span className="font-medium">{t({ en: "What to ask: ", fa: "چه بپرسید: " })}</span>
                      {t(f.ask)}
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
              <CardTitle>{t({ en: "Your tax year", fa: "سال مالیاتی شما" })}</CardTitle>
              <CardDescription>{t({ en: "When the yearly filings and payments fall.", fa: "زمان اظهارنامه‌ها و پرداخت‌های سالانه." })}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-12 text-center text-xs text-muted-foreground">
                {MONTHS[lang].map((m) => (
                  <div key={m}>{m}</div>
                ))}
              </div>
              {CALENDAR.map((c) => (
                <div key={c.label.en} className="grid grid-cols-12 items-center gap-y-1">
                  <div
                    className={cn("h-6 rounded-md", c.dashed && "border-2 border-dashed")}
                    style={{ gridColumn: `${c.from + 1} / ${c.to + 2}`, backgroundColor: c.dashed ? "transparent" : c.color, borderColor: c.color }}
                  />
                  <div className="col-span-12 text-xs">{t(c.label)}</div>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {RESIDENT_TAXES.map((tx) => (
              <Card key={tx.name.en}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                    {t(tx.name)} <span className="text-sm font-normal text-muted-foreground">({tx.spanish})</span> <StatusBadge s={tx.status} />
                  </CardTitle>
                  <CardDescription>{t(tx.when)}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p className="font-medium">{t(tx.amount)}</p>
                  <p className="text-muted-foreground">{t(tx.what)}</p>
                  <Sources list={tx.sources} />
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
