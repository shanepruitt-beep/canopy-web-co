#!/bin/bash
set -a
source .env
set +a
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

BUSINESSES=(
  "cherokee-tree-care|Cherokee Tree Care|Nixa, MO"
  "vanfosson-tree-service|VanFosson Tree Service|Nixa, MO"
  "tim-walters-enterprises-llc|Tim Walters Enterprises LLC|Nixa, MO"
  "southwest-tree|Southwest Tree|Nixa, MO"
)

for entry in "${BUSINESSES[@]}"; do
  IFS='|' read -r slug name location <<< "$entry"
  echo ""
  echo "############################################"
  echo "### $name ###"
  echo "############################################"
  node agents/research/build-site.mjs "$name" "$location" || { echo "RESEARCH/GENERATE FAILED: $name"; continue; }
  node agents/proofread/run-proofread.mjs "$slug" || { echo "PROOFREAD FAILED: $name"; continue; }
  node agents/onboarding/deploy-preview.mjs "$slug" || { echo "DEPLOY FAILED: $name"; continue; }
  node agents/outreach/generate-outreach.mjs "$slug" Shane || { echo "OUTREACH FAILED: $name"; continue; }
  node agents/outreach/create-gmail-draft.mjs "$slug" || echo "GMAIL DRAFT FAILED: $name"
done

echo ""
echo "### BATCH COMPLETE ###"
