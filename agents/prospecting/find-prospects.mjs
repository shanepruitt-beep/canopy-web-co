import 'dotenv/config';
import { writeFileSync, mkdirSync } from 'fs';
import { findProspects } from './prospect.mjs';
import { recordEvent } from '../crm/crm.mjs';

const city = process.argv[2];
const state = process.argv[3];

if (!city || !state) {
  console.error('Usage: node agents/prospecting/find-prospects.mjs "<city>" "<state>"');
  process.exit(1);
}

console.log(`Searching for tree service companies in ${city}, ${state}...`);
const candidates = await findProspects(city, state);

mkdirSync('data/prospects', { recursive: true });
const citySlug = `${city}-${state}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
writeFileSync(`data/prospects/${citySlug}.json`, JSON.stringify(candidates, null, 2) + '\n');

console.log(`\nFound ${candidates.length} businesses, saved to data/prospects/${citySlug}.json\n`);

const goodProspects = candidates.filter((c) => c.is_good_prospect);
console.log(`${goodProspects.length} look like real prospects (no website or a weak one):\n`);

for (const candidate of candidates) {
  const flag = candidate.is_good_prospect ? 'GOOD PROSPECT' : 'skip';
  console.log(`[${flag}] ${candidate.business_name}`);
  console.log(`    ${candidate.website_notes}`);
  console.log(`    ${candidate.reason}`);
  console.log('');

  if (candidate.is_good_prospect) {
    const slug = candidate.business_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    recordEvent(slug, 'prospected', {
      business_name: candidate.business_name,
      city,
      state,
    });
  }
}

console.log('Good prospects logged to the CRM. Run the Research Agent on any of them next.');
