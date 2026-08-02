import { readFileSync, existsSync } from 'fs';
import { execSync } from 'child_process';
import os from 'os';

const LEADS_PATH = 'data/crm/leads.json';
const DB_PATH = `${os.homedir()}/Library/Messages/chat.db`;

function normalizePhone(raw) {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return null;
}

function loadLeadsByPhone() {
  if (!existsSync(LEADS_PATH)) return {};
  const leads = JSON.parse(readFileSync(LEADS_PATH, 'utf-8'));
  const byPhone = {};
  for (const lead of Object.values(leads)) {
    const norm = normalizePhone(lead.phone);
    if (norm) byPhone[norm] = lead.business_name || lead.slug;
  }
  return byPhone;
}

let lastId = Number(
  execSync(`sqlite3 "${DB_PATH}" "SELECT COALESCE(MAX(ROWID),0) FROM message WHERE is_from_me=0 AND item_type=0;"`).toString().trim()
);

while (true) {
  const byPhone = loadLeadsByPhone();
  const rows = execSync(
    `sqlite3 -separator '|' "${DB_PATH}" "SELECT m.ROWID, h.id, COALESCE(m.text,''), datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') FROM message m INNER JOIN handle h ON h.ROWID = m.handle_id WHERE m.is_from_me = 0 AND m.item_type = 0 AND m.ROWID > ${lastId} ORDER BY m.ROWID ASC;"`
  ).toString();

  for (const line of rows.split('\n')) {
    if (!line.trim()) continue;
    const [idStr, sender, ...rest] = line.split('|');
    const text = rest.slice(0, -1).join('|');
    const date = rest[rest.length - 1];
    const id = Number(idStr);
    if (id > lastId) lastId = id;

    const businessName = byPhone[sender];
    if (businessName) {
      console.log(`LEAD REPLY: ${businessName} (${sender}) at ${date}: ${text}`);
    }
  }

  await new Promise((r) => setTimeout(r, 5000));
}
