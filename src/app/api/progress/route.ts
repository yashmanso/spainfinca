import { READ_ONLY } from "@/lib/read-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { normalizeProgress, parseDecisions } from "./parse";

// Read the files on every request. Never cache.
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  // Not part of the online copy (decision D017).
  if (READ_ONLY) return Response.json({ error: "Not found" }, { status: 404 });
  const root = process.cwd();
  let rawProgress: unknown;
  try {
    rawProgress = JSON.parse(await readFile(path.join(root, "data", "progress.json"), "utf8"));
  } catch (e) {
    return Response.json({ error: `Could not read data/progress.json (${(e as Error).message}).` }, { status: 500, headers: NO_STORE });
  }
  let decisions: ReturnType<typeof parseDecisions> = [];
  try {
    decisions = parseDecisions(await readFile(path.join(root, "docs", "DECISIONS.md"), "utf8"));
  } catch {
    // The decision log is optional.
  }
  return Response.json({ progress: normalizeProgress(rawProgress), decisions }, { headers: NO_STORE });
}
