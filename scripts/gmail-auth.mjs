import 'dotenv/config';
import { google } from 'googleapis';
import http from 'http';
import { readFileSync, writeFileSync } from 'fs';

// One-time (or re-run if the refresh token ever needs regenerating) OAuth
// authorization for the Gmail draft integration. Prints a URL to open and
// approve, then captures the resulting refresh token into .env.

const PORT = 8991;
const REDIRECT_URI = `http://127.0.0.1:${PORT}`;

const oauth2Client = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
  REDIRECT_URI,
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: ['https://www.googleapis.com/auth/gmail.compose'],
});

console.log('\nOpen this URL and approve access:\n');
console.log(authUrl);
console.log('\nWaiting for you to approve in the browser...\n');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  const code = url.searchParams.get('code');
  if (!code) {
    res.end('No code received, check the terminal.');
    return;
  }
  res.end('Authorized. You can close this tab and go back to the terminal.');

  const { tokens } = await oauth2Client.getToken(code);
  const envPath = '.env';
  let env = readFileSync(envPath, 'utf-8');
  if (env.includes('GMAIL_REFRESH_TOKEN=')) {
    env = env.replace(/GMAIL_REFRESH_TOKEN=.*/g, `GMAIL_REFRESH_TOKEN=${tokens.refresh_token}`);
  } else {
    env += `GMAIL_REFRESH_TOKEN=${tokens.refresh_token}\n`;
  }
  writeFileSync(envPath, env);
  console.log('\nGot the refresh token, saved to .env. Setup complete.');
  server.close();
  process.exit(0);
});

server.listen(PORT);
