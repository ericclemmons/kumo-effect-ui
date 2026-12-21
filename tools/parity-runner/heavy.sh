#!/bin/bash
# Run a heavy command (typecheck, vitest browser, Playwright, parity score) only when
# one of the 2 swarm-wide slots is free. Usage: heavy.sh <command...>
# Slots are atomic mkdir locks; a slot whose owner PID is gone is reclaimed.
SLOTS=2
DIR="$HOME/.agents/state/kumo-effect-ui/heavy-slots"
mkdir -p "$DIR"
slot=""
while [ -z "$slot" ]; do
  for i in $(seq 1 $SLOTS); do
    s="$DIR/$i"
    if mkdir "$s" 2>/dev/null; then
      echo $$ > "$s/pid"; echo "$*" > "$s/cmd"; slot="$s"; break
    fi
    pid=$(cat "$s/pid" 2>/dev/null)
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then rm -rf "$s"; fi
  done
  [ -z "$slot" ] && sleep 10
done
trap 'rm -rf "$slot"' EXIT INT TERM
"$@"
