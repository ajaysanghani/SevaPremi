import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { featureRedirects } from './lib/features';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// 'unsafe-eval' is only needed in dev (React Fast Refresh). 'unsafe-inline' stays
// for scripts because Next's inline bootstrap scripts carry no nonce on static pages.
const isDev = process.env.NODE_ENV !== 'production';

// PostHog ingest + asset hosts (us.i.posthog.com, us-assets.i.posthog.com, …).
const POSTHOG = 'https://*.posthog.com';

// Razorpay Standard Checkout on /mission-to-movement. Site-wide because a client-side
// navigation keeps the first page's policy.
const RAZORPAY = 'https://checkout.razorpay.com https://api.razorpay.com';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} ${POSTHOG} https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // next/font self-hosts every font under /_next/static.
  "font-src 'self' data:",
  `connect-src 'self' ${POSTHOG} ${RAZORPAY} https://lumberjack.razorpay.com`,
  `frame-src ${RAZORPAY}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://api.razorpay.com",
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
    value:
      'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com"), usb=(), interest-cohort=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

/**
 * Renamed or retired old URLs whose closest page is live. Each source also gets
 * an `/en`-prefixed twin. Destinations are final pages — no redirect chains.
 */
const LEGACY_TO_LIVE: [source: string, destination: string][] = [
  // Sneh Milan (was SevaMilan / events / milan-events). Event detail pages needed the DB.
  ['/seva-milan-meetup-events/:path*', '/sneh-milan'],
  ['/events/:path*', '/sneh-milan'],
  ['/milan-events/:path*', '/sneh-milan'],
  ['/sneh-milan/:slug', '/sneh-milan'],
  // /s/<kind> → /stakeholders/<kind> (P3.8.1 rename).
  ['/s', '/stakeholders'],
  ['/s/:kind', '/stakeholders/:kind'],
  // Organisation profiles under a stakeholder kind needed the DB.
  ['/stakeholders/:kind/:slug', '/stakeholders/:kind'],
  // Samaj Vikas (was SwaVikas / Jeevan Shala). Practice circles needed the DB.
  ['/swa-vikas', '/samaj-vikas'],
  ['/swavikas/:path*', '/samaj-vikas'],
  ['/jeevan-shala', '/samaj-vikas'],
  ['/samaj-vikas/circles/:path*', '/samaj-vikas'],
  // Old coming-soon slugs that now have their own top-level page.
  ['/coming-soon/jeevan-shala', '/samaj-vikas'],
  ['/coming-soon/swa-vikas', '/samaj-vikas'],
  ['/coming-soon/seva-yatra', '/seva-yatra'],
  // Kids Zero Mobile Phone renamed to Mobile Mukti Under 18 (sub-paths cover the OG image).
  ['/kids-zero-mobile-phone', '/mobile-mukti-under18'],
  ['/kids-zero-mobile-phone/:path+', '/mobile-mukti-under18/:path+'],
  // Retired per-entity OG images: fall back to the site card.
  ['/api/og/join', '/opengraph-image'],
  ['/api/og/milan-event/:slug', '/opengraph-image'],
  ['/api/og/category/:slug', '/opengraph-image'],
  ['/api/og/locality/:slug', '/opengraph-image'],
  ['/api/og/profile/:slug', '/opengraph-image'],
  ['/api/og/tag/:slug', '/opengraph-image'],
];

const legacyRedirects = LEGACY_TO_LIVE.flatMap(([source, destination]) => [
  { source, destination, permanent: true },
  ...(source.startsWith('/api/') ? [] : [{ source: `/en${source}`, destination, permanent: true }]),
]);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // middleware.ts strips trailing slashes after blocking probe paths.
  skipTrailingSlashRedirect: true,
  typedRoutes: true,
  images: {
    // Only local images are optimised; cap the variants a caller can request.
    formats: ['image/webp'],
    qualities: [75],
    deviceSizes: [360, 640, 828, 1080, 1200, 1920],
    minimumCacheTTL: 2678400,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    // All 308. Old dynamic-feature routes and /coming-soon/* land on their feature page (lib/features.ts).
    return [...legacyRedirects, ...featureRedirects()];
  },
};

export default withNextIntl(nextConfig);
