import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { refreshListing } from "@/lib/server/service";
import { listListings } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** "Update all": runs the Update button for every listing, one after the other. */
export async function POST() {
  if (READ_ONLY) return readOnlyResponse();
  const results: Array<{ id: string; mode?: string; changes?: number; error?: string }> = [];
  for (const l of await listListings()) {
    try {
      const r = await refreshListing(l.id);
      results.push({ id: l.id, mode: r?.mode, changes: r?.changes });
    } catch (e) {
      results.push({ id: l.id, error: (e as Error).message });
    }
  }
  return Response.json({ results, changed: results.filter((r) => (r.changes ?? 0) > 0).length });
}
