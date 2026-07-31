import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { proofreadSite } from './proofread.mjs';
import { recordEvent } from '../crm/crm.mjs';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node agents/proofread/run-proofread.mjs <slug>');
  process.exit(1);
}

const businessPath = `data/generated/${slug}.json`;
const business = JSON.parse(readFileSync(businessPath, 'utf-8'));

console.log(`Building ${business.business_name} for proofreading...`);
writeFileSync('src/data/business.json', JSON.stringify(business, null, 2) + '\n');

try {
  execSync('npm run build', { stdio: 'pipe' });
} catch (err) {
  console.log('FAILED: the site did not build.');
  console.log((err.stdout || '').toString());
  console.log((err.stderr || '').toString());
  recordEvent(slug, 'proofread_failed', { business_name: business.business_name });
  process.exit(1);
}

const result = proofreadSite(business);

if (result.passed) {
  console.log(`PASSED: ${business.business_name} has no issues.`);
  recordEvent(slug, 'proofread_passed', { business_name: business.business_name });
} else {
  console.log(`FAILED: ${result.issues.length} issue(s) found for ${business.business_name}:`);
  for (const issue of result.issues) {
    console.log(`  - ${issue}`);
  }
  recordEvent(slug, 'proofread_failed', { business_name: business.business_name });
  process.exit(1);
}
