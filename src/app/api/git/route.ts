import { saveToGithub, status } from "@/lib/server/git";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await status(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  const r = await saveToGithub();
  return Response.json(r, { status: r.ok ? 200 : 500 });
}
