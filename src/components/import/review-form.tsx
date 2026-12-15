"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Loader2, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { notifyDataChanged } from "@/components/layout/save-to-github";
import type { Facts, Listing, ParsedListing } from "@/lib/types";
import { eur } from "@/lib/format";
import { cn } from "@/lib/utils";

const FACT_FIELDS: Array<{ key: keyof Facts; label: string; numeric: boolean }> = [
  { key: "price", label: "Price (€)", numeric: true },
  { key: "builtArea", label: "Built area (m²)", numeric: true },
  { key: "plotArea", label: "Land / plot (m²)", numeric: true },
  { key: "bedrooms", label: "Bedrooms", numeric: true },
  { key: "bathrooms", label: "Bathrooms", numeric: true },
  { key: "yearBuilt", label: "Year built", numeric: true },
  { key: "propertyType", label: "Property type", numeric: false },
  { key: "condition", label: "Condition", numeric: false },
  { key: "energyCertificate", label: "Energy certificate", numeric: false },
];

/**
 * The review step between parsing and saving. Every field can be corrected by hand,
 * and you choose which photo shows the view and which shows the house.
 */
export function ReviewForm({ token, parsed, existing }: { token: string; parsed: ParsedListing; existing: Listing | null }) {
  const router = useRouter();
  const [p, setP] = useState<ParsedListing>(parsed);
  const [view, setView] = useState<number | null>(() => {
    const prev = existing?.photos.find((x) => x.role === "view")?.sourceUrl;
    const i = prev ? parsed.images.indexOf(prev) : -1;
    return i >= 0 ? i : parsed.suggested.view;
  });
  const [house, setHouse] = useState<number | null>(() => {
    const prev = existing?.photos.find((x) => x.role === "house")?.sourceUrl;
    const i = prev ? parsed.images.indexOf(prev) : -1;
    return i >= 0 ? i : parsed.suggested.house;
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const setFact = (k: keyof Facts, raw: string, numeric: boolean) =>
    setP((x) => ({ ...x, facts: { ...x.facts, [k]: raw === "" ? null : numeric ? Number(raw.replace(/[^\d.]/g, "")) || null : raw } }));
  const setLoc = (k: "lat" | "lng" | "municipality" | "province" | "address", raw: string) =>
    setP((x) => ({
      ...x,
      location: {
        ...x.location,
        [k]: raw === "" ? null : k === "lat" || k === "lng" ? Number(raw) : raw,
        precision: k === "lat" || k === "lng" ? (raw === "" ? "none" : x.location.precision === "none" ? "exact" : x.location.precision) : x.location.precision,
      },
    }));

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/import/pending/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parsed: p, view, house }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      notifyDataChanged();
      router.push(`/listing/${j.listing.id}?saved=${j.created ? "new" : "update"}&changes=${j.changes}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  async function discard() {
    await fetch(`/api/import/pending/${token}`, { method: "DELETE" });
    router.push("/import");
  }

  const changed = (k: keyof Facts) => existing && existing.facts[k] !== p.facts[k] && p.facts[k] !== null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {existing ? "Update an existing listing" : "Review the new listing"}
            <Badge variant="outline">{p.source}</Badge>
            {!p.activeOnSite && <Badge variant="destructive">No longer advertised</Badge>}
          </CardTitle>
          <CardDescription>
            Check the values, correct anything that is wrong, choose the two photos, then save. Read by: {p.methods.join(", ") || "nothing"}.
            {existing && " Fields marked “changed” differ from what you saved before. Changes are kept in the listing's history."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {p.warnings.length > 0 && (
            <Alert>
              <AlertTriangle />
              <AlertTitle>Things the parser could not find</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {p.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {FACT_FIELDS.map((f) => (
              <div key={f.key} className="grid grid-cols-1 gap-1">
                <Label htmlFor={f.key} className="flex items-center gap-2">
                  {f.label}
                  {changed(f.key) && (
                    <Badge variant="secondary" title={`Before: ${existing?.facts[f.key]}`}>
                      changed{f.key === "price" ? ` from ${eur(existing?.facts.price)}` : ""}
                    </Badge>
                  )}
                </Label>
                <Input
                  id={f.key}
                  inputMode={f.numeric ? "numeric" : "text"}
                  value={p.facts[f.key] === null ? "" : String(p.facts[f.key])}
                  onChange={(e) => setFact(f.key, e.target.value, f.numeric)}
                  className={cn(p.facts[f.key] === null && "border-dashed")}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="mun">Town</Label>
              <Input id="mun" value={p.location.municipality ?? ""} onChange={(e) => setLoc("municipality", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="prov">Province</Label>
              <Input id="prov" value={p.location.province ?? ""} onChange={(e) => setLoc("province", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="addr">Address / area</Label>
              <Input id="addr" value={p.location.address ?? ""} onChange={(e) => setLoc("address", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="lat">Latitude</Label>
              <Input id="lat" value={p.location.lat ?? ""} onChange={(e) => setLoc("lat", e.target.value)} placeholder="looked up from the town if empty" />
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="lng">Longitude</Label>
              <Input id="lng" value={p.location.lng ?? ""} onChange={(e) => setLoc("lng", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-1">
              <Label htmlFor="prec">Position precision</Label>
              <select
                id="prec"
                className="h-8 rounded-md border bg-background px-2 text-sm"
                value={p.location.precision}
                onChange={(e) => setP({ ...p, location: { ...p.location, precision: e.target.value as ParsedListing["location"]["precision"] } })}
              >
                <option value="exact">Exact</option>
                <option value="approximate">Approximate</option>
                <option value="town">Town only</option>
                <option value="none">None</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-1">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" rows={4} value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value || null })} />
          </div>
          {p.features.length > 0 && (
            <div>
              <Label>Features found ({p.features.length})</Label>
              <div className="mt-1 flex flex-wrap gap-1">
                {p.features.map((f) => (
                  <Badge key={f} variant="outline">
                    {f}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Choose the two photos</CardTitle>
          <CardDescription>
            Click a photo, then pick its role. Only these two are copied into your GitHub repository (resized). {p.images.length} photos were found.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {p.images.length === 0 ? (
            <p className="text-sm text-muted-foreground">No photos found on the page.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {p.images.map((src, i) => (
                <div key={src} className={cn("overflow-hidden rounded-md border-2", i === view ? "border-sky-400" : i === house ? "border-amber-400" : "border-transparent")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  <div className="flex">
                    <button className={cn("flex-1 py-1 text-xs", i === view ? "bg-sky-400 text-black" : "hover:bg-muted")} onClick={() => setView(i === view ? null : i)}>
                      View
                    </button>
                    <button className={cn("flex-1 py-1 text-xs", i === house ? "bg-amber-400 text-black" : "hover:bg-muted")} onClick={() => setHouse(i === house ? null : i)}>
                      House
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {err && (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{err}</AlertDescription>
        </Alert>
      )}
      <div className="flex gap-2">
        <Button onClick={save} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Check />} {existing ? "Save update" : "Save listing"}
        </Button>
        <Button variant="outline" onClick={discard} disabled={busy}>
          <Trash2 /> Discard
        </Button>
      </div>
    </div>
  );
}
