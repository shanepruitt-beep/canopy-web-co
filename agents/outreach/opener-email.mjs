import 'dotenv/config';
import { google } from 'googleapis';
import { getLead, recordEvent } from '../crm/crm.mjs';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node agents/outreach/opener-email.mjs <slug>');
  process.exit(1);
}

const lead = getLead(slug);
if (!lead) {
  console.error(`No CRM record found for "${slug}".`);
  process.exit(1);
}
if (!lead.email) {
  console.error(`No email on file for "${slug}".`);
  process.exit(1);
}

const subject = 'Quick question';
const body = 'Are you guys still in business?';

const oauth2Client = new google.auth.OAuth2(process.env.GMAIL_CLIENT_ID, process.env.GMAIL_CLIENT_SECRET);
oauth2Client.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

const message = [
  `To: ${lead.email}`,
  `Reply-To: replies@canopywebco.com`,
  `Subject: ${subject}`,
  'Content-Type: text/plain; charset="UTF-8"',
  '',
  body,
].join('\r\n');

const encodedMessage = Buffer.from(message)
  .toString('base64')
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '');

const res = await gmail.users.drafts.create({
  userId: 'me',
  requestBody: { message: { raw: encodedMessage } },
});

recordEvent(slug, 'emailed', {});
console.log(`Opener draft created for ${lead.business_name} (${lead.email}). Draft ID: ${res.data.id}`);
