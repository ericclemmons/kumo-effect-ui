// Live parity dashboard: `pnpm --filter @kumo-effect/parity dashboard`.
//
// Serves the report named by PARITY_REPORT (default: ../.live). That is either
// one `pnpm parity` output directory, or a live root written by `src/live.ts`
// (`latest.json` points at the newest finished run, `status.json` says what is
// being scored now). When either changes, the page reloads its data in place.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite-plus";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(
  process.env.PARITY_REPORT ?? path.join(here, "../.live"),
);
const registryFile = path.join(
  here,
  "../node_modules/@cloudflare/kumo/ai/component-registry.json",
);

const readJson = (file: string): any =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : undefined;

/** The finished run to show: the live root's latest run, or the root itself. */
function runDir(): string {
  const latest = readJson(path.join(root, "latest.json"));
  return latest?.dir ? path.resolve(root, latest.dir) : root;
}

function data() {
  const dir = runDir();
  for (const name of ["summary.json", "results.json"])
    if (!fs.existsSync(path.join(dir, name)))
      throw new Error(
        `${path.join(dir, name)} is missing: this is not a finished parity run. Run \`node src/live.ts\` or \`pnpm parity --all-images --out ${dir}\`.`,
      );
  const summary = readJson(path.join(dir, "summary.json"));
  const results = readJson(path.join(dir, "results.json"));
  if (!results.length) throw new Error(`${dir}/results.json has no results.`);
  if (/self-check/.test(String(summary.candidate)))
    throw new Error(`${dir} is a reference self-check, not a candidate run.`);
  const registry = readJson(registryFile) ?? {};
  return {
    dir,
    writtenAt: fs.statSync(path.join(dir, "summary.json")).mtime.toISOString(),
    latest: readJson(path.join(root, "latest.json")),
    status: readJson(path.join(root, "status.json")),
    summary,
    results,
    registry: [
      ...Object.keys(registry.components ?? {}),
      ...Object.keys(registry.blocks ?? {}),
    ],
  };
}

function parityData(): Plugin {
  return {
    name: "parity-data",
    configureServer(server) {
      fs.mkdirSync(root, { recursive: true });
      server.watcher.add(root);
      const changed = (file: string) => {
        if (
          /(latest|status|summary)\.json$/.test(file) &&
          path.resolve(file).startsWith(root)
        )
          server.ws.send({ type: "custom", event: "parity:update" });
      };
      server.watcher.on("add", changed);
      server.watcher.on("change", changed);
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://x");
        if (url.pathname === "/api/data") {
          try {
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(data()));
          } catch (error) {
            // Never an empty page that reads as "not ported": the client shows this error.
            res.statusCode = 503;
            res.end(
              JSON.stringify({
                error: (error as Error).message,
                status: readJson(path.join(root, "status.json")),
              }),
            );
          }
          return;
        }
        if (url.pathname.startsWith("/img/")) {
          const dir = runDir();
          const file = path.join(
            dir,
            decodeURIComponent(url.pathname.slice(5)),
          );
          if (!file.startsWith(dir) || !fs.existsSync(file)) {
            res.statusCode = 404;
            return void res.end();
          }
          res.setHeader("content-type", "image/png");
          res.setHeader("cache-control", "max-age=31536000, immutable");
          return void fs.createReadStream(file).pipe(res);
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: here,
  plugins: [parityData()],
  server: { port: Number(process.env.PORT ?? 4520), strictPort: true },
});
