import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { parsePage } from "@/lib/parse";
import { isIdealistaSearch, parseIdealistaSearch } from "@/lib/parse/idealista-search";
import { getListing, saveMarketSnapshot, savePending } from "@/lib/server/store";
import { quickUpdate } from "@/lib/server/service";

export const dynamic = "force-dynamic";

/**
 * Receives a page from the bookmarklet (a form POST from the listing site) or from the paste box (JSON).
 * - An idealista search page becomes a market snapshot (decision D020).
 * - During "Check all", a house you already saved is updated at once and the tab moves on (decision D021).
 * - Anything else is parsed and parked for review.
 */
export async function POST(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  if (READ_ONLY) {
    // An old bookmark that points at the online copy lands on a page that explains what to do.
    return type.includes("form") ? Response.redirect(new URL("/import?bookmark=online", req.url), 303) : readOnlyResponse();
  }
  let url = "";
  let html = "";
  let text = "";
  let quick = false;
  const isForm = type.includes("form");
  if (isForm) {
    const f = await req.formData();
    url = String(f.get("url") ?? "");
    html = String(f.get("html") ?? "");
    text = String(f.get("text") ?? "");
    quick = f.get("quick") === "1";
  } else {
    const j = (await req.json()) as { url?: string; html?: string; text?: string };
    url = j.url ?? "";
    html = j.html ?? "";
    text = j.text ?? "";
  }
  if (!/^https?:\/\//.test(url)) return Response.json({ error: "A listing address (starting with http) is needed." }, { status: 400 });
  if (!html && !text) return Response.json({ error: "The page content is empty." }, { status: 400 });

  if (html && isIdealistaSearch(url)) {
    const snap = await saveMarketSnapshot(parseIdealistaSearch(url, html), html);
    const target = `/prices?area=${encodeURIComponent(snap.areaKey)}&found=${snap.items.length}`;
    return isForm ? Response.redirect(new URL(target, req.url), 303) : Response.json({ snapshot: snap });
  }

  // Pasted plain text without HTML is wrapped so the same parser can read it.
  if (!html) html = `<html><body><pre>${text.replace(/</g, "&lt;")}</pre></body></html>`;
  const parsed = parsePage({ url, html, text });

  if (quick && isForm) {
    const done = await quickUpdate(parsed, html);
    if (done) return Response.redirect(new URL(`/check?id=${done.id}&changes=${done.changes}&price=${done.price ?? ""}&active=${done.active ? 1 : 0}`, req.url), 303);
  }

  const token = await savePending(parsed, html);
  if (isForm) return Response.redirect(new URL(`/import?pending=${token}${quick ? "&check=1" : ""}`, req.url), 303);
  return Response.json({ token, parsed, existing: await getListing(parsed.id) });
}
