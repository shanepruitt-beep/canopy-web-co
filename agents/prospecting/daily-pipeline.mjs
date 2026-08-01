import 'dotenv/config';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { execSync } from 'child_process';
import { findProspects } from './prospect.mjs';
import { recordEvent, getLead, getPipeline } from '../crm/crm.mjs';

const QUEUE_PATH = 'data/prospecting/city-queue.json';
const STATE_PATH = 'data/prospecting/queue-state.json';
const CITIES_PER_RUN = 1;
const MAX_NEW_BUSINESSES_PER_RUN = 3; // lower per-run cap keeps the cloud agent's own orchestration cost down, not just API spend

function loadState() {
  if (!existsSync(STATE_PATH)) return { nextIndex: 0 };
  return JSON.parse(readFileSync(STATE_PATH, 'utf-8'));
}

function saveState(state) {
  mkdirSync('data/prospecting', { recursive: true });
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const queue = JSON.parse(readFileSync(QUEUE_PATH, 'utf-8'));
const state = loadState();

const citiesThisRun = [];
for (let i = 0; i < CITIES_PER_RUN; i++) {
  citiesThisRun.push(queue[(state.nextIndex + i) % queue.length]);
}

console.log(`Cities this run: ${citiesThisRun.map((c) => `${c.city}, ${c.state}`).join(' | ')}`);

const newGoodProspects = [];

for (const { city, state: st } of citiesThisRun) {
  console.log(`\n### Prospecting ${city}, ${st} ###`);
  let candidates;
  try {
    candidates = await findProspects(city, st);
  } catch (err) {
    console.log(`PROSPECTING FAILED for ${city}, ${st}: ${err.message}`);
    continue;
  }

  for (const candidate of candidates) {
    if (!candidate.is_good_prospect) continue;
    const slug = slugify(candidate.business_name);
    const existing = getLead(slug);
    if (existing) {
      console.log(`Skipping ${candidate.business_name}, already in CRM at stage "${existing.status}".`);
      continue;
    }
    recordEvent(slug, 'prospected', { business_name: candidate.business_name, city, state: st });
    newGoodProspects.push({ name: candidate.business_name, city, state: st, slug });
  }
}

console.log(`\n${newGoodProspects.length} new good prospect(s) found this run.`);

const toProcess = newGoodProspects.slice(0, MAX_NEW_BUSINESSES_PER_RUN);
if (newGoodProspects.length > toProcess.length) {
  console.log(`Only running the pipeline on the first ${toProcess.length} today, the rest stay at "prospected" for tomorrow's run.`);
}

let drafted = 0;
for (const { name, city, state: st, slug } of toProcess) {
  console.log(`\n############################################`);
  console.log(`### ${name} (${city}, ${st}) ###`);
  console.log(`############################################`);
  try {
    execSync(`node agents/research/build-site.mjs "${name}" "${city}, ${st}"`, { stdio: 'inherit' });
    execSync(`node agents/proofread/run-proofread.mjs "${slug}"`, { stdio: 'inherit' });
    execSync(`node agents/onboarding/deploy-preview.mjs "${slug}"`, { stdio: 'inherit' });
    execSync(`node agents/outreach/generate-outreach.mjs "${slug}" Shane`, { stdio: 'inherit', env: { ...process.env, QUIET: '1' } });
    execSync(`node agents/outreach/create-gmail-draft.mjs "${slug}"`, { stdio: 'inherit' });
    drafted++;
  } catch (err) {
    console.log(`PIPELINE FAILED for ${name}: ${err.message}`);
  }
}

state.nextIndex = (state.nextIndex + CITIES_PER_RUN) % queue.length;
saveState(state);

const pipeline = getPipeline();
const readyToSend = pipeline.filter((l) => l.status === 'outreach_drafted').length;

console.log(`\n### RUN SUMMARY ###`);
console.log(`Cities scanned: ${citiesThisRun.map((c) => `${c.city}, ${c.state}`).join(', ')}`);
console.log(`New prospects found: ${newGoodProspects.length}`);
console.log(`New drafts completed today: ${drafted}`);
console.log(`Total ready to review and send right now: ${readyToSend}`);
