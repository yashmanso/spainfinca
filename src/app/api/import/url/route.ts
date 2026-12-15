import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { parsePage } from "@/lib/parse";
import { getListing, savePending } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * Tries to download a listing page directly. This works for many smaller agency sites.
 * Idealista and other large portals block it with an anti-bot wall, and the answer then says to use the bookmarklet.
 */
export async function POST(req: Request) {
  if (READ_ONLY) return readOnlyResponse();
  const { url } = (await req.json()) as { url?: string };
  if (!url || !/^https?:\/\//.test(url)) return Response.json({ error: "Paste a full address starting with http." }, { status: 400 });
  let html: string;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "en,es;q=0.8",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(20_000),
    });
    html = await res.text();
    const blocked = res.status === 403 || res.status === 429 || /captcha|datadome|access denied|are you a robot/i.test(html.slice(0, 5000));
    if (!res.ok || blocked) {
      return Response.json({ blocked: true, error: `The site refused an automatic download (HTTP ${res.status}). Open the listing in your browser and click the "Send to Finca Finder" bookmark instead.` }, { status: 200 });
    }
  } catch (e) {
    return Response.json({ blocked: true, error: `Could not download the page (${(e as Error).message}). Use the bookmarklet instead.` }, { status: 200 });
  }
  const parsed = parsePage({ url, html });
  const token = await savePending(parsed, html);
  return Response.json({ token, parsed, existing: await getListing(parsed.id) });
}
