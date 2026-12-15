import type { NextConfig } from "next";
import { execSync } from "node:child_process";

// Stamped into the app so the user can see which version the browser is showing.
const commit = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
})();

// cacheComponents and partialPrefetching are left off on purpose (see docs/DECISIONS.md D013).
// The app is a client-side calculator that keeps its state in the browser.
const nextConfig: NextConfig = {
  env: {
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
