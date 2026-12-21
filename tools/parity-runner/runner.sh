#!/bin/bash
# The one shared parity runner (Eric, 2026-12-17). Owned by the Manager.
#   start: nohup ~/.agents/state/kumo-effect-ui/runner.sh >> ~/.agents/state/kumo-effect-ui/runner.log 2>&1 &
#   stop:  kill $(cat ~/.agents/state/kumo-effect-ui/runner.pid)
# - Checkout ~/.t3/worktrees/kumo-effect-ui/runner follows origin/main: fetched every 30 s,
#   fast-forwarded only between runs.
# - One Vitest Browser Mode process, headless (Eric, 2026-12-17: watch it in Vitest UI), Vitest UI on :51300, JSON results to
#   ~/.agents/state/kumo-effect-ui/parity-results.json.
# - When main moves, it rebuilds fixtures, clears Vite's pre-bundle cache (the port is
#   pre-bundled, so watch mode alone would keep testing old code) and restarts Vitest.
#   A restart waits for the current run to finish, so every run completes and the
#   results file is always a full suite.
# - Typecheck runs separately: typecheck.sh (one-shot tsc per new main commit).
STATE="$HOME/.agents/state/kumo-effect-ui"
# Run from a copy, so editing runner.sh never corrupts the running loop.
if [ "$0" != "$STATE/.runner.run.sh" ]; then cp "$0" "$STATE/.runner.run.sh"; exec bash "$STATE/.runner.run.sh"; fi
REPO="$HOME/.t3/worktrees/kumo-effect-ui/runner"
PKG="$REPO/packages/kumo-parity"
RESULTS="$STATE/parity-results.json"
echo $$ > "$STATE/runner.pid"

vitest_pid=""; tsc_pid=""
start_vitest() {
  # Docs servers from the last run hold their ports; free them first.
  for port in 51321 51400; do lsof -tiTCP:$port -sTCP:LISTEN | xargs kill 2>/dev/null; done
  sleep 1
  rm -rf "$PKG/node_modules/.vite/vitest"
  # Per-state results from older runs (other shard counts) would mix with this run's.
  rm -rf "$PKG/.vitest-parity"
  (cd "$PKG" && timeout 300 node src/cli.ts --fixtures-only) || echo "fixtures step failed (offline?); using the existing inventory"
  # The Astro docs import kumo's generated registry (gitignored); rebuild it.
  (cd "$REPO" && timeout 300 pnpm --filter @cloudflare/kumo codegen:registry >/dev/null 2>&1) || echo "codegen:registry failed"
  (cd "$PKG" && exec ./node_modules/.bin/vp test --config vitest.config.ts \
    --ui --watch --open=false --api.port=51300 --api.strictPort \
    --reporter=default --reporter=json --outputFile.json="$RESULTS.tmp") &
  vitest_pid=$!
  echo "$(date '+%T') vitest started pid $vitest_pid at $(git -C "$REPO" rev-parse --short HEAD)"
}
TSC_REPO="$HOME/.t3/worktrees/kumo-effect-ui/runner-tsc"
start_tsc() {
  (cd "$TSC_REPO/packages/kumo-effect" && exec ./node_modules/.bin/tsc --noEmit --watch --preserveWatchOutput > "$STATE/typecheck.log" 2>&1) &
  tsc_pid=$!
  (cd "$TSC_REPO/packages/kumo-effect-docs" && exec ./node_modules/.bin/tsc --noEmit --watch --preserveWatchOutput > "$STATE/typecheck-docs.log" 2>&1) &
  tsc_docs_pid=$!
}
cleanup() { kill $vitest_pid $tsc_pid $tsc_docs_pid 2>/dev/null; pkill -P $$ 2>/dev/null; rm -f "$STATE/runner.pid"; exit 0; }
trap cleanup INT TERM

