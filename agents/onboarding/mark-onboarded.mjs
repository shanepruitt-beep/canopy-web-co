import 'dotenv/config';
import { writeFileSync, mkdirSync } from 'fs';
import { recordEvent, getLead } from '../crm/crm.mjs';

const slug = process.argv[2];
const customDomain = process.argv[3] || null;
if (!slug) {
  console.error('Usage: node agents/onboarding/mark-onboarded.mjs <slug> [custom domain]');
  console.error('Run this once a business has actually paid and real onboarding is done by hand:');
  console.error('  - Real domain connected (Cloudflare Pages > project > Custom domains), if they have one.');
  console.error('  - Real facts/photos verified with the owner, replacing any honest placeholders.');
  console.error('  - Google Business Profile linked.');
  console.error('  - Cloudflare Web Analytics enabled.');
  process.exit(1);
}

const lead = getLead(slug);
if (!lead) {
  console.error(`No CRM record found for "${slug}". Has this business gone through the pipeline yet?`);
  process.exit(1);
}

const liveUrl = customDomain ? `https://${customDomain}` : lead.live_url;

const updated = recordEvent(slug, 'onboarded', {
  business_name: lead.business_name,
  phone: lead.phone,
  city: lead.city,
  state: lead.state,
  live_url: liveUrl,
  preview_url: lead.live_url,
});

mkdirSync('data/onboarding', { recursive: true });
writeFileSync(
  `data/onboarding/${slug}.txt`,
  `${lead.business_name} is officially onboarded as a paying client.

Live URL: ${updated.live_url}
${customDomain ? `Preview URL (still works, now redundant): ${lead.live_url}\n` : ''}Phone: ${lead.phone}
Service area: ${lead.city}, ${lead.state}

Collect the setup fee and first month's retainer around this point, per the pricing model.
Content/design changes going forward go through the Maintenance & Growth process, not a client login.
`,
);

console.log(`${lead.business_name} marked onboarded.`);
console.log(`Live URL: ${updated.live_url}`);
console.log(`Onboarding notes saved to data/onboarding/${slug}.txt`);
