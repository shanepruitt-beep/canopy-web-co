import 'dotenv/config';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { draftOutreach } from './draft-outreach.mjs';
import { recordEvent, getLead } from '../crm/crm.mjs';

const slug = process.argv[2];
const senderName = process.argv[3] || 'Shane';
if (!slug) {
  console.error('Usage: node agents/outreach/generate-outreach.mjs <slug> [sender name]');
  console.error('The slug matches the filename in data/generated/, e.g. "hardin-brothers-tree-storm"');
  console.error('Sender name defaults to "Shane" if not given.');
  process.exit(1);
}

const businessPath = `data/generated/${slug}.json`;
const researchPath = `data/research/${slug}.txt`;

if (!existsSync(businessPath)) {
  console.error(`No business data found at ${businessPath}. Run the Website Generation or Research Agent first.`);
  process.exit(1);
}

const lead = getLead(slug);
if (!lead?.live_url) {
  console.error(`No live preview URL found for "${slug}" in the CRM. Run agents/onboarding/deploy-preview.mjs ${slug} first, outreach needs a real link to send.`);
  process.exit(1);
}

const business = JSON.parse(readFileSync(businessPath, 'utf-8'));
const researchNotes = existsSync(researchPath) ? readFileSync(researchPath, 'utf-8') : null;

console.log(`Drafting outreach for ${business.business_name}, from ${senderName}...`);
const draft = await draftOutreach(business, researchNotes, senderName, lead.live_url);

mkdirSync('data/outreach', { recursive: true });
const output = `Subject: ${draft.subject_line}\n\n${draft.email_body}\n`;
writeFileSync(`data/outreach/${slug}.txt`, output);

recordEvent(slug, 'outreach_drafted', {
  business_name: business.business_name,
  phone: business.phone,
  city: business.address.city,
  state: business.address.state,
});

console.log(`\nDraft saved to data/outreach/${slug}.txt`);
if (!process.env.QUIET) {
  console.log('\n--- DRAFT (review before sending, nothing is sent automatically) ---\n');
  console.log(output);
}