# Catch up on start, so a manual restart tests current main.
git -C "$REPO" fetch -q origin main && git -C "$REPO" merge -q --ff-only origin/main
start_vitest
pending=""
while true; do
  sleep 30
  # Publish each finished run atomically.
  if [ -s "$RESULTS.tmp" ] && [ "$RESULTS.tmp" -nt "$RESULTS" ]; then
    python3 - "$RESULTS.tmp" "$RESULTS" "$(git -C "$REPO" rev-parse --short HEAD)" <<'EOF' || true
import json, sys, datetime
src, dst, head = sys.argv[1:4]
r = json.load(open(src))
r["parityHead"] = head
r["parityFinishedAt"] = datetime.datetime.now().isoformat(timespec="seconds")
allt = [a for f in r.get("testResults", []) for a in f.get("assertionResults", [])]
pending = sum(a.get("status") not in ("passed", "failed", "skipped") for a in allt)
tests = [a for a in allt if a.get("status") in ("passed", "failed")]
def score(ts):
    p = sum(a.get("status") == "passed" for a in ts)
    return p, len(ts), (round(100 * p / len(ts), 2) if ts else None)
isdocs = lambda a: (a.get("fullName") or a.get("title") or "").startswith("docs:")
cp, ct, r["parityScore"] = score([a for a in tests if not isdocs(a)])
dp, dt, r["parityDocsScore"] = score([a for a in tests if isdocs(a)])
r["parityComponents"] = {"passed": cp, "total": ct}
r["parityDocs"] = {"passed": dp, "total": dt}
prev = {}
try: prev = json.load(open(dst))
except Exception: pass
prev_total = (prev.get("parityComponents") or {}).get("total") or 0
comp_total = sum(1 for a in tests if not (a.get("fullName") or "").startswith("docs:"))
broken = r.get("numRuntimeErrors") or any(f.get("status") == "failed" and not f.get("assertionResults") for f in r.get("testResults", []))
if not tests or broken or pending or comp_total < 0.9 * prev_total:
    print(f"{r['parityFinishedAt']} run at {head} is incomplete ({len(tests)} tests, pending: {pending}, runtime errors: {bool(broken)}); keeping the previous results"); sys.exit(0)
json.dump(r, open(dst, "w"))
print(f"{r['parityFinishedAt']} results at {head}: components {cp}/{ct} = {r['parityScore']}%, docs {dp}/{dt} = {r['parityDocsScore']}%")
EOF
    # Only a run that wrote a report counts as finished; consume the report either way.
    if grep -q "results at\|is incomplete" <(tail -1 "$STATE/runner.log"); then pending_ready=1; fi
    mv "$RESULTS.tmp" "$RESULTS.last-tmp" 2>/dev/null
    # Keep a copy of the last complete run's per-state rows and images for agents.
    if grep -q "results at" <(tail -1 "$STATE/runner.log"); then
      rm -rf "$STATE/parity-last.tmp" && cp -R "$PKG/.vitest-parity" "$STATE/parity-last.tmp" && rm -rf "$STATE/parity-last" && mv "$STATE/parity-last.tmp" "$STATE/parity-last"
    fi
  fi
  git -C "$REPO" fetch -q origin main || continue
  [ "$(git -C "$REPO" rev-parse HEAD)" != "$(git -C "$REPO" rev-parse origin/main)" ] && pending=1
  # Update the checkout only between runs: a file change mid-run makes the
  # config's re-bundle hook restart the server and drop the browser.
  if [ -n "$pending" ] && { [ -n "$pending_ready" ] || ! kill -0 $vitest_pid 2>/dev/null; }; then
    kill $vitest_pid 2>/dev/null; pkill -f "api.port=51300" 2>/dev/null; sleep 3
    old=$(git -C "$REPO" rev-parse HEAD)
    git -C "$REPO" merge -q --ff-only origin/main || echo "ff failed"
    git -C "$REPO" diff --quiet "$old" HEAD -- pnpm-lock.yaml || (cd "$REPO" && pnpm install --frozen-lockfile >/dev/null)
    echo "$(date '+%T') main moved to $(git -C "$REPO" rev-parse --short HEAD)"
    start_vitest
    pending=""; pending_ready=""
  fi
done
