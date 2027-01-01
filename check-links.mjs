// Checks the built site: every link, picture and #section inside it must exist, and every address that was ever
// published must still load or forward. Run:  npm run check      (after npm run build)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site');
const host = 'https://underwayapps.com';
// Addresses in stores, apps, print and search engines. Never take one off this list.
const published = ['/', '/privacy.html', '/terms.html', '/support.html', '/delete-account.html', '/get', '/card', '/app-store.html', '/google-play.html',
  '/email-confirmed.html', '/email-logo.png', '/beta.html', '/radiomate.html', '/radiomate-privacy.html', '/radiomate-support.html', '/tour', '/tour.html',
  '/user-guides', '/user-guides.html', '/boat-management-apps-compared.html', '/about.html', '/boating-guides.html', '/boat-documents-checklist.html',
  '/boat-engine-maintenance-schedule.html', '/boat-maintenance-spreadsheet.html', '/boat-records-with-ai.html', '/boat-safety-gear-checklist.html',
  '/boat-spare-parts-checklist.html', '/boat-winterizing-checklist.html', '/boating-without-signal.html', '/float-plan.html', '/roy-stiles.vcf', '/share.png',
  '/icon.png', '/slipmate', '/slipmate/', '/slipmate/tour', '/slipmate/user-guides', '/slipmate/boat-management-apps-compared', '/floatmate', '/radiomate'];

const fileFor = (p) => {
  const f = path.join(root, decodeURIComponent(p));
  return [f, `${f}.html`, path.join(f, 'index.html')].find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
};
const problems = published.filter((p) => !fileFor(p)).map((p) => `published address is gone: ${p}`);
const pages = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'));
const text = new Map(pages.map((f) => [path.join(root, f), fs.readFileSync(path.join(root, f), 'utf8')]));
let count = 0;
for (const [file, html] of text) {
  const name = path.relative(root, file);
  for (const [, raw] of html.replace(/<script>[\s\S]*?<\/script>/g, '').matchAll(/\s(?:href|src|srcset|content)="([^"]+)"/g)) {
    const url = raw.replace(host, '') || '/';
    if (!/^[/#]/.test(url)) continue;
    count++;
    const [p, hash] = url.split('#');
    const target = p ? fileFor(p.split('?')[0]) : file;
    if (!target) problems.push(`${name}: nothing at ${url}`);
    else if (hash && !text.get(target)?.includes(`id="${hash}"`)) problems.push(`${name}: no section ${url}`);
  }
}
for (const [, u] of fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)</g)) if (!fileFor(u.replace(host, '') || '/')) problems.push(`sitemap: ${u}`);
console.log(`Checked ${count} links on ${pages.length} pages and ${published.length} published addresses.`);
for (const p of problems) console.log(`  ! ${p}`);
console.log(problems.length ? `${problems.length} problems.` : 'All good.');
process.exitCode = problems.length ? 1 : 0;
