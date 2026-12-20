#!/usr/bin/env node
// SevaPremi Lite smoke test. Plain Node 20+, no dependencies.
//
//   node scripts/smoke.mjs http://localhost:3000
//
// Checks each path's status; a 308 is followed one hop and must land on a 200.
// Every 200 HTML page must carry a canonical link and the security headers, and
// indexable ones JSON-LD and og:image. Every sitemap URL must answer 200, the
// Smart Human hreflang group must be reciprocal, and no /coming-soon/ href may
// remain in apps/web outside the redirect sources. Exits 1 on any failure.

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = (process.argv[2] ?? process.env.SMOKE_BASE_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  '',
);

const LIVE = 200;
const REDIRECT = 308; // permanent, and its target must answer 200 (no chains, no 404s)
const BLOCKED = 404;
const OLD = 'old'; // 200, or 308 to a 200
/** 308 whose Location is exactly `target` (path plus optional #fragment), in one hop. */
const to = (target) => ({ to: target });

/**
 * One example path per public route of the original site, generated with
 *   git ls-tree -r --name-only old/main apps/web/app
 * (admin, auth, verify and api routes excluded; dynamic segments filled in).
 */
const OLD_ROUTES = [
  '/',
  '/about',
  '/action-circles',
  '/action-circles/example',
  '/action-circles/new',
  '/be-a-seva-mentor',
  '/be-a-sevapremi',
  '/be-a-sevapremi-saathi',
  '/categories/example',
  '/charter',
  '/cocreation-hub',
  '/coming-soon/learn-and-grow',
  '/coming-soon/polls',
  '/crisis',
  '/crisis/example',
  '/dashboard',
  '/dashboard/circles',
  '/dashboard/contributions',
  '/dashboard/endorsements',
  '/dashboard/invite',
  '/dashboard/rsvps',
  '/dashboard/settings',
  '/experts',
  '/explore',
  '/funding',
  '/help',
  '/help/example',
  '/help/feature-requests',
  '/help/feature-requests/example',
  '/help/feature-requests/new',
  '/help/glossary',
  '/inspiration',
  '/inspiration/example',
  '/inspiration/new',
  '/intro',
  '/join',
  '/kids-zero-mobile-phone',
  '/limit-reached',
  '/llms.txt',
  '/local-circles',
  '/local-circles/example',
  '/local-circles/new',
  '/localities',
  '/localities/example',
  '/locality-digest',
  '/locality-digest/unsubscribe',
  '/login',
  '/media',
  '/members',
  '/membership',
  '/membership/success',
  '/missions',
  '/missions/create',
  '/missions/example',
  '/missions/example/replicate',
  '/organizations',
  '/pledge',
  '/pratidnya',
  '/pratigna',
  '/pratigya',
  '/privacy',
  '/problem-categories',
  '/problems',
  '/problems/catalogue/example',
  '/problems/example',
  '/problems/new',
  '/providers',
  '/reset-password',
  '/saathi',
  '/saathi/apply',
  '/saathi/apply/success',
  '/saathi/dashboard',
  '/saathi/dashboard/example/certificate',
  '/saathi/dashboard/example/offer-letter',
  '/sahayog-bazaar',
  '/sahayog-bazaar/cart',
  '/sahayog-bazaar/example',
  '/sahayog-bazaar/kendra',
  '/sahayog-bazaar/kendra/orders',
  '/sahayog-bazaar/me',
  '/sahayog-bazaar/me/orders',
  '/sahayog-bazaar/me/orders/example',
  '/sahayog-bazaar/merchant',
  '/sahayog-bazaar/merchant/consignments',
  '/sahayog-bazaar/merchant/orders',
  '/sahayog-bazaar/sell',
  '/samaj-vikas',
  '/samaj-vikas/circles',
  '/samaj-vikas/circles/example',
  '/seva-yatra',
  '/smart-human',
  '/smart-manas',
  '/smart-manav',
  '/smart-manoos',
  '/sneh-milan',
  '/sneh-milan/example',
  '/sneh-milan/formats/potluck',
  '/solution-blueprints',
  '/solution-blueprints/example',
  '/solution-blueprints/example/edit',
  '/solution-blueprints/new',
  '/solution-blueprints/new/success',
  '/solution-blueprints/payouts',
  '/solution-experts',
  '/solution-experts/example',
  '/solution-innovators',
  '/solution-innovators/example',
  '/solution-marketplace',
  '/solution-marketplace/collections',
  '/solution-marketplace/collections/example',
  '/solution-marketplace/search',
  '/solvers',
  '/stakeholders',
  '/stakeholders/ngo',
  '/stakeholders/ngo/example',
  '/stories',
  '/stories/example',
  '/stories/new',
  '/tags',
  '/tags/example',
  '/terms',
  '/trending',
  '/u/example',
  '/u/example/edit',
  '/welcome',
  '/whats-new',
  // Old per-entity OG image routes
  '/api/og/category/example',
  '/api/og/locality/example',
  '/api/og/profile/example',
  '/api/og/stakeholder/ngo',
  '/api/og/tag/example',
  '/api/og/join',
  '/api/og/milan-event/example',
];

