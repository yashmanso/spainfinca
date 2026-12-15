import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { deleteMarketArea, listMarket } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** All market snapshots (decision D020). */
export async function GET() {
  return Response.json(await listMarket(), { headers: { "Cache-Control": "no-store" } });
}

/** Deletes all snapshots of one area: DELETE /api/market?area=<key>. */
export async function DELETE(req: Request) {
  if (READ_ONLY) return readOnlyResponse();
  const area = new URL(req.url).searchParams.get("area") ?? "";
  try {
    await deleteMarketArea(area);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
