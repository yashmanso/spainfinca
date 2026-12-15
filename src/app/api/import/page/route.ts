import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { parsePage } from "@/lib/parse";
import { getListing, savePending } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/**
 * Receives a listing page from the bookmarklet (a form POST from the listing site) or from the paste box (JSON).
 * The page is parsed and parked for review. A form POST is redirected to the review screen.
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
  const isForm = type.includes("form");
  if (isForm) {
    const f = await req.formData();
    url = String(f.get("url") ?? "");
    html = String(f.get("html") ?? "");
    text = String(f.get("text") ?? "");
  } else {
    const j = (await req.json()) as { url?: string; html?: string; text?: string };
    url = j.url ?? "";
    html = j.html ?? "";
    text = j.text ?? "";
  }
  if (!/^https?:\/\//.test(url)) return Response.json({ error: "A listing address (starting with http) is needed." }, { status: 400 });
  if (!html && !text) return Response.json({ error: "The page content is empty." }, { status: 400 });
  // Pasted plain text without HTML is wrapped so the same parser can read it.
  if (!html) html = `<html><body><pre>${text.replace(/</g, "&lt;")}</pre></body></html>`;

  const parsed = parsePage({ url, html, text });
  const token = await savePending(parsed, html);
  if (isForm) return Response.redirect(new URL(`/import?pending=${token}`, req.url), 303);
  return Response.json({ token, parsed, existing: await getListing(parsed.id) });
}
