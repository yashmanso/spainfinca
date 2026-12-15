// One command to get the latest version running on http://localhost:9999.
// It stops an old server on the port, pulls, installs, builds and starts, and says what went wrong if a step fails.
import { execSync, spawnSync } from "node:child_process";

const PORT = 9999;
const run = (cmd, opts = {}) => spawnSync(cmd, { shell: true, stdio: "inherit", ...opts }).status === 0;
const out = (cmd) => {
  try {
    return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
};
const step = (n, text) => console.log(`\n[${n}/5] ${text}`);
const fail = (text) => {
  console.error(`\nSTOPPED: ${text}\n`);
  process.exit(1);
};

step(1, `Stopping any server already running on port ${PORT}`);
if (process.platform === "win32") {
  const line = out(`netstat -ano | findstr :${PORT} | findstr LISTENING`);
  const pid = line.split(/\s+/).pop();
  if (pid) run(`taskkill /F /PID ${pid}`);
} else {
  const pids = out(`lsof -ti tcp:${PORT}`);
  if (pids) {
    run(`kill ${pids.split("\n").join(" ")}`);
    console.log(`Stopped process ${pids.split("\n").join(", ")}.`);
  } else console.log("No old server was running.");
}

step(2, "Fetching the latest version from GitHub");
const before = out("git rev-parse --short HEAD");
// --rebase keeps your listing commits that are not on GitHub yet and puts them after the app updates.
if (!run("git pull --rebase --autostash")) {
  const untracked = out("git status --porcelain");
  fail(
    "git could not pull. The message above says why. The usual cause is a file in this folder that blocks the update, " +
      "for example a profile export saved here. Move such files out of the project folder and run the command again." +
      (untracked ? `\nFiles git sees as changed or new:\n${untracked}` : ""),
  );
}
const after = out("git rev-parse --short HEAD");
console.log(before === after ? `Already at the latest version (${after}).` : `Updated from ${before} to ${after}.`);

step(3, "Installing packages");
if (!run("npm install --no-audit --no-fund")) fail("npm install failed. See the message above.");

step(4, "Building");
if (!run("npm run build")) fail("The build failed. See the message above.");

step(5, `Starting the server. Open http://localhost:${PORT} and check that the menu shows build ${after}.`);
run(`npx next start -p ${PORT}`);
