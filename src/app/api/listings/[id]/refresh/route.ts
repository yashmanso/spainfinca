import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { refreshListing } from "@/lib/server/service";
import { validId } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** The Update button on a listing page. */
export async function POST(_req: Request, ctx: RouteContext<"/api/listings/[id]/refresh">) {
  if (READ_ONLY) return readOnlyResponse();
  const { id } = await ctx.params;
  if (!validId(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
  try {
    const r = await refreshListing(id);
    return r ? Response.json(r) : Response.json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
