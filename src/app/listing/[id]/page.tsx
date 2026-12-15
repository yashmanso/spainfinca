"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Baby, DownloadCloud, ExternalLink, GraduationCap, Globe2, Loader2, RefreshCw, ShoppingCart, Star, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { notifyDataChanged } from "@/components/layout/save-to-github";
import type { Listing, Place, PlaceCategory, Verdict } from "@/lib/types";
import { daysAgo, eur, eurSmall, land, m2, num, photoSrc, PRECISION_LABEL, pricePerLandM2, pricePerM2, VERDICTS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { READ_ONLY } from "@/lib/read-only";
import { PriceCard } from "@/components/listings/price-card";

const ListingMap = dynamic(() => import("@/components/listings/listing-map"), { ssr: false });

const CATEGORIES: Array<{ id: PlaceCategory; label: string; icon: React.ReactNode; hint: string }> = [
  { id: "supermarket", label: "Supermarkets", icon: <ShoppingCart className="size-4" />, hint: "within 15 km" },
  { id: "kindergarten", label: "Kindergartens (escuela infantil)", icon: <Baby className="size-4" />, hint: "within 15 km" },
  { id: "school", label: "Schools", icon: <GraduationCap className="size-4" />, hint: "within 15 km" },
  { id: "internationalSchool", label: "International schools", icon: <Globe2 className="size-4" />, hint: "within 70 km, found by name" },
];

function PlaceRow({ p }: { p: Place }) {
  return (
    <li className="flex items-baseline justify-between gap-2 text-sm">
      <a className="truncate hover:underline" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}`} target="_blank" rel="noreferrer">
        {p.name}
      </a>
      <span className="shrink-0 tabular-nums text-muted-foreground">
        {p.km} km{p.driveMin !== null ? ` · ${p.driveMin} min drive` : ""}
      </span>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium tabular-nums">{value}</div>
    </div>
  );
}

export default function ListingPage({ params }: PageProps<"/listing/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const [l, setL] = useState<Listing | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [notes, setNotes] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ ok: boolean; text: string; blocked?: boolean } | null>(null);
  const autoRan = useRef(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/listings/${id}`, { cache: "no-store" });
    const j = await r.json();
    if (!r.ok) setErr(j.error);
    else {
      setL(j);
      setNotes(j.notes);
    }
  }, [id]);

  const patch = useCallback(
    async (body: Partial<Listing>) => {
      const r = await fetch(`/api/listings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) setL(await r.json());
      notifyDataChanged();
    },
    [id],
  );

  const runNearby = useCallback(async () => {
    setNearbyBusy(true);
    await fetch(`/api/listings/${id}/nearby`, { method: "POST" });
    await load();
    setNearbyBusy(false);
    notifyDataChanged();
  }, [id, load]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  // Distances are looked up once per visit when they are missing or the last lookup failed.
  useEffect(() => {
    if (!READ_ONLY && l && (!l.nearby || l.nearby.error) && l.location.lat !== null && !autoRan.current) {
      autoRan.current = true;
      const t = setTimeout(() => void runNearby(), 0);
      return () => clearTimeout(t);
    }
  }, [l, runNearby]);

  /** The Update button: live page if the site allows it, otherwise the saved copy read again (decision D016). */
  async function update() {
    setUpdating(true);
    setUpdateMsg(null);
    try {
      const r = await fetch(`/api/listings/${id}/refresh`, { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setL(j.listing);
      notifyDataChanged();
      const what = j.changes ? `${j.changes} field(s) changed or filled in. See History.` : "Nothing changed.";
      setUpdateMsg(
        j.mode === "fetched"
          ? { ok: true, text: `Downloaded the live page. ${what}` }
          : { ok: true, blocked: true, text: `Read the saved copy of the page again with the current parser. ${what} The live page could not be downloaded (${j.blockedReason}).` },
      );
    } catch (e) {
      setUpdateMsg({ ok: false, text: (e as Error).message });
    }
    setUpdating(false);
  }

  async function remove() {
    if (!l || !window.confirm(`Delete “${l.title}” with its photos and history? You can still undo this until you press Save to GitHub (by restoring with git), after that it is gone from the latest version.`)) return;
    await fetch(`/api/listings/${id}`, { method: "DELETE" });
    notifyDataChanged();
    router.push("/");
  }

  if (err) return <p className="text-destructive">{err}</p>;
  if (!l) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const saved = search.get("saved");
  const ppm = pricePerM2(l);
  const photo = (role: "view" | "house") => l.photos.find((p) => p.role === role);

  return (
    <div className="space-y-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All houses
      </Link>

      {saved && (
        <Alert>
          <AlertTitle>{saved === "new" ? "Listing saved." : `Update saved (${search.get("changes") ?? 0} changed field(s)).`}</AlertTitle>
          <AlertDescription>It is stored in data/listings on this computer. Press “Save to GitHub” in the header to back it up.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{l.title}</h1>
          <p className="text-sm text-muted-foreground">
            {[l.location.municipality, l.location.district, l.location.province].filter(Boolean).join(", ")} · {l.source} · added {daysAgo(l.addedAt)} · last checked {daysAgo(l.updatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" nativeButton={false} render={<a href={l.url} target="_blank" rel="noreferrer" />}>
            <ExternalLink /> Open on {l.source}
          </Button>
          {!READ_ONLY && (
            <Button size="sm" onClick={update} disabled={updating}>
              {updating ? <Loader2 className="animate-spin" /> : <DownloadCloud />} Update
            </Button>
          )}
          {!READ_ONLY && (
            <Button variant="outline" size="sm" onClick={remove}>
              <Trash2 /> Delete
            </Button>
          )}
        </div>
      </div>

      {updateMsg && (
        <Alert variant={updateMsg.ok ? "default" : "destructive"}>
          <AlertTitle>{updateMsg.ok ? "Update finished" : "Update failed"}</AlertTitle>
          <AlertDescription>
            <p>{updateMsg.text}</p>
            {updateMsg.blocked && (
              <p className="mt-1">
                For the latest price and description,{" "}
                <a href={l.url} target="_blank" rel="noreferrer" className="font-medium underline">
                  open the listing on {l.source}
                </a>{" "}
                and click the “Send to Finca Finder” bookmark there.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {!l.activeOnSite && (
        <Alert variant="destructive">
          <AlertTitle>No longer advertised</AlertTitle>
          <AlertDescription>The last import found that the listing was taken down (sold or withdrawn). Your copy, photos and notes are kept.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {(["view", "house"] as const).map((role) => {
          const p = photo(role);
          return (
            <figure key={role} className="overflow-hidden rounded-lg border bg-muted">
              {p ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoSrc(p)} alt={role} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted-foreground">No {role} photo chosen</div>
              )}
              <figcaption className="px-3 py-1.5 text-xs text-muted-foreground">{role === "view" ? "The view" : "The house"}{p && !p.file ? " (shown from the site, the copy could not be downloaded)" : ""}</figcaption>
            </figure>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Facts</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Fact label="Price" value={eur(l.facts.price)} />
              <Fact label="Built" value={m2(l.facts.builtArea)} />
              <Fact label="Land" value={land(l.facts.plotArea)} />
              <Fact label="€ per built m²" value={eur(ppm)} />
              <Fact label="€ per m² of land" value={eurSmall(pricePerLandM2(l))} />
              <Fact label="Type" value={l.facts.propertyType ?? "–"} />
              <Fact label="Bedrooms" value={num(l.facts.bedrooms)} />
              <Fact label="Bathrooms" value={num(l.facts.bathrooms)} />
              <Fact label="Year built" value={l.facts.yearBuilt ? String(l.facts.yearBuilt) : "–"} />
              <Fact label="Condition" value={l.facts.condition ?? "–"} />
              <Fact label="Energy certificate" value={l.facts.energyCertificate ?? "–"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your assessment</CardTitle>
              <CardDescription>{READ_ONLY ? "Edit these in the app on your computer." : "Updates from the site never overwrite these."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {VERDICTS.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => patch({ verdict: v.id as Verdict })}
                    disabled={READ_ONLY}
                    className={cn("rounded-full border px-3 py-1 text-xs", l.verdict === v.id ? "font-semibold text-black" : "text-muted-foreground")}
                    style={l.verdict === v.id ? { backgroundColor: v.color, borderColor: v.color } : undefined}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} disabled={READ_ONLY} onClick={() => patch({ rating: l.rating === n ? null : n })} aria-label={`${n} stars`}>
                    <Star className={cn("size-5", (l.rating ?? 0) >= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
                  </button>
                ))}
              </div>
              <Textarea rows={5} readOnly={READ_ONLY} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== l.notes && patch({ notes })} placeholder="Your notes: questions for the agent, impressions from a visit, things to check..." />
            </CardContent>
          </Card>

          {l.features.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Features and conditions</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {l.features.map((f) => (
                  <Badge key={f} variant="outline">
                    {f}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}

          {l.description && (
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{l.description}</CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <PriceCard l={l} />
          <Card>
            <CardHeader>
              <CardTitle>Location</CardTitle>
              <CardDescription>{PRECISION_LABEL[l.location.precision]}{l.location.address ? ` · ${l.location.address}` : ""}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {l.location.lat !== null ? (
                  <ListingMap listings={[l]} focus={[l.location.lat, l.location.lng!]} />
                ) : (
                  <p className="text-sm text-muted-foreground">No position. Import the listing again with the bookmarklet, or the town could not be found.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>Nearby</CardTitle>
                  <CardDescription>
                    From OpenStreetMap. Straight-line km and estimated driving time.
                    {l.location.precision !== "exact" && " Measured from an approximate point, so expect a few km of error."}
                  </CardDescription>
                </div>
                {!READ_ONLY && (
                  <Button variant="outline" size="sm" onClick={runNearby} disabled={nearbyBusy || l.location.lat === null}>
                    {nearbyBusy ? <Loader2 className="animate-spin" /> : <RefreshCw />} {l.nearby ? "Refresh" : "Look up"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {nearbyBusy && <p className="text-sm text-muted-foreground">Searching OpenStreetMap. This can take up to a minute.</p>}
              {l.nearby?.error && <p className="text-sm text-destructive">Lookup failed: {l.nearby.error}</p>}
              {l.nearby &&
                CATEGORIES.map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                      {c.icon} {c.label} <span className="text-xs font-normal text-muted-foreground">({c.hint})</span>
                    </div>
                    {l.nearby!.places[c.id].length ? (
                      <ul className="space-y-0.5">{l.nearby!.places[c.id].map((p) => <PlaceRow key={`${p.name}${p.lat}`} p={p} />)}</ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">None found in OpenStreetMap.</p>
                    )}
                  </div>
                ))}
              {l.nearby && <p className="text-xs text-muted-foreground">Checked {daysAgo(l.nearby.computedAt)}. OpenStreetMap can miss small shops and new schools, so confirm locally.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>History</CardTitle>
              <CardDescription>
                To check for changes, open the listing on {l.source} and click the “Send to Finca Finder” bookmark again
                {READ_ONLY ? " while the app runs on your computer." : "."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 border-l pl-4 text-sm">
                {[...l.history].reverse().map((h, i) => (
                  <li key={i}>
                    <div className="font-medium">
                      {h.kind === "added" ? "Added" : h.kind === "edited" ? "Edited by you" : h.kind === "removed-from-site" ? "Taken off the market" : h.kind === "reparsed" ? "Re-read from the saved page" : "Updated from the site"}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">{new Date(h.date).toLocaleDateString("en-GB")}</span>
                    </div>
                    {Object.entries(h.changes).map(([k, [a, b]]) => (
                      <div key={k} className="text-xs text-muted-foreground">
                        {k}: {k === "price" ? `${eur(a as number)} → ${eur(b as number)}` : typeof b === "object" ? "changed" : `${String(a ?? "–").slice(0, 60)} → ${String(b).slice(0, 60)}`}
                      </div>
                    ))}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
