# Prospecting Agent

Finds candidate businesses instead of you having to think of a name yourself. Searches for tree service companies in a given city, flags which ones look like real prospects (no website, or a weak one) versus ones to skip (already have a solid site), and tries to find a phone number and/or email for each good prospect.

Deliberately stops there. Full research, site generation, and deploy only happen once a lead actually responds and shows interest, not for every prospect found. This keeps the recurring/automated version cheap.

## Files

- `prospect.mjs` — searches with Claude's web search tool, compiles the findings into a structured list. Only includes businesses actually found, never invents one, says so honestly when it can't tell a business's website status either way. Also captures phone/email opportunistically if either shows up in the same search, no extra cost.
- `find-contact.mjs` — targeted per-business lookup (phone AND email in one call), only runs when a good prospect came back with neither for free. ~$0.03/business.
- `daily-pipeline.mjs` — the recurring runner: pulls the next city from `data/prospecting/city-queue.json`, prospects it, runs the contact fallback on anyone who needs it, logs everything to the CRM (`prospected` stage). This is what actually runs, on a loop or on a schedule, not `find-prospects.mjs` below.
- `find-prospects.mjs` — manual, one-off version for a single city, prints results and saves to `data/prospects/<city-slug>.json` instead of just logging quietly. Useful for a quick ad hoc check, not the main path.

## Usage

Recurring (the normal way to run this):
```
node agents/prospecting/daily-pipeline.mjs
```
Advances the city queue by one each time. `scripts/run-prospecting-loop.sh` wraps this in a loop with a hard 10-minute-per-city kill switch, since individual search calls can occasionally hang (see Reliability below).

Manual, single city:
```
node agents/prospecting/find-prospects.mjs "<city>" "<state>"
```

Once prospects are logged with a phone or email, see `agents/outreach/list-untexted.mjs` and `list-unemailed.mjs` to see who's ready for the opener message.

## Reliability

Individual search calls can occasionally hang for a long time rather than failing cleanly, most likely intermittent web-search rate limiting or network flakiness, not a deterministic bug. `prospect.mjs`'s Anthropic client is tuned for this (`timeout: 8min`, `maxRetries: 1`, `max_uses: 5` searches), and `run-prospecting-loop.sh` adds a hard 600-second kill switch per city on top of that as a last resort, so one bad city can't ever stall the whole loop again the way it did overnight 2026-08-01→02 (one city hung 88 minutes before being caught).

## Honest limitation

This uses the same web search tool as the Research Agent, not a dedicated business directory API (like Google Places, which can filter directly on "has no website" as real data, and shows phone/website more reliably). That would find candidates more precisely and more reliably. Worth building once the Google Cloud setup is done (planned, not started yet).
