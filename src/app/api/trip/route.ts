import { getListing, validId } from "@/lib/server/store";
import { UA } from "@/lib/server/nearby";
import { splitDays } from "@/lib/trip";

export const dynamic = "force-dynamic";

/**
 * Plans visiting days (decision D028): POST { ids, base: {lat, lng}, visitMin, maxHours }.
 * Uses the free OSRM router for the shortest round trip and for driving times. Read-only, so it also works online.
 */
export async function POST(req: Request) {
  const body = (await req.json()) as { ids?: string[]; base?: { lat: number; lng: number }; visitMin?: number; maxHours?: number };
  const ids = (body.ids ?? []).filter(validId).slice(0, 24);
  const base = body.base;
  if (!base || !Number.isFinite(base.lat) || !Number.isFinite(base.lng) || ids.length === 0) {
    return Response.json({ error: "Choose a starting point and at least one house with a map position." }, { status: 400 });
  }
  const houses = (await Promise.all(ids.map(getListing))).filter((l) => l && l.location.lat !== null && l.location.lng !== null);
  if (!houses.length) return Response.json({ error: "None of the chosen houses has a map position." }, { status: 400 });
  const pts = [base, ...houses.map((l) => ({ lat: l!.location.lat!, lng: l!.location.lng! }))];
  const coords = pts.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
  try {
    const [tripRes, tableRes] = await Promise.all([
      fetch(`https://router.project-osrm.org/trip/v1/driving/${coords}?roundtrip=true&source=first&overview=false`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) }),
      fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?annotations=duration`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) }),
    ]);
    const trip = (await tripRes.json()) as { waypoints?: Array<{ waypoint_index: number }> };
    const table = (await tableRes.json()) as { durations?: (number | null)[][] };
    if (!trip.waypoints || !table.durations) throw new Error("The routing service did not answer.");
    // waypoints[i].waypoint_index is where input point i falls in the round trip.
    const order = trip.waypoints
      .map((w, i) => ({ i, pos: w.waypoint_index }))
      .filter((x) => x.i !== 0)
      .sort((a, b) => a.pos - b.pos)
      .map((x) => x.i);
    const m = table.durations.map((row) => row.map((d) => (typeof d === "number" ? d / 60 : 999)));
    const days = splitDays(order, m, body.visitMin ?? 60, (body.maxHours ?? 8) * 60);
    return Response.json({
      days: days.map((d) => ({ ...d, stops: d.stops.map((s) => ({ id: houses[s - 1]!.id, title: houses[s - 1]!.title, town: houses[s - 1]!.location.municipality, lat: pts[s].lat, lng: pts[s].lng })) })),
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
