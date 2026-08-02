#!/bin/bash
set -a
source .env
set +a
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

# Hard ceiling per city, implemented in portable bash (macOS doesn't ship GNU
# `timeout` by default, and this project avoids Homebrew to sidestep needing
# admin password). Guarantees no single city can ever hang the whole loop
# again the way Memphis did overnight 2026-08-02 (88 minutes before it was
# manually killed). 600s = 10 minutes, comfortably above the tuned client's
# own worst case in prospect.mjs.
run_with_timeout() {
  local limit=$1
  shift
  "$@" &
  local pid=$!
  local waited=0
  while kill -0 "$pid" 2>/dev/null; do
    if [ "$waited" -ge "$limit" ]; then
      echo "HARD-KILLED after ${limit}s, moving to next city."
      kill -9 "$pid" 2>/dev/null
      wait "$pid" 2>/dev/null
      return 124
    fi
    sleep 2
    waited=$((waited+2))
  done
  wait "$pid"
  return $?
}

RUN=0
while true; do
  RUN=$((RUN+1))
  echo ""
  echo "=== RUN $RUN, $(date) ==="
  run_with_timeout 600 node agents/prospecting/daily-pipeline.mjs
  sleep 30
done
