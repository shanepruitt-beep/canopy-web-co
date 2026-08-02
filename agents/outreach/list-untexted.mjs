import 'dotenv/config';
import { getPipeline } from '../crm/crm.mjs';

const leads = getPipeline().filter((l) => l.status === 'prospected' && l.phone);

if (leads.length === 0) {
  console.log('No prospected leads with a phone number waiting on the opener text.');
  process.exit(0);
}

console.log(`${leads.length} prospected lead(s) with a phone number, ready for the opener text:\n`);
for (const lead of leads) {
  console.log(`${lead.slug} | ${lead.business_name} | ${lead.phone} | ${lead.city}, ${lead.state}`);
}
