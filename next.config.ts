import type { NextConfig } from "next";
import { execSync } from "node:child_process";

// Stamped into the app so the user can see which version the browser is showing.
const commit = (() => {
  // Vercel may build without the git history, but it passes the commit in VERCEL_GIT_COMMIT_SHA.
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
})();

// On Vercel (VERCEL=1) the app runs read-only, because Vercel's file system cannot be written (decision D014).
// SPAINFINCA_READONLY=1 forces the same mode anywhere, for testing.
const readOnly = process.env.VERCEL === "1" || process.env.SPAINFINCA_READONLY === "1";

const nextConfig: NextConfig = {
  // The listing files are found by reading a folder at run time, which Next.js cannot see when it packs the app.
  // Naming them here makes Vercel ship them with the server code. Snapshots stay out (only needed locally).
  // Locally the files are read straight from disk, so this only matters on Vercel.
  outputFileTracingIncludes: {
    "/*": ["./data/listings/**/*", "./data/photos/**/*", "./data/market/**/*.json"],
  },
  // The decision log and progress log are not part of the online copy (decision D017).
  outputFileTracingExcludes: {
    "/*": ["./data/progress.json", "./docs/**/*", "./data/snapshots/**/*", "./data/market/**/*.html.gz"],
  },
  env: {
    NEXT_PUBLIC_READ_ONLY: readOnly ? "1" : "",
    NEXT_PUBLIC_BUILD_COMMIT: commit,
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
  },
  turbopack: {
    // Pin the project root so a lockfile in a parent folder (for example pnpm-lock.yaml in the home directory) is ignored.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
