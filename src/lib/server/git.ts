/**
 * "Save to GitHub": commits the listing data and pushes it. Server only.
 * Only data/listings, data/photos, data/snapshots and data/market are staged, so app code is never committed by accident.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import path from "node:path";

const run = promisify(execFile);
const PATHS = ["data/listings", "data/photos", "data/snapshots", "data/market"];

/**
 * The data folders git can be asked about: those that exist on disk, or that git still tracks (so deleting a whole
 * folder is saved too). git stops with "pathspec did not match any files" for a folder that is neither (decision D026).
 */
export async function stagePaths(cwd = process.cwd()): Promise<string[]> {
  const out: string[] = [];
  for (const p of PATHS) {
    if (existsSync(path.join(cwd, p))) out.push(p);
    else if ((await run("git", ["ls-files", "--", p], { cwd })).stdout.trim()) out.push(p);
  }
  return out;
}

async function git(args: string[], raw = false) {
  const { stdout, stderr } = await run("git", args, { cwd: process.cwd(), maxBuffer: 10 * 1024 * 1024 });
  // Raw keeps leading spaces, which carry meaning in "git status --porcelain" (" M file").
  return raw ? stdout : (stdout + stderr).trim();
}

export interface GitStatus {
  added: string[];
  changed: string[];
  removed: string[];
  ahead: number;
  error?: string;
}

/** The listing id a changed file belongs to. Market snapshots count as "area <name>". */
const idOf = (p: string) =>
  p.startsWith("data/market/") ? `area ${p.split("/")[2]}` : p.replace(/^data\/(listings|photos|snapshots)\//, "").split("/")[0].replace(/\.json$/, "");

export async function status(): Promise<GitStatus> {
  try {
    const out = await git(["status", "--porcelain", "--untracked-files=all", "--", ...PATHS], true);
    const added = new Set<string>();
    const changed = new Set<string>();
    const removed = new Set<string>();
    const lines = out.split("\n").filter((l) => l && !l.endsWith(".gitkeep"));
    for (const line of lines) {
      const code = line.slice(0, 2);
      const file = line.slice(3);
      if (!file.startsWith("data/listings/") && !(file.startsWith("data/market/") && file.endsWith(".json"))) continue;
      const id = idOf(file);
      if (code.includes("?") || code.includes("A")) added.add(id);
      else if (code.includes("D")) removed.add(id);
      else changed.add(id);
    }
    // Photo or snapshot-only changes count as a change to that listing.
    for (const line of lines) {
      const id = idOf(line.slice(3));
      if (!added.has(id) && !removed.has(id)) changed.add(id);
    }
    let ahead = 0;
    try {
      ahead = Number(await git(["rev-list", "--count", "@{u}..HEAD"])) || 0;
    } catch {
      // No upstream configured.
    }
    return { added: [...added], changed: [...changed], removed: [...removed], ahead };
  } catch (e) {
    return { added: [], changed: [], removed: [], ahead: 0, error: (e as Error).message };
  }
}

/** Pushes are often larger than git's 1 MB default upload buffer (photos + page snapshots). */
const BIG_BUFFER = ["-c", "http.postBuffer=524288000"];

export type PushProblem = "behind" | "transport" | "other";

/** Sorts a failed push by its cause, so the right repair is tried. Pure, tested in tests/git.test.ts. */
export function classifyPushError(message: string): PushProblem {
  if (/non-fast-forward|fetch first|\[rejected\]|updates were rejected/i.test(message)) return "behind";
  if (/RPC failed|HTTP [45]\d\d|unexpected disconnect|remote end hung up|early EOF|sideband|curl \d+/i.test(message)) return "transport";
  return "other";
}

/**
 * Push with a large upload buffer (only for this command, your git settings stay unchanged).
 * If GitHub has newer commits, rebase on top and push again.
 * If the upload itself fails ("RPC failed; HTTP 400"), retry over HTTP/1.1 (decision D015).
 */
async function pushWithRetries(): Promise<void> {
  const push = (extra: string[] = []) => git([...BIG_BUFFER, ...extra, "push"]);
  try {
    await push();
    return;
  } catch (e) {
    const problem = classifyPushError((e as Error).message);
    if (problem === "behind") {
      await git(["pull", "--rebase", "--autostash"]);
      await push();
      return;
    }
    if (problem === "transport") {
      await push(["-c", "http.version=HTTP/1.1"]);
      return;
    }
    throw e;
  }
}

export async function saveToGithub(): Promise<{ ok: boolean; message: string }> {
  const s = await status();
  if (s.error) return { ok: false, message: s.error };
  const total = s.added.length + s.changed.length + s.removed.length;
  try {
    if (total > 0) {
      await git(["add", "-A", "--", ...(await stagePaths())]);
      const parts = [
        s.added.length && `add ${s.added.length}`,
        s.changed.length && `update ${s.changed.length}`,
        s.removed.length && `remove ${s.removed.length}`,
      ].filter(Boolean);
      const body = [...s.added.map((i) => `added ${i}`), ...s.changed.map((i) => `updated ${i}`), ...s.removed.map((i) => `removed ${i}`)].join("\n");
      await git(["commit", "-m", `Listings: ${parts.join(", ")}`, "-m", body]);
    }
    await pushWithRetries();
    return { ok: true, message: total ? `Saved ${total} listing change(s) to GitHub.` : "Nothing new to commit. Pushed any earlier commits." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
