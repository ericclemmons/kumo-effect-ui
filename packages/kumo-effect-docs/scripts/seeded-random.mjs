// Preload for the docs servers the parity check starts (`NODE_OPTIONS=--import`):
// server-rendered randoms (SkeletonLine widths) come from the same seeded
// sequence on both sites, restarted for each page request, as the browser's
// init script does in page-parity-lib.ts.
import http from "node:http";

let seed = 1;
Math.random = () => {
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
