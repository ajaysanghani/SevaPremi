import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// 'unsafe-eval' is only needed in dev (React Fast Refresh). 'unsafe-inline' stays
// for scripts because Next's inline bootstrap scripts carry no nonce on static pages.
const isDev = process.env.NODE_ENV !== 'production';

// PostHog ingest + asset hosts (us.i.posthog.com, us-assets.i.posthog.com, …).
const POSTHOG = 'https://*.posthog.com';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} ${POSTHOG}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // next/font self-hosts every font under /_next/static.
  "font-src 'self' data:",
  `connect-src 'self' ${POSTHOG}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

/**
 * Old public routes with no DB-free page yet. Temporary (307) to home so no
 * real old URL 404s; Part 3 swaps these for permanent redirects to concept pages.
 */
const PARKED_ROUTES = [
  'action-circles',
  'actions',
  'archive',
  'be-a-sevapremi-saathi',
  'categories',
  'cocreation-hub',
  'crisis',
  'dashboard',
  'experts',
  'explore',
  'help',
  'inspiration',
  'intro',
  'join',
  'limit-reached',
  'local-circles',
  'localities',
  'locality-digest',
  'login',
  'members',
  'membership',
  'missions',
  'organizations',
  'problem-categories',
  'problems',
  'providers',
  'reset-password',
  'saathi',
  'sahayog-bazaar',
  'solution-blueprints',
  'solution-experts',
  'solution-innovators',
  'solution-marketplace',
  'sneh-milan',
  'solvers',
  'stories',
  'tags',
  'trending',
  'u',
  'welcome',
];

/** Dynamic children of kept pages whose detail view needed the DB. */
const PARKED_DETAIL_ROUTES = ['/samaj-vikas/circles/:path*', '/stakeholders/:kind/:slug'];

const parkedRedirects = [
  ...PARKED_ROUTES.map((r) => `/${r}/:path*`),
  ...PARKED_DETAIL_ROUTES,
].flatMap((source) => [
  { source, destination: '/', permanent: false },
  { source: `/en${source}`, destination: '/', permanent: false },
]);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // middleware.ts strips trailing slashes after blocking probe paths.
  skipTrailingSlashRedirect: true,
  typedRoutes: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      // Sneh Milan (was SevaMilan, P4.8 rebrand). /seva-milan-meetup-events →
      // /sneh-milan, plus the older /events and /milan-events aliases point
      // straight at the new slug to avoid redirect chains. All 301 / permanent.
      {
        source: '/seva-milan-meetup-events',
        destination: '/sneh-milan',
        permanent: true,
      },
      {
        source: '/seva-milan-meetup-events/:path*',
        destination: '/sneh-milan/:path*',
        permanent: true,
      },
      {
        source: '/:locale(en)/seva-milan-meetup-events',
        destination: '/:locale/sneh-milan',
        permanent: true,
      },
      {
        source: '/:locale(en)/seva-milan-meetup-events/:path*',
        destination: '/:locale/sneh-milan/:path*',
        permanent: true,
      },
      // /events → /sneh-milan (rebrand, P2.21 → P4.8).
      { source: '/events', destination: '/sneh-milan', permanent: true },
      { source: '/events/:slug', destination: '/sneh-milan/:slug', permanent: true },
      {
        source: '/:locale(en)/events',
        destination: '/:locale/sneh-milan',
        permanent: true,
      },
      {
        source: '/:locale(en)/events/:slug',
        destination: '/:locale/sneh-milan/:slug',
        permanent: true,
      },
      // /milan-events → /sneh-milan (rename). Keep old links alive.
      { source: '/milan-events', destination: '/sneh-milan', permanent: true },
      {
        source: '/milan-events/:slug',
        destination: '/sneh-milan/:slug',
        permanent: true,
      },
      {
        source: '/:locale(en)/milan-events',
        destination: '/:locale/sneh-milan',
        permanent: true,
      },
      {
        source: '/:locale(en)/milan-events/:slug',
        destination: '/:locale/sneh-milan/:slug',
        permanent: true,
      },
      // /circles → /action-circles (P3.3 Slice 0 route rename). Both
      // locale-prefixed and unprefixed paths covered. 301 / permanent so
      // search engines update and old shared links keep working.
      { source: '/circles', destination: '/action-circles', permanent: true },
      { source: '/circles/:slug', destination: '/action-circles/:slug', permanent: true },
      {
        source: '/:locale(en)/circles',
        destination: '/:locale/action-circles',
        permanent: true,
      },
      {
        source: '/:locale(en)/circles/:slug',
        destination: '/:locale/action-circles/:slug',
        permanent: true,
      },
      // /s/<type> → /stakeholders/<type> (P3.8.1 route rename — the stakeholder
      // one-pagers moved under the /stakeholders section). Keeps the just-shipped
      // /s links alive. 301 / permanent so search engines update.
      { source: '/s', destination: '/stakeholders', permanent: true },
      { source: '/s/:slug', destination: '/stakeholders/:slug', permanent: true },
      {
        source: '/:locale(en)/s',
        destination: '/:locale/stakeholders',
        permanent: true,
      },
      {
        source: '/:locale(en)/s/:slug',
        destination: '/:locale/stakeholders/:slug',
        permanent: true,
      },
      // /blueprints → /solution-marketplace (umbrella) and /blueprints/<rest> →
      // /solution-blueprints/<rest> (gallery / detail / new / payouts) — P3.13
      // Solution Marketplace IA rename (ADR 015). The bare directory now lands on
      // the marketplace umbrella; deep links keep their destination under the
      // renamed gallery. The exact /blueprints rule precedes the :path* rule so the
      // umbrella wins for the bare path. 301 / permanent so search engines update
      // and externally-promoted sevapremi.com/blueprints links keep working.
      { source: '/blueprints', destination: '/solution-marketplace', permanent: true },
      { source: '/blueprints/:path*', destination: '/solution-blueprints/:path*', permanent: true },
      {
        source: '/:locale(en)/blueprints',
        destination: '/:locale/solution-marketplace',
        permanent: true,
      },
      {
        source: '/:locale(en)/blueprints/:path*',
        destination: '/:locale/solution-blueprints/:path*',
        permanent: true,
      },
      // /solutions → new scheme (P3.12 rename, now superseded by P3.13). Point
      // straight at the renamed routes to avoid a /solutions → /blueprints →
      // /solution-* redirect chain. 301 / permanent.
      { source: '/solutions', destination: '/solution-marketplace', permanent: true },
      { source: '/solutions/:path*', destination: '/solution-blueprints/:path*', permanent: true },
      {
        source: '/:locale(en)/solutions',
        destination: '/:locale/solution-marketplace',
        permanent: true,
      },
      {
        source: '/:locale(en)/solutions/:path*',
        destination: '/:locale/solution-blueprints/:path*',
        permanent: true,
      },
      // editorial-template-* blueprint slugs → clean slugs (P4.15 rename; the
      // DB rows were renamed by 20260719000001). Single-segment :slug is enough
      // — only detail pages ever carried the prefix. 308 / permanent.
      {
        source: '/solution-blueprints/editorial-template-:slug',
        destination: '/solution-blueprints/:slug',
        permanent: true,
      },
      {
        source: '/:locale(en)/solution-blueprints/editorial-template-:slug',
        destination: '/:locale/solution-blueprints/:slug',
        permanent: true,
      },
      // /people → /members (P3.1 rename). Both locale-prefixed and unprefixed
      // paths covered. 301 / permanent so search engines update and old shared
      // links keep working.
      { source: '/people', destination: '/members', permanent: true },
      {
        source: '/:locale(en)/people',
        destination: '/:locale/members',
        permanent: true,
      },
      // Samaj Vikas (was SwaVikas, P4.8 rebrand). Two old route trees consolidate:
      // /swa-vikas (learning catalog) → /samaj-vikas, /swavikas (practice circles)
      // → /samaj-vikas/circles. All 301 / permanent.
      { source: '/swa-vikas', destination: '/samaj-vikas', permanent: true },
      {
        source: '/:locale(en)/swa-vikas',
        destination: '/:locale/samaj-vikas',
        permanent: true,
      },
      { source: '/swavikas', destination: '/samaj-vikas/circles', permanent: true },
      { source: '/swavikas/:slug', destination: '/samaj-vikas/circles/:slug', permanent: true },
      {
        source: '/:locale(en)/swavikas',
        destination: '/:locale/samaj-vikas/circles',
        permanent: true,
      },
      {
        source: '/:locale(en)/swavikas/:slug',
        destination: '/:locale/samaj-vikas/circles/:slug',
        permanent: true,
      },
      // /jeevan-shala → /samaj-vikas (rebrand). Keep old links alive.
      { source: '/jeevan-shala', destination: '/samaj-vikas', permanent: true },
      { source: '/:locale(en)/jeevan-shala', destination: '/:locale/samaj-vikas', permanent: true },
      // /coming-soon/jeevan-shala → /samaj-vikas (old coming-soon slug + rebrand).
      { source: '/coming-soon/jeevan-shala', destination: '/samaj-vikas', permanent: true },
      {
        source: '/:locale(en)/coming-soon/jeevan-shala',
        destination: '/:locale/samaj-vikas',
        permanent: true,
      },
      // Sahayog Bazaar (was SevaShop, P4.8 rebrand). /sevashop → /sahayog-bazaar,
      // and the older /eco-bazaar aliases point straight at the new slug. 
      // All 301 / permanent.
      { source: '/sevashop', destination: '/sahayog-bazaar', permanent: true },
      { source: '/sevashop/:path*', destination: '/sahayog-bazaar/:path*', permanent: true },
      {
        source: '/:locale(en)/sevashop',
        destination: '/:locale/sahayog-bazaar',
        permanent: true,
      },
      {
        source: '/:locale(en)/sevashop/:path*',
        destination: '/:locale/sahayog-bazaar/:path*',
        permanent: true,
      },
      // coming-soon/* → top-level (drop the coming-soon prefix).
      { source: '/coming-soon/seva-yatra', destination: '/seva-yatra', permanent: true },
      { source: '/coming-soon/eco-bazaar', destination: '/sahayog-bazaar', permanent: true },
      { source: '/coming-soon/swa-vikas', destination: '/samaj-vikas', permanent: true },
      {
        source: '/:locale(en)/coming-soon/seva-yatra',
        destination: '/:locale/seva-yatra',
        permanent: true,
      },
      {
        source: '/:locale(en)/coming-soon/eco-bazaar',
        destination: '/:locale/sahayog-bazaar',
        permanent: true,
      },
      // /eco-bazaar → /sahayog-bazaar (EcoBazaar→SevaShop→Sahayog Bazaar). Keep old links alive.
      { source: '/eco-bazaar', destination: '/sahayog-bazaar', permanent: true },
      {
        source: '/:locale(en)/eco-bazaar',
        destination: '/:locale/sahayog-bazaar',
        permanent: true,
      },
      {
        source: '/:locale(en)/coming-soon/swa-vikas',
        destination: '/:locale/samaj-vikas',
        permanent: true,
      },
      ...parkedRedirects,
    ];
  },
};

export default withNextIntl(nextConfig);
