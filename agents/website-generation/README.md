# Website Generation Agent

Takes raw research notes about a real business and produces a finished website: a structured `business.json` (validated against a schema, honesty-checked, never fabricates missing facts) plus the built site itself.

## Files

- `schema.mjs` — the exact data shape the output is constrained to.
- `generate.mjs` — the actual agent. Calls Claude (Sonnet 5) with the copywriting rules and the data honesty rules, returns validated JSON.
- `generate-site.mjs` — the command you run: research notes in, live site data out.
- `test-batch.mjs` — runs several example businesses through the agent at once and checks the output automatically (no fabrication, no missing fields), instead of testing one at a time.

## Usage

```
node agents/website-generation/generate-site.mjs path/to/research-notes.txt
```

Writes `src/data/business.json` (what the live site reads from) and archives a copy under `data/generated/`.

```
node agents/website-generation/test-batch.mjs
```

Runs the built-in test cases and prints pass/fail for each.
