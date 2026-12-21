#!/bin/bash
# Shared typecheck loop (replaces tsc --watch, which ran out of heap as main moved).
# For each new origin/main commit: one-shot tsc for kumo-effect, then kumo-effect-docs,
# in checkout runner-tsc. Writes typecheck.log / typecheck-docs.log, then the checked
# commit to typecheck.checked only once both finish.
#   start: nohup ~/.agents/state/kumo-effect-ui/typecheck.sh >> ~/.agents/state/kumo-effect-ui/typecheck-loop.log 2>&1 &
STATE="$HOME/.agents/state/kumo-effect-ui"
if [ "$0" != "$STATE/.typecheck.run.sh" ]; then cp "$0" "$STATE/.typecheck.run.sh"; exec bash "$STATE/.typecheck.run.sh"; fi
REPO="$HOME/.t3/worktrees/kumo-effect-ui/runner-tsc"
export NODE_OPTIONS="--max-old-space-size=8192"
echo $$ > "$STATE/typecheck.pid"
checked=""
while true; do
  git -C "$REPO" fetch -q origin main && git -C "$REPO" merge -q --ff-only origin/main 2>/dev/null
  head=$(git -C "$REPO" rev-parse --short HEAD)
  if [ "$head" != "$checked" ]; then
    git -C "$REPO" diff --quiet HEAD@{1} HEAD -- pnpm-lock.yaml 2>/dev/null || (cd "$REPO" && pnpm install --frozen-lockfile >/dev/null 2>&1)
    for pkg in kumo-effect kumo-effect-docs; do
      log="$STATE/typecheck.log"; [ "$pkg" = kumo-effect-docs ] && log="$STATE/typecheck-docs.log"
      (cd "$REPO/packages/$pkg" && ./node_modules/.bin/tsc --noEmit > "$log.tmp" 2>&1; n=$(grep -c "error TS" "$log.tmp"); echo "$(date '+%T') $head: $n errors" >> "$log.tmp"; mv "$log.tmp" "$log")
    done
    echo "$head" > "$STATE/typecheck.checked"
    checked="$head"
    echo "$(date '+%T') checked $head"
  fi
  sleep 30
done
