"use client";
import { useState } from "react";
import { AlertTriangle, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LLink } from "@/components/layout/llink";
import { CHECKLIST, summarise } from "@/data/checklist";
import type { CheckEntry, CheckStatus, Listing } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { READ_ONLY } from "@/lib/read-only";
import { cn } from "@/lib/utils";

const STATUSES: Array<{ id: CheckStatus; label: { en: string; fa: string }; cls: string }> = [
  { id: "todo", label: { en: "To check", fa: "بررسی نشده" }, cls: "bg-muted text-foreground" },
  { id: "ok", label: { en: "OK", fa: "درست" }, cls: "bg-emerald-600 text-white" },
  { id: "problem", label: { en: "Problem", fa: "مشکل" }, cls: "bg-red-600 text-white" },
  { id: "na", label: { en: "Not relevant", fa: "مربوط نیست" }, cls: "bg-muted-foreground/40 text-foreground" },
];
const empty = (): CheckEntry => ({ status: "todo", note: "", date: null });
const today = () => new Date().toISOString().slice(0, 10);

/** The due-diligence checklist of one house (decision D028). */
export function DueDiligence({ l, patch }: { l: Listing; patch: (b: Partial<Listing>) => Promise<void> }) {
  const { t } = useLang();
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, CheckEntry>>({});
  const s = summarise(l);
  const entry = (id: string) => draft[id] ?? l.checklist?.[id] ?? empty();

  async function save(id: string, e: CheckEntry) {
    setDraft((d) => ({ ...d, [id]: e }));
    await patch({ checklist: { [id]: e } });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t({ en: "Due diligence", fa: "بررسی‌های پیش از خرید" })}</CardTitle>
        <CardDescription>
          {t({ en: `${s.done} of ${s.total} checked`, fa: `${s.done} از ${s.total} بررسی شده` })}
          {s.problems > 0 && <> · <span className="text-red-500">{t({ en: `${s.problems} problem(s)`, fa: `${s.problems} مشکل` })}</span></>}
        </CardDescription>
        {/* Progress: done share, with problems shown as red so they are never hidden inside "done". */}
        <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="bg-emerald-600" style={{ width: `${((s.done - s.problems) / s.total) * 100}%` }} />
          <div className="bg-red-600" style={{ width: `${(s.problems / s.total) * 100}%` }} />
        </div>
        {s.dealBreakers > 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-red-500">
            <AlertTriangle className="size-4" />
            {t({ en: `${s.dealBreakers} deal-breaker problem(s): do not buy until solved.`, fa: `${s.dealBreakers} مشکل تعیین‌کننده: تا حل نشده نخرید.` })}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {CHECKLIST.map((g) => (
          <div key={g.id}>
            <h4 className="mb-1 text-sm font-semibold">{t(g.title)}</h4>
            <ul className="divide-y rounded-md border">
              {g.items.map((it) => {
                const e = entry(it.id);
                const st = STATUSES.find((x) => x.id === e.status)!;
                const isOpen = open === it.id;
                return (
                  <li key={it.id} className="p-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <button className="min-w-0 flex-1 text-start hover:underline" onClick={() => setOpen(isOpen ? null : it.id)} aria-expanded={isOpen}>
                        {t(it.title)}
                        {it.dealBreaker && (
                          <Badge variant="outline" className="ms-2 border-red-500/50 text-[10px] text-red-500">
                            {t({ en: "deal-breaker", fa: "تعیین‌کننده" })}
                          </Badge>
                        )}
                      </button>
                      {READ_ONLY ? (
                        <span className={cn("rounded-full px-2 py-0.5 text-xs", st.cls)}>{t(st.label)}</span>
                      ) : (
                        <div className="flex gap-1" role="radiogroup" aria-label={t(it.title)}>
                          {STATUSES.map((x) => (
                            <button
                              key={x.id}
                              role="radio"
                              aria-checked={e.status === x.id}
                              onClick={() => save(it.id, { ...e, status: x.id, date: x.id === "todo" ? null : (e.date ?? today()) })}
                              className={cn("rounded-full border px-2 py-0.5 text-xs", e.status === x.id ? x.cls : "text-muted-foreground")}
                            >
                              {t(x.label)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {(e.note || e.date) && !isOpen && (
                      <p className="mt-1 text-xs text-muted-foreground" dir="auto">
                        {e.date && <span className="me-2 tabular-nums">{e.date}</span>}
                        {e.note}
                      </p>
                    )}
                    {isOpen && (
                      <div className="mt-2 space-y-2 rounded-md bg-muted/40 p-2">
                        <p className="text-xs text-muted-foreground">{t(it.how)}</p>
                        {it.guideTab && (
                          <LLink href={`/guide?tab=${it.guideTab}`} className="inline-flex items-center gap-1 text-xs underline">
                            <BookOpen className="size-3" /> {t({ en: "Explained in Laws & taxes", fa: "توضیح در قوانین و مالیات" })}
                          </LLink>
                        )}
                        {!READ_ONLY && (
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="date"
                              className="h-8 rounded-md border bg-background px-2 text-xs"
                              defaultValue={e.date ?? ""}
                              onBlur={(ev) => ev.target.value !== (e.date ?? "") && save(it.id, { ...e, date: ev.target.value || null })}
                              aria-label={t({ en: "Date checked", fa: "تاریخ بررسی" })}
                            />
                            <input
                              className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs"
                              defaultValue={e.note}
                              placeholder="Note, for example: AFO granted 2019, ref 123"
                              onBlur={(ev) => ev.target.value !== e.note && save(it.id, { ...e, note: ev.target.value })}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