/** The 24 static feature pages (lib/features.ts) plus the merged Samaj Vikas page. */
const FEATURE_PAGES = [
  '/problems',
  '/problem-categories',
  '/tags',
  '/solution-marketplace',
  '/solution-blueprints',
  '/solution-experts',
  '/solution-innovators',
  '/experts',
  '/solvers',
  '/organizations',
  '/action-circles',
  '/local-circles',
  '/missions',
  '/localities',
  '/stories',
  '/sahayog-bazaar',
  '/crisis',
  '/members',
  '/help',
  '/membership',
  '/join',
  '/login',
  '/ideas',
  '/impact',
  '/samaj-vikas',
];

/** [path, expected] — expected is a status code, REDIRECT, OLD or to(target). */
const CHECKS = [
  ...OLD_ROUTES.map((path) => [path, OLD]),
  ...OLD_ROUTES.filter((p) => p !== '/' && !p.startsWith('/api/') && !p.includes('.')).map(
    (path) => [`/en${path}`, REDIRECT],
  ),
  // Lite-only pages
  ['/mission-to-movement', LIVE],
  ['/mission-to-movement/opengraph-image', LIVE],
  ['/en/mission-to-movement', to('/mission-to-movement')],
  ['/api/mission', BLOCKED],
  ['/api/mission/other', BLOCKED],
  ['/sneh-milan/formats/open-mic', LIVE],
  ['/stakeholders/csr', LIVE],
  ['/ecosystem', LIVE],
  ['/en/ecosystem', to('/ecosystem')],
  ...FEATURE_PAGES.map((path) => [path, LIVE]),
  // Feature redirects land on the final page in one hop; live base paths never loop.
  ['/problems/x', to('/problems')],
  ['/problems/x/y', to('/problems')],
  ['/coming-soon/problems', to('/problems')],
  ['/coming-soon/join', to('/join')],
  ['/coming-soon/polls', to('/explore')],
  ['/coming-soon/saathi', to('/be-a-sevapremi-saathi')],
  ['/coming-soon/idea-new', to('/ideas')],
  ['/coming-soon/impact', to('/impact')],
  ['/coming-soon/learn-and-grow', to('/samaj-vikas#learning-tracks')],
  ['/en/coming-soon/problems', to('/problems')],
  ['/inspiration/x', to('/stories')],
  ['/trending', to('/problems')],
  ['/mobile-mukti-under18', LIVE],
  ['/kids-zero-mobile-phone', to('/mobile-mukti-under18')],
  ['/en/kids-zero-mobile-phone', to('/mobile-mukti-under18')],
  ['/kids-zero-mobile-phone/opengraph-image', to('/mobile-mukti-under18/opengraph-image')],
  ['/smart-human/', to('/smart-human')],
  ['/api/og/stakeholder/no-such-kind', BLOCKED],
  ['/coming-soon', BLOCKED],
  ['/coming-soon/no-such-feature', BLOCKED],
  // Metadata + kept API
  ['/robots.txt', LIVE],
  ['/sitemap.xml', LIVE],
  ['/manifest.webmanifest', LIVE],
  ['/opengraph-image', LIVE],
  ['/mobile-mukti-under18/opengraph-image', LIVE],
  ['/api/health', LIVE],
  // Legacy aliases from the old next.config redirects
  ['/events', REDIRECT],
  ['/events/some-event', REDIRECT],
  ['/milan-events/some-event', REDIRECT],
  ['/seva-milan-meetup-events', REDIRECT],
  ['/circles', REDIRECT],
  ['/circles/some-circle', REDIRECT],
  ['/blueprints', REDIRECT],
  ['/blueprints/some-blueprint', REDIRECT],
  ['/solutions', REDIRECT],
  ['/solutions/some-solution', REDIRECT],
  ['/solution-blueprints/editorial-template-x', REDIRECT],
  ['/people', REDIRECT],
  ['/s', REDIRECT],
  ['/s/ngo', REDIRECT],
  ['/sevashop', REDIRECT],
  ['/sevashop/some-product', REDIRECT],
  ['/eco-bazaar', REDIRECT],
  ['/swa-vikas', REDIRECT],
  ['/swavikas', REDIRECT],
  ['/swavikas/some-circle', REDIRECT],
  ['/jeevan-shala', REDIRECT],
  ['/coming-soon/jeevan-shala', REDIRECT],
  ['/coming-soon/swa-vikas', REDIRECT],
  ['/coming-soon/seva-yatra', REDIRECT],
  ['/coming-soon/eco-bazaar', REDIRECT],
  ['/en/coming-soon/eco-bazaar', REDIRECT],
  // Blocked: admin/auth/api and scanner probes
  ['/admin', BLOCKED],
  ['/admin/inbox', BLOCKED],
  ['/en/admin', BLOCKED],
  ['/auth/callback', BLOCKED],
  ['/verify/saathi/SP-0001', BLOCKED],
  ['/api/waitlist', BLOCKED],
  ['/api/razorpay/webhook', BLOCKED],
  ['/api/geocode/search', BLOCKED],
  ['/api/revalidate', BLOCKED],
  ['/wp-login.php', BLOCKED],
  ['/wp-admin/', BLOCKED],
  ['/.env', BLOCKED],
  ['/.git/config', BLOCKED],
  ['/xmlrpc.php', BLOCKED],
  ['/index.php', BLOCKED],
  ['/phpmyadmin', BLOCKED],
  ['/no-such-page', BLOCKED],
];

