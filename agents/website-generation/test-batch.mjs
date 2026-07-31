import 'dotenv/config';
import { writeFileSync, mkdirSync } from 'fs';
import { generateBusinessJson } from './generate.mjs';

const cases = [
  {
    label: 'full-detail',
    expectReviews: 2,
    research: `
Business name: Buckeye Storm & Tree LLC
Phone: 614-555-0199
Email: office@buckeyestormtree.example
Location: Columbus, OH. Also serve Westerville, Dublin, Grove City.
In business since 2009 (16 years).
Ohio tree service license #OH-TS-11207. Fully licensed, bonded, insured up to $2M.
ISA Certified Arborist on staff, also TCIA member.
Services: emergency storm cleanup (we run a 24/7 crew during storm season), full tree removal, stump grinding, and crane-assisted removal for large trees near houses.
Reviews from Google:
- Denise K, 5 stars: "A huge oak split during a windstorm and landed across our driveway. They had a crew out in under 2 hours and had it fully cleared by evening. Fair price too."
- Marcus T, 5 stars: "Removed 4 diseased ash trees from our property line. Cleaned up every bit of debris, you'd never know they were there."
Owner started the company after working storm cleanup crews for a national company and wanted to do it locally and honestly.
`,
  },
  {
    label: 'sparse-info',
    expectReviews: 0,
    research: `
Twin Oaks Tree Care. Phone is 417-555-0142. Based out of Nixa MO. Does tree removal and trimming. That's about all I know, found them on Google Maps with a 4.6 rating but no info on how long they've been around.
`,
  },
  {
    label: 'narrow-services',
    expectReviews: 1,
    research: `
Company: Ridgeline Stump & Storm
Serves the Rogersville and Ozark MO area. Phone (417) 555-0177.
They specifically only do two things: stump grinding/removal, and storm damage tree removal (they do NOT do routine trimming or land clearing, they turn that work away).
Licensed and insured, no specific numbers given.
One review found on Facebook: "Sarah P, 5 stars: Had 3 stumps left from a job another company wouldn't finish. These guys ground them all in one afternoon, way below what I expected to pay."
Been doing this about 6 years per their Facebook About page.
`,
  },
];

mkdirSync('data/generated', { recursive: true });

let allPassed = true;

for (const testCase of cases) {
  console.log(`\n--- ${testCase.label} ---`);
  const business = await generateBusinessJson(testCase.research);
  writeFileSync(`data/generated/${testCase.label}.json`, JSON.stringify(business, null, 2) + '\n');

  const allText = JSON.stringify(business);
  const hasEmDash = allText.includes('—');
  const reviewCountOk = business.reviews.length === testCase.expectReviews;
  const hasRequiredFields = business.business_name && business.services_offered.length > 0;

  console.log(`  business_name: ${business.business_name}`);
  console.log(`  services: ${business.services_offered.map((s) => s.name).join(', ')}`);
  console.log(`  reviews: ${business.reviews.length} (expected ${testCase.expectReviews})`);
  console.log(`  em dash check: ${hasEmDash ? 'FAIL (found em dash)' : 'pass'}`);
  console.log(`  review count check: ${reviewCountOk ? 'pass' : 'FAIL'}`);
  console.log(`  required fields check: ${hasRequiredFields ? 'pass' : 'FAIL'}`);

  if (hasEmDash || !reviewCountOk || !hasRequiredFields) allPassed = false;
}

console.log(`\n${allPassed ? 'All checks passed.' : 'Some checks FAILED, see above.'}`);
console.log('Full output for each case written to data/generated/<label>.json for manual review.');
