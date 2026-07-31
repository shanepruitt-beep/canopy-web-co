import 'dotenv/config';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { generateBusinessJson } from './generate.mjs';
import { recordEvent } from '../crm/crm.mjs';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: node agents/website-generation/generate-site.mjs <path-to-research-notes.txt>');
  process.exit(1);
}

const researchText = readFileSync(inputPath, 'utf-8');
console.log('Generating business.json from research...');

const business = await generateBusinessJson(researchText);

writeFileSync('src/data/business.json', JSON.stringify(business, null, 2) + '\n');

mkdirSync('data/generated', { recursive: true });
const slug = business.business_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
writeFileSync(`data/generated/${slug}.json`, JSON.stringify(business, null, 2) + '\n');

recordEvent(slug, 'site_generated', {
  business_name: business.business_name,
  phone: business.phone,
  city: business.address.city,
  state: business.address.state,
});

console.log(`Done. Wrote src/data/business.json and data/generated/${slug}.json`);
console.log(`Business: ${business.business_name} (${business.address.city}, ${business.address.state})`);
console.log(`Services: ${business.services_offered.length}, Reviews: ${business.reviews.length}`);
