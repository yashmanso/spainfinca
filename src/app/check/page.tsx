"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Square } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Listing } from "@/lib/types";
import { eur } from "@/lib/format";
import { READ_ONLY } from "@/lib/read-only";

/**
 * "Check all on idealista" (decision D021). The app may not download idealista pages, so you open each one,
 * and this page keeps the queue: it sends the tab to the next house, the bookmark sends that house back here
 * with a quick update, and the tab moves on. One bookmark click per house.
 */
const KEY = "spainfinca.check";
const MARK = "#fincafinder-check";

interface Queue {
  items: Array<{ id: string; url: string; title: string; price: number | null }>;
  next: number;
  results: Array<{ id: string; title: string; changes: number; before: number | null; after: number | null; active: boolean }>;
}

const load = (): Queue | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};
const save = (q: Queue | null) => (q ? localStorage.setItem(KEY, JSON.stringify(q)) : localStorage.removeItem(KEY));

function CheckInner() {
  const search = useSearchParams();
  const [q, setQ] = useState<Queue | null>(null);
  const [status, setStatus] = useState<string>("Preparing...");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      let queue = load();
      if (search.get("start") === "1") {
        const all = (await (await fetch("/api/listings", { cache: "no-store" })).json()) as Listing[];
        // Only idealista listings still on the market, the ones you checked longest ago first.
        const items = all
          .filter((l) => l.activeOnSite && /idealista\./.test(l.url))
          .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
          .map((l) => ({ id: l.id, url: l.url, title: l.title, price: l.facts.price }));
        queue = { items, next: 0, results: [] };
        window.history.replaceState(null, "", "/check");
      }
      const id = search.get("id");
      if (queue && id) {
        const item = queue.items.find((i) => i.id === id);
        if (item && !queue.results.some((r) => r.id === id)) {
          const after = search.get("price") ? Number(search.get("price")) : null;
          queue.results.push({ id, title: item.title, changes: Number(search.get("changes") ?? 0), before: item.price, after, active: search.get("active") === "1" });
        }
        window.history.replaceState(null, "", "/check");
      }
      save(queue);
      setQ(queue);
      if (!queue) return setStatus("No check is running.");
      if (queue.next >= queue.items.length) return setStatus("All houses checked.");
      const next = queue.items[queue.next];
      setStatus(`Opening ${queue.next + 1} of ${queue.items.length}: ${next.title}`);
      // Short pause so you can read the result or press Stop.
      setTimeout(() => {
        const cur = load();
        if (!cur || cur.next !== queue!.next || sessionStorage.getItem("spainfinca.check.paused")) return;
        cur.next += 1;
        save(cur);
        window.location.href = next.url + MARK;
      }, 2500);
    }, 0);
    return () => clearTimeout(t);
  }, [search]);

  function stop() {
    sessionStorage.setItem("spainfinca.check.paused", "1");
    setPaused(true);
    setStatus("Paused. Your progress is kept.");
  }
  function resume() {
    sessionStorage.removeItem("spainfinca.check.paused");
    window.location.reload();
  }
  function finish() {
    save(null);
    sessionStorage.removeItem("spainfinca.check.paused");
    setQ(null);
    setStatus("Check closed.");
  }

  if (READ_ONLY) return <p className="text-sm text-muted-foreground">Checking listings works in the app on your computer.</p>;

  const done = q && q.next >= q.items.length;
  const changed = q?.results.filter((r) => r.changes > 0) ?? [];

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Check all on idealista</h1>
      <Alert>
        {done || paused || !q ? <CheckCircle2 /> : <Loader2 className="animate-spin" />}
        <AlertTitle>{status}</AlertTitle>
        <AlertDescription>
          {!done && q && !paused && "On each idealista page, wait until it has loaded and click the “Send to Finca Finder” bookmark. The update is saved and the next house opens."}
          {!q && (
            <Link href="/check?start=1" className="underline">
              Start a new check
            </Link>
          )}
        </AlertDescription>
      </Alert>
      {q && (
        <div className="flex gap-2">
          {!done && !paused && (
            <Button variant="outline" size="sm" onClick={stop}>
              <Square /> Stop
            </Button>
          )}
          {paused && (
            <Button size="sm" onClick={resume}>
              Continue
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={finish}>
            Close this check
          </Button>
        </div>
      )}
      {q && (
        <Card>
          <CardHeader>
            <CardTitle>
              Checked {q.results.length} of {q.items.length}
            </CardTitle>
            <CardDescription>
              {changed.length} with changes. Remember to press Save to GitHub when you are done.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {q.results.map((r) => (
                <li key={r.id} className="flex justify-between gap-3">
                  <Link href={`/listing/${r.id}`} className="truncate hover:underline">
                    {r.title}
                  </Link>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {!r.active
                      ? "taken off the market"
                      : r.before !== r.after && r.after !== null
                        ? `${eur(r.before)} → ${eur(r.after)}`
                        : r.changes
                          ? `${r.changes} change(s)`
                          : "no change"}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function CheckPage() {
  return (
    <Suspense>
      <CheckInner />
    </Suspense>
  );
}
