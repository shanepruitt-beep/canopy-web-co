import 'dotenv/config';
import { recordEvent, getLead } from '../crm/crm.mjs';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node agents/outreach/mark-texted.mjs <slug>');
  process.exit(1);
}

const lead = getLead(slug);
if (!lead) {
  console.error(`No CRM record found for "${slug}".`);
  process.exit(1);
}

recordEvent(slug, 'texted', {});
console.log(`Marked ${lead.business_name || slug} as texted.`);
