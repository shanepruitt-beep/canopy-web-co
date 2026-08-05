# Prospecting Agent

Finds candidate businesses instead of you having to think of a name yourself. Pulls real Google Maps business listings via Outscraper for a given city and category, filters for ones with no website listed, and logs them straight to the CRM with a real phone number.

Deliberately stops there. Full research, site generation, and deploy only happen once a lead actually responds and shows interest, not for every prospect found. This keeps the recurring/automated version cheap.

## Files

- `outscraper-search.mjs` — the actual search, calls Outscraper's Google Maps API for a city + category. No AI reasoning involved, Google's own listing data already says whether a business has a website or not, this just reads that field directly. Fast (~10 seconds for 50-100 businesses) and effectively free at this project's volume (every test so far has billed $0.00 against the account's balance).
- `daily-pipeline.mjs` — the recurring runner: pulls the next city and category from the two queue files, searches, filters for no-website + has a phone, sorts by review count (more reviews = more proven demand, converts better per 2026-08-02 research), logs everything to the CRM (`prospected` stage), then regenerates the sellable dataset CSV automatically. This is what actually runs, on a loop or a schedule.
- `prospect.mjs` / `find-contact.mjs` — the old AI-search-based approach, kept as a fallback, not called by `daily-pipeline.mjs` anymore as of 2026-08-04. Much slower and needs real reasoning per business; Outscraper replaced it because it's faster, cheaper, and more reliable (see below).
- `find-prospects.mjs` — old manual single-city AI-search tool, same caveat, not the current main path.

## Usage

Recurring (the normal way to run this):
```
node agents/prospecting/daily-pipeline.mjs
```
Advances both the city queue and the category queue by one each run, independently, so every combination gets covered over time. `scripts/run-prospecting-loop.sh` wraps this in a continuous loop with a hard kill switch per run as a safety net.

Once prospects are logged with a phone number, see `agents/outreach/list-untexted.mjs` to see who's ready for the opener message.

## Categories

`data/prospecting/category-queue.json` holds the rotation, 19 categories chosen from real research on high-LTV/low-churn niches (tree service, landscaping, plumbing, electrical, HVAC, roofing, contracting, auto repair, dentistry, chiropractic, veterinary, real estate, church, cleaning services, salons, pest control, moving, pressure washing, handyman). Restaurants/cafes deliberately excluded, flagged as low LTV and high churn in the research. Real hit rates vary a lot by category even in the same city, confirmed 2026-08-04: landscaping in Fayetteville, AR ran about 5% no-website, plumbing in the same city ran closer to 15%.

## Why Outscraper, not AI search

Switched 2026-08-04. The AI-search approach (`prospect.mjs`) needed real web search + reasoning per city, roughly 5 minutes for a handful of results, and was prone to occasional hangs (one city hung 88 minutes overnight before a hard kill-switch was added). Outscraper pulls the same underlying Google Maps data directly, a single request returns up to 100 real businesses with name/phone/website/review-count in about 10 seconds, no AI reasoning needed since the data already answers "does this business have a website." Confirmed side by side: 19-30 real prospects logged per run versus 1-10 with the old approach, in a fraction of the time, at $0.00 real cost so far.

## Sellable dataset

`agents/outreach/export-dataset.mjs` regenerates `data/outreach/no-website-dataset.csv` from the current CRM automatically at the end of every `daily-pipeline.mjs` run, every no-website lead found across every category, filtered to exclude known-fake data (the reserved `555` test number, "available upon request" placeholders) and anything later found to actually have a real site. Built for listing on Outscraper's own Dataset Marketplace.
