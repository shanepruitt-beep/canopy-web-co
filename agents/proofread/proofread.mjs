import { readFileSync, readdirSync, existsSync } from 'fs';
import path from 'path';

function findHtmlFiles(dir) {
  let results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(findHtmlFiles(full));
    else if (entry.name.endsWith('.html')) results.push(full);
  }
  return results;
}

const PLACEHOLDER_STRINGS = ['Lorem ipsum', 'TODO', 'PLACEHOLDER', 'undefined', 'NaN'];

export function proofreadSite(business, distDir = 'dist') {
  const issues = [];

  if (!existsSync(distDir)) {
    return { passed: false, issues: [`Build output not found at ${distDir}, run the build first.`] };
  }

  const htmlFiles = findHtmlFiles(distDir);
  if (htmlFiles.length === 0) {
    return { passed: false, issues: ['No HTML files found in build output.'] };
  }

  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf-8');
    const relPath = path.relative(distDir, file);

    if (html.includes('—')) {
      issues.push(`${relPath}: contains an em dash, style rule says never use one.`);
    }

    for (const bad of PLACEHOLDER_STRINGS) {
      if (html.includes(bad)) {
        issues.push(`${relPath}: contains leftover placeholder text "${bad}".`);
      }
    }

    const imgTags = html.match(/<img[^>]*>/g) || [];
    for (const tag of imgTags) {
      const altMatch = tag.match(/alt="([^"]*)"/);
      if (!altMatch || altMatch[1].trim() === '') {
        issues.push(`${relPath}: an <img> tag is missing alt text.`);
      }
    }

    const telLinks = html.match(/href="tel:[^"]*"/g) || [];
    for (const link of telLinks) {
      const value = link.match(/href="tel:([^"]*)"/)[1];
      if (value !== business.phone_href) {
        issues.push(`${relPath}: a tel: link (${value}) doesn't match the business phone (${business.phone_href}).`);
      }
    }

    const hrefMatches = html.match(/href="([^"]*)"/g) || [];
    for (const m of hrefMatches) {
      const raw = m.match(/href="([^"]*)"/)[1];
      if (!raw.startsWith('/') || raw.startsWith('//')) continue;
      const withoutFragment = raw.split('#')[0].split('?')[0];
      if (withoutFragment === '' || withoutFragment === '/') continue;
      const targetIndex = path.join(distDir, withoutFragment, 'index.html');
      const targetDirect = path.join(distDir, withoutFragment);
      if (!existsSync(targetIndex) && !existsSync(targetDirect)) {
        issues.push(`${relPath}: links to "${raw}" which doesn't exist in the build output.`);
      }
    }
  }

  const homepagePath = path.join(distDir, 'index.html');
  if (existsSync(homepagePath)) {
    const homepageHtml = readFileSync(homepagePath, 'utf-8');
    if (business.hours.emergency_available) {
      if (!homepageHtml.includes(business.hours.emergency_note)) {
        issues.push('Business offers emergency service but the emergency banner is missing from the homepage.');
      }
    } else if (homepageHtml.includes('Storm Damage?')) {
      issues.push('Business does NOT offer emergency service but a storm/emergency banner is showing anyway.');
    }
  }

  return { passed: issues.length === 0, issues };
}
