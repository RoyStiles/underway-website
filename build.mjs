// Builds the Underway Apps website into ./site (plain HTML, no server needed).
// Run:  npm run build      (from the website folder)
// It fills {{tokens}} from config.json, wraps each page in pages/_layout.html, and draws the QR codes.
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const cfg = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const pagesDir = path.join(here, 'pages');
const out = path.join(here, 'site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'qr'), { recursive: true });

const placeholder = (s) => !s || s.includes('YOUR-DOMAIN');
const warn = [];

// ---- QR codes (SVG: sharp at any size, fine for print) ----
const qrOpts = { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#16212B', light: '#FFFFFF' } };
const qrs = {
  apple: cfg.appStoreUrl,
  google: cfg.playStoreUrl,
  'radiomate-apple': cfg.radiomateAppStoreUrl,
  'radiomate-google': cfg.radiomatePlayStoreUrl,
  'floatmate-apple': cfg.floatmateAppStoreUrl,
  'floatmate-google': cfg.floatmatePlayStoreUrl,
  get: placeholder(cfg.siteUrl) ? '' : `${cfg.siteUrl.replace(/\/$/, '')}/get`,
};
for (const [name, url] of Object.entries(qrs)) {
  if (!url) { warn.push(`No QR for "${name}" yet (its link is blank in config.json).`); continue; }
  fs.writeFileSync(path.join(out, 'qr', `${name}.svg`), await QRCode.toString(url, qrOpts));
}

// ---- Store buttons and QR blocks (live link when set, "coming soon" when not) ----
// A live button can go through a counting page (href = that page) so each tap shows up as a page view in
// Cloudflare Web Analytics; the counting page then forwards to the store. QR codes and /get still go straight to the store.
const badge = (url, label, store, href = url) => url
  ? `<a class="store" href="${href}"><span class="small">${store === 'apple' ? 'Download on the' : 'Get it on'}</span><span class="big">${label}</span></a>`
  : `<span class="store soon" aria-disabled="true"><span class="small">Coming soon to</span><span class="big">${label}</span></span>`;
const qrBlock = (key, url, label) => url
  ? `<figure class="qr"><img src="qr/${key}.svg" alt="QR code for ${label}" width="160" height="160"><figcaption>Scan for ${label}</figcaption></figure>`
  : `<figure class="qr off"><div class="qrbox">QR code appears here once the app is live</div><figcaption>${label}</figcaption></figure>`;

// ---- Social links (Instagram, Facebook, YouTube): plain links only, nothing loads from those sites. Blank in config.json = not shown. ----
const socials = [
  { name: 'Instagram', url: cfg.instagramUrl, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" class="dot"/></svg>' },
  { name: 'Facebook', url: cfg.facebookUrl, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8.5h2.5V5H14c-2.2 0-3.5 1.5-3.5 3.6V11H8v3.5h2.5V21h3.6v-6.5h2.4l.5-3.5h-2.9V9.2c0-.4.3-.7.7-.7z" class="fill"/></svg>' },
  { name: 'YouTube', url: cfg.youtubeUrl, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z" class="fill"/></svg>' },
].filter((s) => s.url);
const socialAttrs = (s) => `href="${s.url.replace(/&/g, '&amp;')}" rel="me noopener" target="_blank"`;
// Prices live in config.json; the yearly saving is worked out here so it can never disagree with them.
const annual = Number(cfg.priceAnnual), monthly = Number(cfg.priceMonthly);
const monthlyForYear = (monthly * 12).toFixed(2);
const savingPct = Math.round((1 - annual / (monthly * 12)) * 100);
const priceLine = `$${cfg.priceAnnual} a year or $${cfg.priceMonthly} a month after a 30-day free trial. Up to two boats, every feature included.`;
const savingNote = `Pay yearly and save ${savingPct}%: $${cfg.priceAnnual} instead of $${monthlyForYear}, about $${Math.round(annual / 12)} a month. Less than a yard would charge to change one impeller.`;
const floatLive = Boolean(cfg.floatmateAppStoreUrl || cfg.floatmatePlayStoreUrl);
const tokens = {
  priceLine,
  savingNote,
  ...cfg,
  socialLinks: socials.length
    ? `<span class="social">${socials.map((s) => `<a ${socialAttrs(s)} aria-label="Underway Apps on ${s.name}" title="${s.name}">${s.icon}</a>`).join('')}</span>`
    : '',
  socialFollow: socials.length
    ? `<h2>Follow Underway Apps</h2>\n<p>News, tips and new features: ${socials.map((s) => `<a ${socialAttrs(s)}>${s.name}</a>`).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>`
    : '',
  year: new Date().getFullYear(),
  // SlipMate's store buttons go through app-store.html and google-play.html, which count the tap and forward to the store.
  appleBadge: badge(cfg.appStoreUrl, 'App Store', 'apple', 'app-store.html'),
  appleDirectBadge: badge(cfg.appStoreUrl, 'App Store', 'apple'),
  googleBadge: badge(cfg.playStoreUrl, 'Google Play', 'google', 'google-play.html'),
  googleDirectBadge: badge(cfg.playStoreUrl, 'Google Play', 'google'),
  appleQr: qrBlock('apple', cfg.appStoreUrl, 'the App Store'),
  googleQr: qrBlock('google', cfg.playStoreUrl, 'Google Play'),
  // RadioMate (free sister app): its own store links, blank = "Coming soon", same rule as SlipMate's.
  radiomateAppleBadge: badge(cfg.radiomateAppStoreUrl, 'App Store', 'apple'),
  radiomateGoogleBadge: badge(cfg.radiomatePlayStoreUrl, 'Google Play', 'google'),
  radiomateAppleQr: qrBlock('radiomate-apple', cfg.radiomateAppStoreUrl, 'the App Store'),
  radiomateGoogleQr: qrBlock('radiomate-google', cfg.radiomatePlayStoreUrl, 'Google Play'),
  // FloatMate: the same rule. Blank links in config.json show "Coming soon" and no QR codes; its "Coming soon" label goes too once one is set.
  floatmateAppleBadge: badge(cfg.floatmateAppStoreUrl, 'App Store', 'apple'),
  floatmateGoogleBadge: badge(cfg.floatmatePlayStoreUrl, 'Google Play', 'google'),
  floatmateQrs: floatLive ? `<div class="qrs">${qrBlock('floatmate-apple', cfg.floatmateAppStoreUrl, 'the App Store')}${qrBlock('floatmate-google', cfg.floatmatePlayStoreUrl, 'Google Play')}</div>` : '',
  floatmateSoon: floatLive ? '' : '<span class="chip">Coming soon</span>',
  appleHref: cfg.appStoreUrl || '/',
  googleHref: cfg.playStoreUrl || '/',
  // Links in the app's account emails (Supabase) come back to the website with the result in the address, including
  // sign-in tokens. This takes them out of the address before anything else (such as analytics) can read it, and sends
  // the visitor to email-confirmed.html with only a one-word result. Used on the home page, where Supabase sends them.
  authLanding: `<script>
(function () {
  var hash = new URLSearchParams(location.hash.slice(1)), query = new URLSearchParams(location.search);
  var get = function (k) { return hash.get(k) || query.get(k) || ''; };
  var state = '';
  if (hash.get('access_token')) state = { signup: 'signup', email_change: 'email-change' }[hash.get('type')] || 'done';
  else if (get('error_code') || get('error_description')) state = get('error_code') === 'otp_expired' ? 'expired' : 'problem';
  else if (get('message').indexOf('Confirmation link accepted') === 0) state = 'one-more';
  if (!state) return;
  history.replaceState(null, '', location.pathname);
  window.stop(); // nothing further on this page loads or runs, analytics included
  location.replace('/email-confirmed.html?' + state);
})();
</script>`,
  // RadioMate's "Try SlipMate" link opens the home page with this tag; those visitors go on to SlipMate's own page.
  trySlipmate: `<script>if (new URLSearchParams(location.search).get('utm_campaign') === 'try_slipmate') location.replace('/slipmate/' + location.search);</script>`,
  // Cloudflare Web Analytics: off while the token is blank. When it is set, every page gets Cloudflare's
  // cookieless beacon and the Privacy Policy gets its "This website" section, so the policy always matches the site.
  analytics: cfg.cloudflareAnalyticsToken
    ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${cfg.cloudflareAnalyticsToken}"}'></script>`
    : '',
  websitePrivacy: cfg.cloudflareAnalyticsToken
    ? `<h2 id="this-website">This website</h2>
<p>This website (underwayapps.com) uses Cloudflare Web Analytics to count visits, such as which pages are viewed and how quickly they load. It doesn’t use cookies, doesn’t store anything on your device, and doesn’t follow you to other websites. Cloudflare receives the basic information any website gets when you visit, such as your IP address, browser type and the page that linked you here; we see only totals. The SlipMate app doesn’t use Cloudflare.</p>
<p>Our contact card page (underwayapps.com/card) has a video that plays from YouTube. Nothing is loaded from YouTube until you tap play. If you do, Google (which owns YouTube) receives information such as your IP address and browser type, and may store information on your device, under <a href="https://policies.google.com/privacy">Google’s Privacy Policy</a>.</p>`
    : '',
};
// ---- Screenshot slots: {{shot:tour-home|Caption}} in a page ----
// Shows pages/screenshots/tour-home.webp (or .png / .jpg) when that file exists, and a labeled placeholder box until then.
const shotDir = path.join(pagesDir, 'screenshots');
const shotTypes = ['webp', 'png', 'jpg', 'jpeg'];
const missingShots = [];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const shots = (s) => s.replace(/\{\{shot:([a-z0-9-]+)\|([^}]*)\}\}/g, (_, name, caption) => {
  const ext = shotTypes.find((e) => fs.existsSync(path.join(shotDir, `${name}.${e}`)));
  const cap = caption.trim();
  if (ext) return `<figure class="shot"><img src="screenshots/${name}.${ext}" alt="${esc(cap)}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
  missingShots.push(name);
  return `<figure class="shot" data-shot="${name}"><div class="ph" role="img" aria-label="Screenshot coming soon: ${esc(cap)}"><b>Screenshot coming soon</b><span>${cap}</span><code>screenshots/${name}.webp</code></div></figure>`;
});

const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in tokens ? String(tokens[k]) : `{{${k}}}`));

// ---- Pages ----
const layout = fs.readFileSync(path.join(pagesDir, '_layout.html'), 'utf8');
const site = cfg.siteUrl.replace(/\/$/, '');
const sitemapUrls = [];
const org = { '@type': 'Organization', name: cfg.ownerName, alternateName: 'Underway Apps', url: `${site}/`, logo: `${site}/brand/underway-icon.png`, email: cfg.supportEmail, ...(socials.length ? { sameAs: socials.map((s) => s.url) } : {}) };
// What Google reads about each app, on that app's own page. Store links are added once they are set in config.json.
const appData = (name, url, description, image, links, offers) => {
  const live = links.filter(Boolean);
  return {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', name, description,
    applicationCategory: 'LifestyleApplication', operatingSystem: 'iOS, Android', url: `${site}${url}`, image: `${site}/${image}`,
    ...(live.length && offers ? { offers } : {}), publisher: org,
    ...(live.length ? { downloadUrl: live.length === 1 ? live[0] : live } : {}),
  };
};
const offer = (name, price, unit) => ({ '@type': 'Offer', name, price, priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'USD', billingDuration: unit } });
const slipmateDescription = 'Service, parts, safety gear, fuel, trips and documents in one place, even with no signal.';
const structured = {
  'index.html': { '@context': 'https://schema.org', '@graph': [org, { '@type': 'WebSite', name: 'Underway Apps', url: `${site}/` }] },
  'slipmate/index.html': { ...appData('SlipMate', '/slipmate/', slipmateDescription, 'icon.png', [cfg.appStoreUrl, cfg.playStoreUrl],
    [offer('Yearly subscription', cfg.priceAnnual, 'P1Y'), offer('Monthly subscription', cfg.priceMonthly, 'P1M')]), screenshot: `${site}/screenshots/tour-home.png` },
  'radiomate.html': appData('RadioMate', '/radiomate.html', 'The right words for your VHF radio, filled in with your boat’s details, in one tap and with no signal.', 'radiomate-icon.png',
    [cfg.radiomateAppStoreUrl, cfg.radiomatePlayStoreUrl], { '@type': 'Offer', price: '0', priceCurrency: 'USD' }),
  'floatmate.html': appData('FloatMate', '/floatmate', 'Float plans, your trip log and your places, even with no signal.', 'brand/floatmate-icon.webp',
    [cfg.floatmateAppStoreUrl, cfg.floatmatePlayStoreUrl], offer('Yearly subscription', cfg.priceFloatAnnual, 'P1Y')),
};
// Which app a page belongs to (<!-- app: slipmate --> at the top of the page). It sets the tab icon, the end of the tab title,
// the picture shown when the link is shared, and the second menu row. A page with no "app" line is an Underway Apps page.
const company = { name: 'Underway Apps', icon: '/brand/underway-icon.png', share: 'share-underway.png', alt: 'Underway Apps: Your boat. Three apps.' };
const apps = {
  slipmate: { name: 'SlipMate', icon: '/brand/slipmate-icon.webp', share: 'share.png', alt: 'SlipMate: Your boat. Always ready. Wherever you are.', home: '/slipmate/',
    nav: [['Overview', '/slipmate/'], ['Tour the App', '/slipmate/tour'], ['Pricing', '/slipmate/tour#pricing'], ['User Guides', '/slipmate/user-guides'], ['Compare Apps', '/slipmate/boat-management-apps-compared']] },
  radiomate: { ...company, name: 'RadioMate', icon: '/brand/radiomate-icon.webp', home: '/radiomate',
    nav: [['Overview', '/radiomate'], ['Support', '/radiomate-support.html'], ['Privacy Policy', '/radiomate-privacy.html']] },
  floatmate: { ...company, name: 'FloatMate', icon: '/brand/floatmate-icon.webp', home: '/floatmate',
    nav: [['Overview', '/floatmate'], ['Support', '/support.html']] },
};
const appBar = (a) => a.nav
  ? `<div class="appbar"><div><a class="app-name" href="${a.home}"><img src="${a.icon}" alt="" width="32" height="32"><span class="wordmark">${a.name}</span></a><nav aria-label="${a.name}">${a.nav.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</nav></div></div>\n`
  : '';
// Links, pictures and scripts in every page are written from the top of the site ("privacy.html" means "/privacy.html"),
// so the same link works in a page inside a folder.
const fromRoot = (html) => html.replace(/(\s(?:href|src)=")(?!\/|#|[a-z][a-z0-9+.-]*:|")/gi, '$1/');
// Official addresses. Pages at addresses older than the folders keep the .html address search engines already know.
const address = (f) => f === 'index.html' ? '/' : f.endsWith('/index.html') ? `/${f.slice(0, -10)}` : f.includes('/') || f === 'floatmate.html' ? `/${f.slice(0, -5)}` : `/${f}`;

const files = fs.readdirSync(pagesDir).flatMap((f) => f === 'slipmate' ? fs.readdirSync(path.join(pagesDir, f)).map((g) => `${f}/${g}`) : [f]);
fs.mkdirSync(path.join(out, 'slipmate'), { recursive: true });
for (const f of files) {
  const src = path.join(pagesDir, f);
  if (f === '_layout.html') continue;
  if (!f.endsWith('.html')) { fs.cpSync(src, path.join(out, f), { recursive: true }); continue; }
  let body = fs.readFileSync(src, 'utf8');
  const meta = {};
  body = body.replace(/^<!--\s*(\w+):\s*(.*?)\s*-->\s*/gm, (_, k, v) => { meta[k] = v; return ''; });
  const app = apps[meta.app] ?? company;
  // The official web address of this page. Pages marked <!-- robots: noindex --> stay online but out of search and the sitemap.
  const canonical = `${site}${address(f)}`;
  const noindex = /noindex/.test(meta.robots ?? '');
  if (!noindex) sitemapUrls.push(canonical);
  // Pages marked <!-- type: article --> (the Boating Guides) are described to Google as an Article by UnderwayApps LLC.
  const data = structured[f] ?? (meta.type === 'article' ? { '@context': 'https://schema.org', '@type': 'Article', headline: meta.title, description: meta.description,
    url: canonical, mainEntityOfPage: canonical, image: `${site}/${app.share}`, author: org, publisher: org } : null);
  const page = layout
    .replaceAll('{{canonicalUrl}}', canonical)
    .replace('{{robotsMeta}}', noindex ? `<meta name="robots" content="${meta.robots}">\n` : '')
    .replace('{{structuredData}}', () => data ? `<script type="application/ld+json">${JSON.stringify(data)}</script>` : '')
    .replaceAll('{{pageTitle}}', meta.fulltitle ?? `${meta.title} · ${app.name}`)
    .replaceAll('{{pageDescription}}', meta.description ?? (app === apps.slipmate ? slipmateDescription : `${meta.title} for RadioMate, SlipMate and FloatMate, the boating apps from Underway Apps.`))
    .replaceAll('{{siteName}}', app.name)
    .replaceAll('{{shareImage}}', app.share)
    .replaceAll('{{shareAlt}}', app.alt)
    .replace('{{favicon}}', app.icon)
    .replace('{{appBar}}', appBar(app))
    .replace('{{bodyClass}}', meta.body ?? '')
    .replace('{{content}}', () => shots(body));
  fs.writeFileSync(path.join(out, f), fromRoot(fill(page)));
}

// ---- Forwarding pages: the old address of every page that has moved. Keep these for good; old links and bookmarks use them. ----
// The script keeps the #section part of a link. With no JavaScript the visitor still gets to the top of the right page.
const moved = {
  'tour.html': '/slipmate/tour',
  'user-guides.html': '/slipmate/user-guides',
  'boat-management-apps-compared.html': '/slipmate/boat-management-apps-compared',
};
for (const [from, to] of Object.entries(moved)) {
  fs.writeFileSync(path.join(out, from), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>This page has moved</title>
<link rel="canonical" href="${site}${to}">
<script>location.replace('${to}' + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0;url=${to}"></noscript>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><p>This page has moved to <a href="${to}">${site}${to}</a>.</p></body></html>
`);
}

// Host helper files
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
sitemapUrls.sort((a, b) => (a === `${site}/` ? -1 : b === `${site}/` ? 1 : a.localeCompare(b)));
fs.writeFileSync(path.join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
// A short plain-text guide for AI assistants, rebuilt with the site so the price and links stay current.
fs.writeFileSync(path.join(out, 'llms.txt'), `# Underway Apps

> Your boat. Three apps.

Underway Apps (${cfg.ownerName}) makes three boating apps for iPhone and Android. All three work with no signal.

## Apps

- [RadioMate](${site}/radiomate.html): shows the exact words to say on a VHF radio, filled in with your boat's details. Free, no account.
- [SlipMate](${site}/slipmate/): ${slipmateDescription} Price (US): ${priceLine}
- [FloatMate](${site}/floatmate): float plans, trip log and places. Price (US): $${cfg.priceFloatAnnual} a year, first month free.${floatLive ? '' : ' Coming soon.'}

## Other pages

- [Tour SlipMate](${site}/slipmate/tour): what each part of SlipMate does, and pricing
- [How SlipMate compares](${site}/slipmate/boat-management-apps-compared): comparison with other boat management apps
- [Boating Guides](${site}/boating-guides.html): guides for boat owners
- [About](${site}/about.html): who makes the apps and why
- [Support](${site}/support.html): help and contact

Updated ${new Date().toISOString().slice(0, 10)}.
`);

const leftover = [...fs.readdirSync(out), ...fs.readdirSync(path.join(out, 'slipmate')).map((f) => `slipmate/${f}`)].filter((f) => f.endsWith('.html'))
  .flatMap((f) => (fs.readFileSync(path.join(out, f), 'utf8').match(/\{\{\w+\}\}/g) ?? []).map((t) => `${f}: ${t}`));
if (leftover.length) warn.push(`Unfilled tokens: ${leftover.join(', ')}`);
for (const k of ['siteUrl', 'supportEmail']) if (placeholder(cfg[k])) warn.push(`config.json "${k}" is still a placeholder.`);

if (missingShots.length) warn.push(`${missingShots.length} screenshot slots still show a placeholder (add them to pages/screenshots/): ${missingShots.join(', ')}`);
console.log(`Built ${fs.readdirSync(out).length} items into website/site`);
for (const w of warn) console.log(`  ! ${w}`);
