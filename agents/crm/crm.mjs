import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';

const LEADS_PATH = 'data/crm/leads.json';

// Stage order also doubles as a simple priority score for now (higher = further along).
// This is honestly just pipeline progress, not real engagement scoring, there's no
// email open/click tracking or live site analytics to score against yet. Once Outreach
// actually sends and Client Onboarding deploys sites with tracking, this should be
// replaced with real engagement-based scoring per the original architecture.
const STAGE_ORDER = [
  'prospected',
  'texted',
  'emailed',
  'confirmed-in-business', // replied yes to the opener, hasn't answered the website question yet
  'awaiting-link', // has an existing site, asked them to send the link
  'interested', // said yes to seeing a built site, or volunteered their link, awaiting a final answer
  'declined',
  'researched',
  'site_generated',
  'proofread_failed',
  'proofread_passed',
  'previewed',
  'outreach_drafted',
  'onboarded',
];

function loadLeads() {
  if (!existsSync(LEADS_PATH)) return {};
  return JSON.parse(readFileSync(LEADS_PATH, 'utf-8'));
}

function saveLeads(leads) {
  mkdirSync('data/crm', { recursive: true });
  writeFileSync(LEADS_PATH, JSON.stringify(leads, null, 2) + '\n');
}

export function recordEvent(slug, stage, meta = {}) {
  const leads = loadLeads();
  const existing = leads[slug] || { slug, history: [] };

  const updated = {
    ...existing,
    ...meta,
    slug,
    status: stage,
    history: [...existing.history, { stage, at: new Date().toISOString() }],
  };

  leads[slug] = updated;
  saveLeads(leads);
  return updated;
}

export function getLead(slug) {
  const leads = loadLeads();
  return leads[slug] || null;
}

export function getPipeline() {
  const leads = loadLeads();
  return Object.values(leads).sort((a, b) => {
    const aLatest = a.history[a.history.length - 1]?.at || '';
    const bLatest = b.history[b.history.length - 1]?.at || '';
    return bLatest.localeCompare(aLatest);
  });
}

export function priorityScore(lead) {
  const index = STAGE_ORDER.indexOf(lead.status);
  return index === -1 ? 0 : index + 1;
}
