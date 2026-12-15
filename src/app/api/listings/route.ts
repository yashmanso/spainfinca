import { listListings } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await listListings(), { headers: { "Cache-Control": "no-store" } });
}
