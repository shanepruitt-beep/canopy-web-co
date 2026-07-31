# CRM & Lead Scoring

The shared tracking layer every other agent reads from and writes to, per the architecture in [[AI Website Agency Workflow]]. Not a pipeline step you run on its own, it's what the other 4 agents already log into automatically as they run.

## Files

- `crm.mjs` — `recordEvent(slug, stage, meta)` logs a pipeline event, and `getPipeline()` / `priorityScore()` read it back. Storage is a single JSON file, `data/crm/leads.json`.
- `pipeline.mjs` — the command you run to see where every lead actually stands.

## Usage

```
node agents/crm/pipeline.mjs
```

Lists every business that's entered the pipeline (via Research, Website Generation, Proofread, or Outreach), its current stage, and when it last moved.

## Honest scope

The "scoring" right now is just pipeline stage, researched, site built, proofread passed or failed, outreach drafted. That is **not** the real engagement scoring described in the original architecture (email opens, clicks, replies, repeat site visits). This project doesn't have live sent emails or a hosted site with analytics yet, there's nothing to score engagement against. Once Outreach actually sends and Client Onboarding deploys sites with tracking, replace `priorityScore` in `crm.mjs` with real engagement-based scoring, this version is a placeholder that's honest about being one.
