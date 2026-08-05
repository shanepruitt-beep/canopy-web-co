import 'dotenv/config';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { outscraperSearch } from './outscraper-search.mjs';
import { recordEvent, getLead, getPipeline } from '../crm/crm.mjs';
import { exportDataset } from '../outreach/export-dataset.mjs';

const QUEUE_PATH = 'data/prospecting/city-queue.json';
const CATEGORY_QUEUE_PATH = 'data/prospecting/category-queue.json';
const STATE_PATH = 'data/prospecting/queue-state.json';

function loadState() {
  if (!existsSync(STATE_PATH)) return { pairIndex: 0 };
  const state = JSON.parse(readFileSync(STATE_PATH, 'utf-8'));
  // Old state format (independent city/category cycling) doesn't map cleanly
  // onto the new structured city x category grid, start the grid fresh
  // (2026-08-04, Shane's request for a deterministic, non-overlapping order).
  // Already-found leads are protected either way by the getLead() dedup check
  // below, so re-covering early ground just costs a few skipped lookups.
  if (typeof state.pairIndex !== 'number') return { pairIndex: 0 };
  return state;
}

function saveState(state) {
  mkdirSync('data/prospecting', { recursive: true });
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const cityQueue = JSON.parse(readFileSync(QUEUE_PATH, 'utf-8'));
const categoryQueue = JSON.parse(readFileSync(CATEGORY_QUEUE_PATH, 'utf-8'));
const state = loadState();

// Single flat index over the full city x category grid, category-major order:
// every city runs for category 0 first, then every city for category 1, etc.
// Guarantees no combination repeats until all (134 cities x 19 categories =
// 2,546) pairs are exhausted, deterministic, not randomized, per Shane's
// request 2026-08-04.
const totalPairs = cityQueue.length * categoryQueue.length;
const pairIndex = state.pairIndex % totalPairs;
const categoryIdx = Math.floor(pairIndex / cityQueue.length);
const cityIdx = pairIndex % cityQueue.length;

const { city, state: st } = cityQueue[cityIdx];
const category = categoryQueue[categoryIdx];

console.log(`This run (pair ${pairIndex + 1} of ${totalPairs}): ${category} businesses in ${city}, ${st} (via Outscraper)`);

const newGoodProspects = [];

let candidates;
try {
  candidates = await outscraperSearch(city, st, category);
} catch (err) {
  console.log(`SEARCH FAILED for ${category} in ${city}, ${st}: ${err.message}`);
  candidates = [];
}

console.log(`${candidates.length} total businesses found, checking for good prospects...`);

// Best prospects first: real proven demand (more reviews) but no website,
// confirmed 2026-08-02 research finding, businesses with 20+ reviews convert
// roughly 3x better than a generic no-website target.
const goodProspects = candidates.filter((c) => c.is_good_prospect).sort((a, b) => (b.reviews ?? 0) - (a.reviews ?? 0));

for (const candidate of goodProspects) {
  const slug = slugify(candidate.business_name);
  const existing = getLead(slug);
  if (existing) {
    console.log(`Skipping ${candidate.business_name}, already in CRM at stage "${existing.status}".`);
    continue;
  }
  if (!candidate.phone) {
    console.log(`Skipping ${candidate.business_name}, no phone number in the listing.`);
    continue;
  }

  recordEvent(slug, 'prospected', {
    business_name: candidate.business_name,
    category,
    city,
    state: st,
    phone: candidate.phone,
    email: candidate.email || null,
    reviews: candidate.reviews,
  });
  console.log(`Logged: ${candidate.business_name} | ${candidate.phone} | ${candidate.reviews} reviews`);
  newGoodProspects.push(candidate);
}

console.log(`\n${newGoodProspects.length} new good prospect(s) logged to the CRM.`);

// Keeps the sellable dataset CSV in sync with the CRM automatically, every run,
// per Shane's direction 2026-08-04, rather than needing a manual regeneration.
const datasetRows = exportDataset();
console.log(`Dataset CSV updated: ${datasetRows} total rows.`);

// Research/Generate/Proofread/Deploy/Outreach stay deferred, only run once a
// lead actually shows interest, per Shane's direction, unchanged tonight.

state.pairIndex = (pairIndex + 1) % totalPairs;
saveState(state);

const pipeline = getPipeline();
const readyToText = pipeline.filter((l) => l.status === 'prospected' && l.phone).length;

console.log(`\n### RUN SUMMARY ###`);
console.log(`Category: ${category}, City: ${city}, ${st}`);
console.log(`New prospects found: ${newGoodProspects.length}`);
console.log(`Total prospected with a phone, not yet texted: ${readyToText}`);
