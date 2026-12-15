import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { dropPending, getListing, getPending } from "@/lib/server/store";
import { saveImport, type SaveRequest } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/import/pending/[token]">) {
  const { token } = await ctx.params;
  const p = await getPending(token);
  if (!p) return Response.json({ error: "This import has expired or was already saved." }, { status: 404 });
  return Response.json({ token, parsed: p.parsed, existing: await getListing(p.parsed.id) });
}

/** Saves the reviewed import. The body carries your edits and photo choices. */
export async function POST(req: Request, ctx: RouteContext<"/api/import/pending/[token]">) {
  if (READ_ONLY) return readOnlyResponse();
  const { token } = await ctx.params;
  const p = await getPending(token);
  if (!p) return Response.json({ error: "This import has expired or was already saved." }, { status: 404 });
  const body = (await req.json()) as SaveRequest;
  // The id and address always come from the parser, never from the edited form.
  const parsed = { ...body.parsed, id: p.parsed.id, url: p.parsed.url, source: p.parsed.source, images: p.parsed.images };
  const result = await saveImport({ ...body, parsed }, p.html);
  await dropPending(token);
  return Response.json(result);
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/import/pending/[token]">) {
  if (READ_ONLY) return readOnlyResponse();
  await dropPending((await ctx.params).token);
  return Response.json({ ok: true });
}
