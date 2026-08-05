// Regenerates the sellable no-website leads dataset (data/outreach/no-website-dataset.csv)
// from the current CRM state. Called automatically at the end of every
// daily-pipeline.mjs run (2026-08-04) so it never goes stale, and can also be
// run standalone: node agents/outreach/export-dataset.mjs
import { writeFileSync } from 'fs';
import { getPipeline } from '../crm/crm.mjs';

export function exportDataset() {
  const leads = getPipeline();

  const rows = [];
  for (const lead of leads) {
    // Anyone in the CRM was flagged as a good (no-website) prospect at
    // prospecting time, except a small number later found to actually have a
    // real site once someone looked closer (e.g. Richters Tree Service,
    // confirmed 2026-08-02), those get excluded via this reason-text check.
    const reason = (lead.reason || '').toLowerCase();
    if (reason.includes('real website') || reason.includes('has a website')) continue;

    let phone = (lead.phone || '').trim();
    const email = (lead.email || '').trim();

    if (phone.toLowerCase().includes('available upon request')) phone = '';
    if (/555-0\d\d\d$/.test(phone)) phone = ''; // reserved fake-number prefix, leftover test data

    if (!phone && !email) continue; // not actually contactable

    rows.push([
      lead.business_name || lead.slug,
      lead.category || 'tree service',
      phone,
      email,
      lead.city || '',
      lead.state || '',
    ]);
  }

  const header = ['business_name', 'category', 'phone', 'email', 'city', 'state'];
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => (String(cell).includes(',') ? `"${cell}"` : cell)).join(','))
    .join('\n');

  writeFileSync('data/outreach/no-website-dataset.csv', csv + '\n');
  return rows.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const count = exportDataset();
  console.log(`Dataset regenerated: ${count} rows written to data/outreach/no-website-dataset.csv`);
}
