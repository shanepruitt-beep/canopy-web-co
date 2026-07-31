# Proofread Agent

Checks a generated site for real problems before it ever goes to a business: broken internal links, missing image alt text, phone number inconsistencies, leftover placeholder text, em dashes, and an honesty check specific to this niche (the storm/emergency banner only shows if the business actually offers emergency service).

Pure code, no AI call, so it costs nothing to run and it's instant.

## Files

- `proofread.mjs` — the actual checks, run against a built site (`dist/`).
- `run-proofread.mjs` — the command you run: builds the site for a given business, then checks it.

## Usage

```
node agents/proofread/run-proofread.mjs <slug>
```

Same slug convention as the other agents (matches the filename in `data/generated/`). Builds the site with that business's data, then reports PASS or a list of specific issues.

## What it doesn't check yet

Actual visual rendering (does it *look* right on mobile), load speed, and accessibility beyond alt text all need a real browser to test properly. This version checks the underlying HTML output, which catches real bugs, but isn't a substitute for looking at the site yourself before it goes out.
