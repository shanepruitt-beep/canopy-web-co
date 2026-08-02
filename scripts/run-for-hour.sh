#!/bin/bash
set -a
source .env
set +a
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

END=$(( $(date +%s) + 3600 ))
RUN=0
while [ "$(date +%s)" -lt "$END" ]; do
  RUN=$((RUN+1))
  echo ""
  echo "=== RUN $RUN, $(date) ==="
  node agents/prospecting/daily-pipeline.mjs
  sleep 5
done

echo ""
echo "=== HOUR TEST COMPLETE, $RUN runs total ==="
