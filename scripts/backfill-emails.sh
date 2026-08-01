#!/bin/bash
set -a
source .env
set +a
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"

BUSINESSES=(
  "aaron-s-tree-trimming-service|Aaron's Tree Trimming Service|Ozark, MO"
  "eco-sweep-llc|Eco Sweep LLC|Ozark, MO"
  "oneys-tree-removal-and-firewood-services|Oneys Tree Removal and Firewood Services|Ozark, MO"
  "ozark-tree-and-landscape|Ozark Tree and Landscape|Barnett, MO"
  "ozark-valley-earthworks|Ozark Valley Earthworks, Inc.|Ozark, MO"
  "somo-tree-service|SOMO Tree Service|Ozark, MO"
  "twilight-tree-and-landscapes|Twilight Tree and Landscapes|Ozark, MO"
)

for entry in "${BUSINESSES[@]}"; do
  IFS='|' read -r slug name location <<< "$entry"
  echo ""
  echo "############################################"
  echo "### Re-researching: $name ###"
  echo "############################################"
  node agents/research/build-site.mjs "$name" "$location" || { echo "FAILED: $name"; continue; }

  email=$(python3 -c "import json; print(json.load(open('data/generated/$slug.json')).get('email') or '')")
  if [ -n "$email" ]; then
    echo ">>> Found email for $name: $email"
    node agents/proofread/run-proofread.mjs "$slug" || { echo "PROOFREAD FAILED: $name"; continue; }
    node agents/outreach/generate-outreach.mjs "$slug" Shane || { echo "OUTREACH FAILED: $name"; continue; }
    node agents/outreach/create-gmail-draft.mjs "$slug" || echo "GMAIL DRAFT FAILED: $name"
  else
    echo ">>> Still no email found for $name."
  fi
done

echo ""
echo "### BACKFILL COMPLETE ###"
