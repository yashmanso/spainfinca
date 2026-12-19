import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { deleteListing, getListing, validId, writeListing } from "@/lib/server/store";
import type { Listing } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/listings/[id]">) {
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  const l = await getListing(id);
  return l ? Response.json(l) : Response.json({ error: "Not found" }, { status: 404 });
}

/** Your own fields (notes, verdict, rating) and manual corrections of facts and position. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/listings/[id]">) {
  if (READ_ONLY) return readOnlyResponse();
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  const l = await getListing(id);
  if (!l) return Response.json({ error: "Not found" }, { status: 404 });
  const body = (await req.json()) as Partial<Pick<Listing, "notes" | "verdict" | "rating" | "facts" | "location" | "title" | "checklist" | "costs" | "visits">>;
  // updatedAt means "last compared with the listing site" (it drives the 30-day reminder), so only fact edits move it.
  const now = new Date().toISOString();
  const next: Listing = { ...l, updatedAt: body.facts || body.location || body.title ? now : l.updatedAt };
  if (body.checklist) next.checklist = { ...(l.checklist ?? {}), ...body.checklist };
  if (body.costs) {
    const empty = { renovation: null, ibi: null, insurance: null, maintenance: null };
    next.costs = Object.assign(empty, l.costs, body.costs);
  }
  if (body.visits) next.visits = body.visits.filter((v) => v && typeof v.date === "string" && typeof v.text === "string").slice(0, 200);
  if (body.notes !== undefined) next.notes = String(body.notes);
  if (body.verdict) next.verdict = body.verdict;
  if (body.rating !== undefined) next.rating = body.rating;
  if (body.title) next.title = body.title;
  if (body.facts) next.facts = { ...l.facts, ...body.facts };
  if (body.location) {
    next.location = { ...l.location, ...body.location };
    if (next.location.lat !== l.location.lat || next.location.lng !== l.location.lng) next.nearby = null;
  }
  const changes: Record<string, [unknown, unknown]> = {};
  for (const k of ["facts", "location", "title"] as const) {
    if (body[k] !== undefined && JSON.stringify(l[k]) !== JSON.stringify(next[k])) changes[k] = [l[k], next[k]];
  }
  if (Object.keys(changes).length) next.history = [...l.history, { date: now, kind: "edited", changes }];
  await writeListing(next);
  return Response.json(next);
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/listings/[id]">) {
  if (READ_ONLY) return readOnlyResponse();
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  await deleteListing(id);
  return Response.json({ ok: true });
}
