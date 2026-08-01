import 'dotenv/config';
import { execSync } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { recordEvent } from '../crm/crm.mjs';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node agents/onboarding/deploy-preview.mjs <slug>');
  process.exit(1);
}

const businessPath = `data/generated/${slug}.json`;
const business = JSON.parse(readFileSync(businessPath, 'utf-8'));

// Cloudflare Pages project names only allow lowercase letters, numbers, and hyphens.
const projectName = slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 58);

console.log(`Building ${business.business_name} for deployment...`);
writeFileSync('src/data/business.json', JSON.stringify(business, null, 2) + '\n');
try {
  execSync('npm run build', { encoding: 'utf-8' });
  console.log('Build succeeded.');
} catch (err) {
  console.log('BUILD FAILED:');
  console.log((err.stdout || '').toString());
  console.log((err.stderr || '').toString());
  process.exit(1);
}

console.log(`\nEnsuring the Cloudflare Pages project "${projectName}" exists...`);
try {
  execSync(`npx wrangler pages project create ${projectName} --production-branch=main`, { encoding: 'utf-8' });
  console.log(`Created new project "${projectName}".`);
} catch (err) {
  const output = ((err.stdout || '') + (err.stderr || '')).toString();
  if (output.includes('already exists') || output.includes('project with this name')) {
    console.log(`Project "${projectName}" already exists, reusing it.`);
  } else {
    console.log('FAILED: could not create the Cloudflare Pages project.');
    console.log(output);
    process.exit(1);
  }
}

// wrangler.toml's "name" field has to match the Pages project being deployed to,
// but this agent deploys a different project per business. Generate it fresh for
// each deploy rather than keeping one static name that would only be right for
// whichever business was deployed last.
writeFileSync(
  'wrangler.toml',
  `name = "${projectName}"
compatibility_date = "2026-07-31"
pages_build_output_dir = "dist"

[[kv_namespaces]]
binding = "LEADS"
id = "b01861e5ae414a9dae916bd6108393ee"
`,
);

console.log(`\nDeploying to Cloudflare Pages as "${projectName}"...`);
let deployOutput;
try {
  deployOutput = execSync(
    `npx wrangler pages deploy dist/ --project-name=${projectName} --branch=main --commit-dirty=true`,
    { encoding: 'utf-8' },
  );
  console.log('Deploy succeeded.');
} catch (err) {
  console.log('FAILED: deployment did not complete.');
  console.log((err.stdout || '').toString());
  console.log((err.stderr || '').toString());
  process.exit(1);
}

const urlMatch = deployOutput.match(/https:\/\/[a-z0-9.-]+\.pages\.dev/);
const liveUrl = urlMatch ? urlMatch[0] : null;

if (!liveUrl) {
  console.log('WARNING: deployed, but could not find the live URL in wrangler output. Check the Cloudflare dashboard.');
}

mkdirSync('data/previews', { recursive: true });
const previewNote = `${business.business_name} has a live preview, not yet a paying client.

Preview URL: ${liveUrl || '(check the Cloudflare dashboard, URL not captured automatically)'}
Phone: ${business.phone}
Service area: ${business.address.service_area.join(', ')}, ${business.address.state}

This URL is unlisted (not linked from anywhere, not in search results) but technically public if someone has
the link. It's meant to go into the Outreach email for this business, not to be shared or promoted anywhere
else until they actually become a client.

Once they say yes and pay: connect their real domain, verify real facts/photos with the owner, link their
Google Business Profile, enable Cloudflare Web Analytics, then run
node agents/onboarding/mark-onboarded.mjs ${slug} [their custom domain]
`;
writeFileSync(`data/previews/${slug}.txt`, previewNote);

recordEvent(slug, 'previewed', {
  business_name: business.business_name,
  phone: business.phone,
  city: business.address.city,
  state: business.address.state,
  live_url: liveUrl,
});

console.log(`\nDone. Preview live at: ${liveUrl || '(see Cloudflare dashboard)'}`);
console.log(`Preview notes saved to data/previews/${slug}.txt`);
