// Score every new commit on origin/main and publish it to the live dashboard.
//
//   node src/live.ts [--root DIR] [--interval 60]
//
// Run it in a checkout you don't edit: each round fast-forwards the checkout
// to origin/main, runs `pnpm parity --all-images` into DIR/runs/<sha>, then
// points DIR/latest.json at it. DIR/status.json says what is being scored.
// The dashboard (dashboard/vite.config.ts) watches both and updates live.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { PACKAGE_DIR, REPO_DIR } from "./paths.ts";

const { values: args } = parseArgs({
  options: {
    root: { type: "string", default: path.join(PACKAGE_DIR, ".live") },
    interval: { type: "string", default: "60" },
    once: { type: "boolean", default: false },
  },
});
const root = path.resolve(args.root);
fs.mkdirSync(path.join(root, "runs"), { recursive: true });

const git = (...argv: string[]) =>
  execFileSync("git", argv, { cwd: REPO_DIR, encoding: "utf8" }).trim();

const writeJson = (name: string, value: unknown) => {
  // Write then rename, so the dashboard never reads half a file.
  const file = path.join(root, name);
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  fs.renameSync(`${file}.tmp`, file);
};
const status = (value: Record<string, unknown>) =>
  writeJson("status.json", { ...value, since: new Date().toISOString() });

const latestSha = (): string | undefined => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, "latest.json"), "utf8"))
      .sha;
  } catch {
    return undefined;
  }
};

const run = (command: string, argv: string[], cwd: string, log: string) =>
  new Promise<number>((resolve) => {
    const out = fs.openSync(log, "a");
    spawn(command, argv, { cwd, stdio: ["ignore", out, out] }).on(
      "exit",
      (code) => {
        fs.closeSync(out);
        resolve(code ?? 1);
      },
    );
  });

async function round() {
  git("fetch", "-q", "origin", "main");
  const sha = git("rev-parse", "origin/main");
  if (sha === latestSha()) return;
  const subject = git("log", "-1", "--format=%s", sha);
  try {
    git("merge", "-q", "--ff-only", sha);
  } catch (error) {
    status({
      state: "blocked",
      sha,
      subject,
      message: `can't fast-forward ${REPO_DIR}: ${(error as Error).message.split("\n")[0]}`,
    });
    return;
  }
  const dir = path.join(root, "runs", sha);
  const log = path.join(root, "runs", `${sha}.log`);
  fs.rmSync(dir, { recursive: true, force: true });
  status({ state: "scoring", sha, subject, message: `log: ${log}` });
  await run("pnpm", ["install", "--frozen-lockfile"], REPO_DIR, log);
  const code = await run(
    "node",
    ["src/cli.ts", "--all-images", "--out", dir],
    PACKAGE_DIR,
    log,
  );
  if (!fs.existsSync(path.join(dir, "summary.json"))) {
    status({
      state: "failed",
      sha,
      subject,
      message: `parity exited ${code}; log: ${log}`,
    });
    return;
  }
  writeJson("latest.json", {
    dir: path.relative(root, dir),
    sha,
    subject,
    finishedAt: new Date().toISOString(),
  });
  status({ state: "idle" });
  // Keep the newest 3 runs.
  const runs = fs
    .readdirSync(path.join(root, "runs"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "runs", entry.name))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const old of runs.slice(3))
    fs.rmSync(old, { recursive: true, force: true });
}

for (;;) {
  try {
    await round();
  } catch (error) {
    status({
      state: "failed",
      message: (error as Error).message.split("\n")[0],
    });
  }
  if (args.once) break;
  await new Promise((resolve) =>
    setTimeout(resolve, Number(args.interval) * 1000),
  );
}
