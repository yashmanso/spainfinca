import { readPhoto } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Serves saved photos from data/photos. Files in public/ are fixed at build time, so photos added later are served here. */
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[...path]">) {
  const { path } = await ctx.params;
  const buf = await readPhoto(path.join("/"));
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-cache" } });
}
