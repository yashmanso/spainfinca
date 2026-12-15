import { READ_ONLY, readOnlyResponse } from "@/lib/read-only";
import { saveToGithub, status } from "@/lib/server/git";

export const dynamic = "force-dynamic";

export async function GET() {
  if (READ_ONLY) return Response.json({ added: [], changed: [], removed: [], ahead: 0, readOnly: true });
  return Response.json(await status(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  if (READ_ONLY) return readOnlyResponse();
  const r = await saveToGithub();
  return Response.json(r, { status: r.ok ? 200 : 500 });
}
