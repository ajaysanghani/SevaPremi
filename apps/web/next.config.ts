import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// 'unsafe-eval' is only needed in dev (React Fast Refresh / DevTools). Dropping it
// in production removes an XSS amplifier — Next, PostHog and the app run without it.
const isDev = process.env.NODE_ENV !== 'production';

const csp = [
  "default-src 'self'",
  // Razorpay Checkout (Sahayog Bazaar + membership) loads checkout.razorpay.com.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://*.i.posthog.com https://app.posthog.com https://checkout.razorpay.com https://*.razorpay.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://images.sevapremi.com https://lh3.googleusercontent.com https://picsum.photos https://fastly.picsum.photos https://*.razorpay.com",
  "font-src 'self' data:",
  // Supabase REST + Realtime (wss) + PostHog ingest + Razorpay API/analytics.
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.i.posthog.com https://app.posthog.com https://*.razorpay.com https://lumberjack.razorpay.com",
  // Razorpay opens its payment + 3DS/OTP flow in an iframe.
  "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.razorpay.com",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Workspace packages use TS ESM `.js` extension imports.
  // transpilePackages: bundle from source (not as external).
  // webpack extensionAlias: when webpack sees `.js`, also try `.ts`/`.tsx`.
  // Both are required — transpilePackages alone does not remap extensions.
  transpilePackages: ['@sevapremi/db', '@sevapremi/ai'],
  webpack(config) {
    if (config.resolve) {
      config.resolve.extensionAlias = {
        '.js': ['.ts', '.tsx', '.js'],
        '.mjs': ['.mts', '.mjs'],
      };
    }
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'images.sevapremi.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'fastly.picsum.photos' },
    ],
  },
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
      // and the older /eco-bazaar aliases point straight at the new slug. The admin
      // tree (/sevashop/... incl. /admin/sevashop) is covered by the :path* rule.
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
      // Admin tree (/admin/sevashop/...) — separate rule since /sevashop/:path*
      // does not match the /admin prefix.
      {
        source: '/admin/sevashop/:path*',
        destination: '/admin/sahayog-bazaar/:path*',
        permanent: true,
      },
      { source: '/admin/sevashop', destination: '/admin/sahayog-bazaar', permanent: true },
      {
        source: '/:locale(en)/admin/sevashop/:path*',
        destination: '/:locale/admin/sahayog-bazaar/:path*',
        permanent: true,
      },
      {
        source: '/:locale(en)/admin/sevashop',
        destination: '/:locale/admin/sahayog-bazaar',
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
    ];
  },
};

export default withNextIntl(nextConfig);
