/**
 * "Save to GitHub": commits the listing data and pushes it. Server only.
 * Only data/listings, data/photos and data/snapshots are staged, so app code is never committed by accident.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const PATHS = ["data/listings", "data/photos", "data/snapshots"];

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

const idOf = (p: string) => p.replace(/^data\/(listings|photos|snapshots)\//, "").split("/")[0].replace(/\.json$/, "");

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
      if (!file.startsWith("data/listings/")) continue;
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

export async function saveToGithub(): Promise<{ ok: boolean; message: string }> {
  const s = await status();
  if (s.error) return { ok: false, message: s.error };
  const total = s.added.length + s.changed.length + s.removed.length;
  try {
    if (total > 0) {
      await git(["add", "-A", "--", ...PATHS]);
      const parts = [
        s.added.length && `add ${s.added.length}`,
        s.changed.length && `update ${s.changed.length}`,
        s.removed.length && `remove ${s.removed.length}`,
      ].filter(Boolean);
      const body = [...s.added.map((i) => `added ${i}`), ...s.changed.map((i) => `updated ${i}`), ...s.removed.map((i) => `removed ${i}`)].join("\n");
      await git(["commit", "-m", `Listings: ${parts.join(", ")}`, "-m", body]);
    }
    try {
      await git(["push"]);
    } catch {
      // The remote has newer commits (for example app updates). Rebase the data commit on top and push again.
      await git(["pull", "--rebase", "--autostash"]);
      await git(["push"]);
    }
    return { ok: true, message: total ? `Saved ${total} listing change(s) to GitHub.` : "Nothing new to commit. Pushed any earlier commits." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
