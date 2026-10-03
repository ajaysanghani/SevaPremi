#!/usr/bin/env node
// SevaPremi Lite smoke test. Plain Node 20+, no dependencies.
//
//   node scripts/smoke.mjs http://localhost:3000
//
// Checks each path's status (redirects are not followed). Every 200 HTML page
// must carry a canonical link and the security headers. Exits 1 on any failure.

const base = (process.argv[2] ?? process.env.SMOKE_BASE_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  '',
);

const LIVE = 200;
const REDIRECT = 'redirect'; // 307 or 308
const BLOCKED = 404;

/** [path, expected] — expected is a status code or REDIRECT. */
const CHECKS = [
  // Priority pages
  ['/', LIVE],
  ['/smart-human', LIVE],
  ['/smart-manav', LIVE],
  ['/smart-manoos', LIVE],
  ['/smart-manas', LIVE],
  ['/kids-zero-mobile-phone', LIVE],
  ['/about', LIVE],
  ['/privacy', LIVE],
  ['/terms', LIVE],
  // Part 2 brand pages that build without a DB
  ['/charter', LIVE],
  ['/pledge', LIVE],
  ['/pratigya', LIVE],
  ['/pratidnya', LIVE],
  ['/pratigna', LIVE],
  ['/stakeholders', LIVE],
  ['/stakeholders/ngo', LIVE],
  ['/be-a-sevapremi', LIVE],
  ['/stakeholders/csr', LIVE],
  ['/be-a-sevapremi-saathi', LIVE],
  ['/be-a-seva-mentor', LIVE],
  ['/cocreation-hub', LIVE],
  ['/explore', LIVE],
  ['/intro', LIVE],
  ['/sneh-milan', LIVE],
  ['/sneh-milan/formats/potluck', LIVE],
  ['/seva-yatra', LIVE],
  ['/samaj-vikas', LIVE],
  ['/funding', LIVE],
  ['/media', LIVE],
  ['/whats-new', LIVE],
  ['/coming-soon/learn-and-grow', LIVE],
  ['/coming-soon/join', LIVE],
  ['/coming-soon/problems', LIVE],
  ['/coming-soon/missions', LIVE],
  // Metadata + kept API
  ['/robots.txt', LIVE],
  ['/sitemap.xml', LIVE],
  ['/llms.txt', LIVE],
  ['/manifest.webmanifest', LIVE],
  ['/opengraph-image', LIVE],
  ['/kids-zero-mobile-phone/opengraph-image', LIVE],
  ['/api/health', LIVE],
  ['/api/og/stakeholder/ngo', LIVE],
  // Locale prefix collapses to the canonical un-prefixed URL
  ['/en/smart-human', REDIRECT],
  // Parked old routes → temporary redirect home
  ['/problems', REDIRECT],
  ['/problems/some-problem', REDIRECT],
  ['/en/problems', REDIRECT],
  ['/solution-blueprints/digital-fraud-shield', REDIRECT],
  ['/solution-marketplace', REDIRECT],
  ['/action-circles', REDIRECT],
  ['/missions', REDIRECT],
  ['/members', REDIRECT],
  ['/u/someone', REDIRECT],
  ['/stories', REDIRECT],
  ['/help', REDIRECT],
  ['/login', REDIRECT],
  ['/join', REDIRECT],
  ['/dashboard', REDIRECT],
  ['/saathi', REDIRECT],
  ['/sahayog-bazaar', REDIRECT],
  ['/samaj-vikas/circles', REDIRECT],
  ['/stakeholders/ngo/some-org', REDIRECT],
  ['/sneh-milan/some-event', REDIRECT],
  // Legacy redirects
  ['/events', REDIRECT],
  ['/blueprints', REDIRECT],
  ['/s/ngo', REDIRECT],
  ['/sevashop', REDIRECT],
  // Blocked: admin/auth/api and scanner probes
  ['/admin', BLOCKED],
  ['/admin/inbox', BLOCKED],
  ['/en/admin', BLOCKED],
  ['/auth/callback', BLOCKED],
  ['/verify/saathi', BLOCKED],
  ['/api/waitlist', BLOCKED],
  ['/api/razorpay/webhook', BLOCKED],
  ['/wp-login.php', BLOCKED],
  ['/wp-admin/', BLOCKED],
  ['/.env', BLOCKED],
  ['/.git/config', BLOCKED],
  ['/xmlrpc.php', BLOCKED],
  ['/index.php', BLOCKED],
  ['/phpmyadmin', BLOCKED],
  ['/no-such-page', BLOCKED],
];

