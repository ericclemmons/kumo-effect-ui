// Preload for the docs servers the parity check starts (`NODE_OPTIONS=--import`):
// server-rendered randoms (SkeletonLine widths) come from the same seeded
// sequence on both sites, restarted for each page request, as the browser's
// init script does in page-parity-lib.ts.
import http from "node:http";

const random = Math.random;
// Vite's module runner names its server calls with random ids; a sequence
// that restarts per request repeats them and the renders time out.
const internal =
  /vite-plus-core|[\\/]vite[\\/]dist|[\\/]nanoid[\\/]|[\\/]astro[\\/]dist/;

let seed = 1;
Math.random = () => {
  // Only the direct caller: a component rendered through Vite has Vite
  // frames further down its stack.
  const [, , caller = ""] = (new Error().stack ?? "").split("\n");
  if (internal.test(caller)) return random();
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (event, request, ...rest) {
  // A page, not a module or asset: Vite serves those with an extension or `?`.
  if (
    event === "request" &&
    request?.method === "GET" &&
    !/\.[a-z0-9]+(\?|$)|\?/i.test(request.url ?? "")
  )
    seed = 1;
  return emit.call(this, event, request, ...rest);
};
