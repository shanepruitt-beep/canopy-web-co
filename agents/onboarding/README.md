# Onboarding

Two separate scripts now, because "the site goes live" and "the client is actually onboarded" are two different moments, not one.

## Files

- `deploy-preview.mjs` — runs right after Proofread passes, before Outreach. Builds the site for a business and deploys it to Cloudflare Pages via Wrangler, captures the live URL, writes a preview note, and logs `previewed` in the CRM. This is what Outreach links to in the cold email.
- `mark-onboarded.mjs` — run by hand once a business has actually said yes and paid. Doesn't deploy anything itself, just logs the final `onboarded` CRM stage, optionally with their real custom domain if one was connected.

## Usage

Deploy the free preview (before outreach):
```
node agents/onboarding/deploy-preview.mjs <slug>
```
Deploys to a `<slug>.pages.dev` URL (Cloudflare's free subdomain), no domain purchase required. Unlisted, not linked anywhere public, but technically reachable by anyone with the link, that's expected, it's meant to go straight into the Outreach email. Preview notes land in `data/previews/<slug>.txt`.

Mark a business onboarded (after they pay):
```
node agents/onboarding/mark-onboarded.mjs <slug> [their custom domain]
```
Onboarding notes land in `data/onboarding/<slug>.txt`.

## What's manual still

- **Custom domain connection.** If the business has their own domain, connecting it is a couple clicks in the Cloudflare dashboard (Pages project → Custom domains), not yet automated here.
- **Domain registration**, if they need a new one bought. Real cost (~$10-15/year), bundled into the $149/month retainer per the pricing decision.
- **Verifying real facts and photos with the owner**, replacing the honest placeholders the preview shipped with.
- **Google Business Profile linking.**
- **Web Analytics enablement** is a toggle in the Cloudflare dashboard per project, not yet automated.
- **Actually closing the deal** is still Shane, `mark-onboarded.mjs` is just the CRM bookkeeping for after that happens.

## A note on what "publish" means here

`deploy-preview.mjs` deploys a real, publicly reachable website, even for a test/fictional business. Treat it like any other publish action, worth being deliberate about what you deploy and when, not just running it on every test case out of habit.
