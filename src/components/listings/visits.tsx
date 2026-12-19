"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Listing, VisitEntry } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { READ_ONLY } from "@/lib/read-only";

/** Visit log of one house: date and impressions (decision D028). */
export function Visits({ l, patch }: { l: Listing; patch: (b: Partial<Listing>) => Promise<void> }) {
  const { t } = useLang();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [text, setText] = useState("");
  const visits = [...(l.visits ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  if (READ_ONLY && visits.length === 0) return null;

  async function add() {
    if (!text.trim()) return;
    await patch({ visits: [...(l.visits ?? []), { date, text: text.trim() }] });
    setText("");
  }
  async function remove(v: VisitEntry) {
    await patch({ visits: (l.visits ?? []).filter((x) => x !== v && !(x.date === v.date && x.text === v.text)) });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t({ en: "Visits", fa: "بازدیدها" })}</CardTitle>
        <CardDescription>{t({ en: "What you saw and thought on each visit.", fa: "آنچه در هر بازدید دیدید و فکر کردید." })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {visits.length === 0 && <p className="text-muted-foreground">No visits yet.</p>}
        <ul className="space-y-2">
          {visits.map((v, i) => (
            <li key={i} className="rounded-md border p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium tabular-nums">{v.date}</span>
                {!READ_ONLY && (
                  <button onClick={() => remove(v)} aria-label="Delete visit" className="text-muted-foreground hover:text-foreground">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-line" dir="auto">
                {v.text}
              </p>
            </li>
          ))}
        </ul>
        {!READ_ONLY && (
          <div className="space-y-2 border-t pt-3">
            <input type="date" className="h-8 rounded-md border bg-background px-2 text-xs" value={date} onChange={(e) => setDate(e.target.value)} />
            <textarea
              rows={3}
              className="w-full rounded-md border bg-background p-2 text-sm"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Impressions: the road up, the light, the neighbours, smells, what the agent said..."
            />
            <Button size="sm" onClick={add} disabled={!text.trim()}>
              Add visit
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
