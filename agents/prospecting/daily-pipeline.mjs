import 'dotenv/config';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { findProspects } from './prospect.mjs';
import { findContact } from './find-contact.mjs';
import { recordEvent, getLead, getPipeline } from '../crm/crm.mjs';

const QUEUE_PATH = 'data/prospecting/city-queue.json';
const STATE_PATH = 'data/prospecting/queue-state.json';
const CITIES_PER_RUN = 1;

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
    let phone = candidate.phone || null;
    let email = candidate.email || null;

    // Opportunistic capture during prospecting misses most contact info. A single
    // targeted lookup (~$0.03, mostly the 2 web searches) roughly doubles the phone
    // hit rate, confirmed 2026-08-01 (7 of 12 recovered vs 3 of 13 opportunistic).
    // Asks for phone AND email in the same call, not just phone, some numbers turn
    // out to be landlines that can't be texted at all, email is the fallback for those.
    // Only worth running when nothing was already found for free.
    if (!phone && !email) {
      try {
        const found = await findContact(candidate.business_name, city, st);
        phone = found.phone;
        email = found.email;
      } catch (err) {
        console.log(`Contact lookup failed for ${candidate.business_name}: ${err.message}`);
      }
    }

    recordEvent(slug, 'prospected', {
      business_name: candidate.business_name,
      city,
      state: st,
      phone,
      email,
    });
    // Logged immediately, one line per candidate, so if this process gets killed
    // mid-run (the hard 600s timeout in run-prospecting-loop.sh, or anything else),
    // the log itself shows exactly what got saved before the cutoff, no guessing.
    console.log(`Logged: ${candidate.business_name} | ${phone || email || 'no contact info'}`);
    newGoodProspects.push({ name: candidate.business_name, city, state: st, slug, phone, email });
  }
}

console.log(`\n${newGoodProspects.length} new good prospect(s) found this run, logged to the CRM.`);
console.log(`With a phone number: ${newGoodProspects.filter((p) => p.phone).length}`);
console.log(`With an email (no phone): ${newGoodProspects.filter((p) => p.email && !p.phone).length}`);

// Research/Generate/Proofread/Deploy/Outreach no longer run automatically here.
// Those are real cost (web search + LLM calls) and shouldn't be spent on a prospect
// until they've actually shown interest. Run agents/outreach/list-untexted.mjs and
// list-unemailed.mjs next to see who's ready for the opener, phone gets a text,
// email gets the same casual opener as a Gmail draft. Only build a real site for
// whoever actually replies interested.

state.nextIndex = (state.nextIndex + CITIES_PER_RUN) % queue.length;
saveState(state);

const pipeline = getPipeline();
const readyToText = pipeline.filter((l) => l.status === 'prospected' && l.phone).length;
const readyToEmail = pipeline.filter((l) => l.status === 'prospected' && l.email && !l.phone).length;

console.log(`\n### RUN SUMMARY ###`);
console.log(`Cities scanned: ${citiesThisRun.map((c) => `${c.city}, ${c.state}`).join(', ')}`);
console.log(`New prospects found: ${newGoodProspects.length}`);
console.log(`Total prospected with a phone, not yet texted: ${readyToText}`);
console.log(`Total prospected with only an email, not yet emailed: ${readyToEmail}`);
