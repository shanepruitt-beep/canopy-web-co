import 'dotenv/config';
import { getPipeline } from '../crm/crm.mjs';

const leads = getPipeline().filter((l) => l.status === 'prospected' && l.email && !l.phone);

if (leads.length === 0) {
  console.log('No prospected leads with an email (and no phone) waiting on the opener email.');
  process.exit(0);
}

console.log(`${leads.length} prospected lead(s) with only an email, ready for the opener email:\n`);
for (const lead of leads) {
  console.log(`${lead.slug} | ${lead.business_name} | ${lead.email} | ${lead.city}, ${lead.state}`);
}
