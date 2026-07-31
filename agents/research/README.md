# Research Agent

Takes just a business name and location, searches the web for what it can find, and hands the result straight to the Website Generation Agent. One command, real business name in, real site out.

## Files

- `research.mjs` — calls Claude with the web search tool, compiles findings into plain text research notes. Only includes what it actually finds, never fills in a guess.
- `build-site.mjs` — the command you run: name + location in, research notes saved, site generated, in one pass.

## Usage

```
node agents/research/build-site.mjs "Business Name" "City, ST"
```

Saves research notes to `data/research/<slug>.txt`, then runs them through the Website Generation Agent exactly like `agents/website-generation/generate-site.mjs` does. Writes `src/data/business.json` and archives a copy under `data/generated/`.

## Known limitation

If the search runs long (more than ~10 rounds of searching), the underlying API call pauses and this script currently just errors out rather than resuming it. Hasn't come up in testing on a normal small business, but a real edge case to fix if it does.
