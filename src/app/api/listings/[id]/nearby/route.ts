import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { getListing, validId, writeListing } from "@/lib/server/store";
import { computeNearby } from "@/lib/server/nearby";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Looks up supermarkets, kindergartens, schools and international schools around the listing and stores them. */
export async function POST(_req: Request, ctx: RouteContext<"/api/listings/[id]/nearby">) {
  if (READ_ONLY) return readOnlyResponse();
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  const l = await getListing(id);
  if (!l) return Response.json({ error: "Not found" }, { status: 404 });
  const nearby = await computeNearby(l);
  // Re-read so an edit made while the lookup ran is not lost.
  const fresh = (await getListing(id)) ?? l;
  await writeListing({ ...fresh, nearby });
  return Response.json(nearby);
}
