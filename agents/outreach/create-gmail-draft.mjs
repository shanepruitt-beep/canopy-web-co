import 'dotenv/config';
import { readFileSync, existsSync } from 'fs';
import { google } from 'googleapis';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node agents/outreach/create-gmail-draft.mjs <slug>');
  process.exit(1);
}

const outreachPath = `data/outreach/${slug}.txt`;
const businessPath = `data/generated/${slug}.json`;

if (!existsSync(outreachPath)) {
  console.error(`No outreach draft found at ${outreachPath}. Run the Outreach Agent first.`);
  process.exit(1);
}

const business = JSON.parse(readFileSync(businessPath, 'utf-8'));
const recipientEmail = business.email;

if (!recipientEmail) {
  console.log(`No email found for ${business.business_name}, only a phone number (${business.phone}). Skipping Gmail draft, call instead.`);
  process.exit(0);
}

const raw = readFileSync(outreachPath, 'utf-8');
const match = raw.match(/^Subject: (.+)\n\n([\s\S]*)$/);
if (!match) {
  console.error(`Could not parse ${outreachPath}, expected "Subject: ...\\n\\n<body>" format.`);
  process.exit(1);
}
const [, subject, body] = match;

const oauth2Client = new google.auth.OAuth2(process.env.GMAIL_CLIENT_ID, process.env.GMAIL_CLIENT_SECRET);
oauth2Client.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

const message = [
  `To: ${recipientEmail}`,
  `Reply-To: replies@canopywebco.com`,
  `Subject: ${subject}`,
  'Content-Type: text/plain; charset="UTF-8"',
  '',
  body.trim(),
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

console.log(`Draft created for ${business.business_name} (${recipientEmail}). Draft ID: ${res.data.id}`);
