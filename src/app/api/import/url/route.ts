import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { parsePage } from "@/lib/parse";
import { fetchPage } from "@/lib/server/fetch-page";
import { getListing, savePending } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * Tries to download a listing page directly. This works for many smaller agency sites.
 * Idealista and other large portals block it, and the answer then says to use the bookmarklet.
 */
export async function POST(req: Request) {
  if (READ_ONLY) return readOnlyResponse();
  const { url } = (await req.json()) as { url?: string };
  if (!url || !/^https?:\/\//.test(url)) return Response.json({ error: "Paste a full address starting with http." }, { status: 400 });
  const r = await fetchPage(url);
  if (!r.ok) {
    return Response.json({ blocked: true, error: `${r.reason[0].toUpperCase()}${r.reason.slice(1)}. Open the listing in your browser and click the "Send to Finca Finder" bookmark instead.` });
  }
  const parsed = parsePage({ url, html: r.html });
  const token = await savePending(parsed, r.html);
  return Response.json({ token, parsed, existing: await getListing(parsed.id) });
}
