import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { stagePaths } from "@/lib/server/git";

/** Decision D026: Save to GitHub failed with "pathspec 'data/market' did not match any files" when that folder did not exist. */
describe("stagePaths", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "sf-git-"));
  const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, stdio: "pipe" });
  git("init", "-q");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "test");
  mkdirSync(path.join(dir, "data/listings"), { recursive: true });
  writeFileSync(path.join(dir, "data/listings/a.json"), "{}");
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("leaves out a folder that does not exist (the reported error)", async () => {
    expect(await stagePaths(dir)).toEqual(["data/listings"]);
    // The exact git command that failed now succeeds.
    expect(() => git("add", "-A", "--", "data/listings")).not.toThrow();
  });

  it("keeps a deleted folder that git still tracks, so the deletion is saved", async () => {
    mkdirSync(path.join(dir, "data/market/x"), { recursive: true });
    writeFileSync(path.join(dir, "data/market/x/2026-12-15.json"), "{}");
    git("add", "-A");
    git("commit", "-qm", "x");
    rmSync(path.join(dir, "data/market"), { recursive: true });
    expect(await stagePaths(dir)).toContain("data/market");
  });
});
