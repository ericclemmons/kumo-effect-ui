#!/bin/bash
# Keeps the :4400 Effect docs dev server on origin/main.
REPO="$HOME/.t3/worktrees/kumo-effect-ui/docs-preview"
STATE="$HOME/.agents/state/kumo-effect-ui"
DOCS="$REPO/packages/kumo-effect-docs"
log() { echo "$(date '+%F %T') $*" >> "$STATE/docs-preview-loop.log"; }

start() {
  lsof -tiTCP:4400 -sTCP:LISTEN | xargs kill 2>/dev/null; sleep 2
  (cd "$DOCS" && nohup pnpm dev </dev/null >> "$STATE/docs-preview.log" 2>&1 &)
  log "dev server started at $(git -C "$REPO" rev-parse --short HEAD)"
}

registry() {
  (cd "$REPO" && pnpm --filter @cloudflare/kumo codegen:registry >/dev/null 2>&1) \
    || cp "$HOME/.t3/worktrees/kumo-effect-ui/runner/packages/kumo/ai/component-registry.json" "$REPO/packages/kumo/ai/" 2>/dev/null
}

lsof -tiTCP:4400 -sTCP:LISTEN >/dev/null || start
while true; do
  sleep 30
  git -C "$REPO" fetch -q origin main || continue
  old=$(git -C "$REPO" rev-parse HEAD)
  if [ "$old" != "$(git -C "$REPO" rev-parse origin/main)" ]; then
    git -C "$REPO" merge -q --ff-only origin/main || { log "ff failed"; continue; }
    log "main moved to $(git -C "$REPO" rev-parse --short HEAD)"
    restart=""
    if ! git -C "$REPO" diff --quiet "$old" HEAD -- pnpm-lock.yaml; then
      (cd "$REPO" && pnpm install --frozen-lockfile >/dev/null 2>&1) && log "deps installed"; restart=1
    fi
    if ! git -C "$REPO" diff --quiet "$old" HEAD -- packages/kumo-docs-astro/src/components/demos packages/kumo/src; then registry; fi
    git -C "$REPO" diff --quiet "$old" HEAD -- packages/kumo-effect-docs/vite.config.ts packages/kumo-effect-docs/package.json packages/kumo-effect-docs/plugins || restart=1
    # A committed node_modules symlink can replace the real directory on fast-forward.
    for d in "$REPO"/packages/*/node_modules "$REPO/node_modules"; do
      [ -L "$d" ] && { rm "$d"; (cd "$REPO" && pnpm install --frozen-lockfile --offline >/dev/null 2>&1); log "repaired node_modules symlink $d"; restart=1; }
    done
    [ -n "$restart" ] && start
  fi
  lsof -tiTCP:4400 -sTCP:LISTEN >/dev/null || start
done