/** The four Smart Human pages must list each other (and x-default) identically. */
const HREFLANG_GROUP = ['/smart-human', '/smart-manav', '/smart-manoos', '/smart-manas'];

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
  const isRedirect = res.status === 308;
  const ok =
    expected === OLD
      ? res.status === 200 || isRedirect
      : expected === REDIRECT || typeof expected === 'object'
        ? isRedirect
        : res.status === expected;
  if (!ok) errors.push(`${path}: expected ${JSON.stringify(expected)}, got ${res.status}`);
  if (isRedirect && typeof expected === 'object') {
    const target = new URL(res.headers.get('location') ?? '', base + path);
    const want = new URL(expected.to, base);
    if (target.pathname !== want.pathname || target.hash !== want.hash)
      errors.push(
        `${path}: redirects to ${target.pathname}${target.hash}, expected ${expected.to}`,
      );
  }

  if (res.headers.get('x-powered-by')) errors.push(`${path}: x-powered-by header present`);

  if (isRedirect) {
    const target = new URL(res.headers.get('location') ?? '', base + path);
    const hop = await fetch(base + target.pathname + target.search, { redirect: 'manual' });
    await hop.body?.cancel();
    if (hop.status !== 200) errors.push(`${path} → ${target.pathname}: got ${hop.status}`);
    else if (target.pathname === '/' && path !== '/en') errors.push(`${path}: redirects home`);
  }

  const isHtml = (res.headers.get('content-type') ?? '').includes('text/html');
  if (res.status === 200 && isHtml) {
    const html = await res.text();
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    if (!canonical) errors.push(`${path}: no canonical link`);
    else if (new URL(canonical, base).pathname !== path)
      errors.push(`${path}: canonical points at ${canonical}`);
    const noindex = /<meta[^>]+name="robots"[^>]+noindex/.test(html);
    if (!noindex && !html.includes('application/ld+json')) errors.push(`${path}: no JSON-LD`);
    if (!noindex && !/<meta[^>]+property="og:image"/.test(html))
      errors.push(`${path}: no og:image`);
    for (const m of html.matchAll(/\shref="(\/[^"#?]*)/g)) foundLinks.add(m[1]);
    for (const [name, valid] of Object.entries(REQUIRED_HEADERS)) {
      const value = res.headers.get(name);
      if (!value || !valid(value))
        errors.push(`${path}: bad ${name} header (${value ?? 'missing'})`);
    }
  } else {
    await res.body?.cancel();
  }
  return errors;
}

async function checkHreflang() {
  const errors = [];
  const maps = [];
  for (const path of HREFLANG_GROUP) {
    const html = await (await fetch(base + path)).text();
    const links = [...html.matchAll(/<link[^>]+rel="alternate"[^>]*>/g)].map((m) => m[0]);
    const map = Object.fromEntries(
      links
        .map((l) => [l.match(/hreflang="([^"]+)"/i)?.[1], l.match(/\shref="([^"]+)"/)?.[1]])
        .filter(([lang, href]) => lang && href)
        .map(([lang, href]) => [lang, new URL(href, base).pathname]),
    );
    maps.push(map);
    const targets = Object.values(map);
    for (const other of HREFLANG_GROUP)
      if (!targets.includes(other)) errors.push(`hreflang ${path}: missing ${other}`);
    if (!map['x-default']) errors.push(`hreflang ${path}: no x-default`);
  }
  const first = JSON.stringify(maps[0]);
  maps.forEach((m, i) => {
    if (JSON.stringify(m) !== first)
      errors.push(`hreflang ${HREFLANG_GROUP[i]}: differs from ${HREFLANG_GROUP[0]}`);
  });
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

/** Retired /coming-soon/ URLs may appear only as redirect sources and in this script. */
function checkNoComingSoonHrefs() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const web = join(root, 'apps', 'web');
  const allowed = new Set(['apps/web/next.config.ts', 'apps/web/lib/features.ts']);
  const errors = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', '.next', '.turbo'].includes(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|mjs|js|json|md)$/.test(entry.name)) {
        const rel = relative(root, full).replaceAll('\\', '/');
        if (!allowed.has(rel) && readFileSync(full, 'utf8').includes('/coming-soon/'))
          errors.push(`${rel}: still references /coming-soon/`);
      }
    }
  };
  walk(web);
  return errors;
}

const results = await Promise.all(CHECKS.map(check));
const failures = results.flat();
const links = await checkLinks();
failures.push(...links.errors);
const sitemap = await checkSitemap();
failures.push(...sitemap.errors);
failures.push(...(await checkHreflang()));
failures.push(...checkNoComingSoonHrefs());

if (failures.length) {
  console.error(`✗ smoke failed against ${base} (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(
  `✓ smoke passed: ${CHECKS.length} paths + ${sitemap.count} sitemap URLs + ${links.count} internal links on ${base}`,
);
