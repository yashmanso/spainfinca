"use client";
import { useState } from "react";
import Link from "next/link";
import { DownloadCloud, ListChecks, Loader2, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notifyDataChanged } from "@/components/layout/save-to-github";
import type { Listing } from "@/lib/types";

/**
 * Two buttons for all houses at once (decision D016).
 * "Update all" reads every listing again. "Look up nearby" fills distances that are missing or failed.
 * Nearby lookups run one by one, so the shared OpenStreetMap servers are not flooded.
 */
export function BulkActions({ listings, onDone }: { listings: Listing[]; onDone: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const missing = listings.filter((l) => l.location.lat !== null && (!l.nearby || l.nearby.error));

  async function updateAll() {
    setBusy("Updating all houses...");
    setMsg(null);
    try {
      const j = await (await fetch("/api/listings/refresh-all", { method: "POST" })).json();
      const failed = (j.results as Array<{ error?: string }>).filter((r) => r.error).length;
      setMsg(`Updated ${j.results.length} houses. ${j.changed} had changes${failed ? `, ${failed} failed` : ""}. Idealista pages are re-read from their saved copy. For the latest prices, use the bookmark on each listing.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(null);
    notifyDataChanged();
    onDone();
  }

  async function nearbyAll() {
    setMsg(null);
    let failed = 0;
    for (const [i, l] of missing.entries()) {
      setBusy(`Looking up nearby places ${i + 1} of ${missing.length}...`);
      const j = await (await fetch(`/api/listings/${l.id}/nearby`, { method: "POST" })).json();
      if (j.error) failed++;
    }
    setBusy(null);
    setMsg(failed ? `${failed} lookup(s) failed because the map servers were busy. Try again in a few minutes.` : "Nearby places are filled in for all houses.");
    notifyDataChanged();
    onDone();
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Button size="sm" nativeButton={false} render={<Link href="/check?start=1" />} title="Opens each idealista listing in turn. One bookmark click per house brings in the latest price.">
        <ListChecks /> Check all on idealista
      </Button>
      <Button variant="outline" size="sm" onClick={updateAll} disabled={!!busy || listings.length === 0} title="Reads the saved copies of all pages again. Fast, but cannot see new prices.">
        <DownloadCloud /> Re-read saved pages
      </Button>
      {missing.length > 0 && (
        <Button variant="outline" size="sm" onClick={nearbyAll} disabled={!!busy}>
          <MapPinned /> Look up nearby places ({missing.length})
        </Button>
      )}
      {busy && (
        <span className="flex items-center gap-1 text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> {busy}
        </span>
      )}
      {msg && !busy && <span className="text-muted-foreground">{msg}</span>}
    </div>
  );
}
