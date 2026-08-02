import { getPipeline, priorityScore } from './crm.mjs';

const leads = getPipeline();

if (leads.length === 0) {
  console.log('No leads tracked yet. Run the Research or Website Generation agent on a business first.');
  process.exit(0);
}

const STATUS_LABELS = {
  prospected: 'Prospected',
  texted: 'Opener texted, awaiting reply',
  emailed: 'Opener emailed, awaiting reply',
  'confirmed-in-business': 'Confirmed in business, asked about their website',
  'awaiting-link': 'Has an existing site, asked them to send it',
  interested: 'Interested, awaiting final answer',
  declined: 'Declined',
  researched: 'Researched',
  site_generated: 'Site built',
  proofread_passed: 'Proofread: passed',
  proofread_failed: 'Proofread: FAILED',
  previewed: 'Live preview deployed',
  outreach_drafted: 'Outreach drafted',
  onboarded: 'Onboarded, live',
};

console.log(`\n${leads.length} lead(s) in the pipeline, most recently active first:\n`);

for (const lead of leads) {
  const label = STATUS_LABELS[lead.status] || lead.status;
  const latest = lead.history[lead.history.length - 1]?.at || 'unknown';
  const score = priorityScore(lead);
  console.log(`[${score}] ${lead.business_name || lead.slug}`);
  console.log(`    Status: ${label}`);
  console.log(`    Last activity: ${latest}`);
  if (lead.city && lead.state) console.log(`    Location: ${lead.city}, ${lead.state}`);
  console.log('');
}
