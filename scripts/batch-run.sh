#!/bin/bash
set -a
source .env
set +a
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

LOCATION="Ozark, MO"

NEW_PROSPECTS=(
  "Premier Mowing & Tree Service"
  "Hawkins Tree Service LLC"
  "The Canopy Man, LLC"
  "Ozark Valley Earthworks"
  "Eco Sweep LLC"
  "Ozark Tree and Landscape"
  "Brandon's Tree Service"
  "Twilight Tree and Landscapes"
  "Aaron's Tree Trimming Service"
  "Nixdorf Tree Service"
  "Oneys Tree Removal and Firewood Services"
)

run_rest_of_pipeline() {
  local slug="$1"
  local name="$2"
  echo "=== Proofread: $name ==="
  node agents/proofread/run-proofread.mjs "$slug" || { echo "PROOFREAD FAILED: $name, skipping deploy/outreach"; return 1; }
  echo "=== Deploy Preview: $name ==="
  node agents/onboarding/deploy-preview.mjs "$slug" || { echo "DEPLOY FAILED: $name, skipping outreach"; return 1; }
  echo "=== Outreach: $name ==="
  node agents/outreach/generate-outreach.mjs "$slug" Shane || { echo "OUTREACH FAILED: $name"; return 1; }
  echo "=== DONE: $name ==="
}

echo "### SOMO Tree Service (already researched/generated) ###"
run_rest_of_pipeline "somo-tree-service" "SOMO Tree Service"

for name in "${NEW_PROSPECTS[@]}"; do
  echo ""
  echo "############################################"
  echo "### $name ###"
  echo "############################################"
  slug=$(echo "$name" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g' | sed -E 's/(^-|-$)//g')
  echo "=== Research + Generate: $name ($slug) ==="
  node agents/research/build-site.mjs "$name" "$LOCATION" || { echo "RESEARCH/GENERATE FAILED: $name, skipping rest"; continue; }
  run_rest_of_pipeline "$slug" "$name"
done

echo ""
echo "### BATCH COMPLETE ###"
node agents/crm/pipeline.mjs
