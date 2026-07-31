import 'dotenv/config';
import { writeFileSync, mkdirSync } from 'fs';
import { researchBusiness } from './research.mjs';
import { generateBusinessJson } from '../website-generation/generate.mjs';
import { recordEvent } from '../crm/crm.mjs';

const businessName = process.argv[2];
const location = process.argv[3];

if (!businessName || !location) {
  console.error('Usage: node agents/research/build-site.mjs "<business name>" "<city, state>"');
  process.exit(1);
}

const slug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

console.log(`Researching ${businessName} (${location})...`);
const researchNotes = await researchBusiness(businessName, location);

mkdirSync('data/research', { recursive: true });
writeFileSync(`data/research/${slug}.txt`, researchNotes);
console.log(`Research notes saved to data/research/${slug}.txt`);
recordEvent(slug, 'researched', { business_name: businessName });

console.log('Generating business.json from research...');
const business = await generateBusinessJson(researchNotes);

writeFileSync('src/data/business.json', JSON.stringify(business, null, 2) + '\n');
mkdirSync('data/generated', { recursive: true });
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
