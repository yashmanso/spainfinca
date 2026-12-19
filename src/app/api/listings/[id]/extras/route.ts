import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { getListing, validId, writeListing } from "@/lib/server/store";
import { computeExtras } from "@/lib/server/extras";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

/** Travel times, terrain and climate for one house (decision D028). Keeps the old values when a service fails. */
export async function POST(_req: Request, ctx: RouteContext<"/api/listings/[id]/extras">) {
  if (READ_ONLY) return readOnlyResponse();
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  const l = await getListing(id);
  if (!l) return Response.json({ error: "Not found" }, { status: 404 });
  const x = await computeExtras(l);
  const fresh = (await getListing(id)) ?? l;
  const keepTravel = x.travel?.error && fresh.travel && !fresh.travel.error;
  const next = { ...fresh, travel: keepTravel ? fresh.travel : (x.travel ?? fresh.travel), terrain: x.terrain ?? fresh.terrain, climate: x.climate ?? fresh.climate };
  await writeListing(next);
  return Response.json({ travel: next.travel, terrain: next.terrain, climate: next.climate });
}
