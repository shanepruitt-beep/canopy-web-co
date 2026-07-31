# Prospecting Agent

Finds candidate businesses instead of you having to think of a name yourself. Searches for tree service companies in a given city, and flags which ones look like real prospects (no website, or a weak one) versus ones to skip (already have a solid site).

## Files

- `prospect.mjs` — searches with Claude's web search tool, then compiles the findings into a structured list. Only includes businesses actually found, never invents one, and says so honestly when it can't tell a business's website status either way.
- `find-prospects.mjs` — the command you run: city + state in, a list of candidates out, good prospects logged straight into the CRM.

## Usage

```
node agents/prospecting/find-prospects.mjs "<city>" "<state>"
```

Saves the full list to `data/prospects/<city-slug>.json` and prints each candidate with a GOOD PROSPECT or skip flag and why. Good prospects are automatically logged into the CRM (`prospected` stage) so they show up in `node agents/crm/pipeline.mjs`, ready for the Research Agent next.

## Honest limitation

This uses the same web search tool as the Research Agent, not a dedicated business directory API (like Google Places, which can filter directly on "has no website" as real data). That would find candidates more precisely, but it needs its own separate paid account. This version works with what's already set up, and is good enough to find real candidates, it's just a weaker signal than a purpose built directory would give. Worth upgrading if volume ever makes the accuracy gap matter.