const REQUIRED_HEADERS = {
  'content-security-policy': (v) => v.includes("frame-ancestors 'none'"),
  'strict-transport-security': (v) => v.includes('max-age='),
  'x-content-type-options': (v) => v === 'nosniff',
  'x-frame-options': (v) => v === 'DENY',
  'referrer-policy': (v) => v === 'strict-origin-when-cross-origin',
  'permissions-policy': (v) =>
    ['camera=()', 'microphone=()', 'geolocation=()'].every((p) => v.includes(p)),
};

/** Internal links found on live pages, checked afterwards: none may 404 or bounce home. */
const foundLinks = new Set();

async function check([path, expected]) {
  const errors = [];
  let res;
  try {
    res = await fetch(base + path, { redirect: 'manual' });
  } catch (err) {
    return [`${path}: request failed (${err.message})`];
  }
  const ok =
    expected === REDIRECT ? res.status === 307 || res.status === 308 : res.status === expected;
  if (!ok) errors.push(`${path}: expected ${expected}, got ${res.status}`);

  if (res.headers.get('x-powered-by')) errors.push(`${path}: x-powered-by header present`);

  const isHtml = (res.headers.get('content-type') ?? '').includes('text/html');
  if (res.status === 200 && isHtml) {
    const html = await res.text();
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    if (!canonical) errors.push(`${path}: no canonical link`);
    else if (new URL(canonical, base).pathname !== path)
      errors.push(`${path}: canonical points at ${canonical}`);
    const noindex = /<meta[^>]+name="robots"[^>]+noindex/.test(html);
    if (!noindex && !html.includes('application/ld+json'))
      errors.push(`${path}: no JSON-LD`);
    for (const m of html.matchAll(/\shref="(\/[^"#?]*)/g)) foundLinks.add(m[1]);
    for (const [name, valid] of Object.entries(REQUIRED_HEADERS)) {
      const value = res.headers.get(name);
      if (!value || !valid(value)) errors.push(`${path}: bad ${name} header (${value ?? 'missing'})`);
    }
  } else {
    await res.body?.cancel();
  }
  return errors;
}

async function checkSitemap() {
  const res = await fetch(`${base}/sitemap.xml`);
  const xml = await res.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const errors = [];
  for (const path of new Set(urls)) {
    const r = await fetch(base + path, { redirect: 'manual' });
    await r.body?.cancel();
    if (r.status !== 200) errors.push(`sitemap ${path}: expected 200, got ${r.status}`);
  }
  return { count: urls.length, errors };
}

async function checkLinks() {
  const known = new Set(CHECKS.filter(([, e]) => e === LIVE).map(([path]) => path));
  const errors = [];
  for (const link of foundLinks) {
    const path = link.length > 1 ? link.replace(/\/+$/, '') : link;
    if (known.has(path) || path.startsWith('/_next/')) continue;
    known.add(path);
    const r = await fetch(base + path, { redirect: 'manual' });
    await r.body?.cancel();
    if (r.status !== 200) errors.push(`link ${path}: got ${r.status}`);
  }
  return { count: foundLinks.size, errors };
}

const results = await Promise.all(CHECKS.map(check));
const failures = results.flat();
const links = await checkLinks();
failures.push(...links.errors);
const sitemap = await checkSitemap();
failures.push(...sitemap.errors);

if (failures.length) {
  console.error(`✗ smoke failed against ${base} (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✓ smoke passed: ${CHECKS.length} paths + ${sitemap.count} sitemap URLs + ${links.count} internal links on ${base}`);
