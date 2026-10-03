/**
 * Single source of truth for which public URLs the lite site serves.
 * Drives the middleware allowlist, sitemap.xml and llms.txt.
 */

export type LivePage = {
  path: string;
  title: string;
  description: string;
  /** Listed in sitemap.xml + llms.txt. False for noindex pages. */
  indexed: boolean;
  priority?: number;
};

export const LIVE_PAGES: LivePage[] = [
  {
    path: '/',
    title: 'SevaPremi',
    description: 'Home — the Smart Human talk and the Zero Mobile Phone for Kids campaign.',
    indexed: true,
    priority: 1,
  },
  {
    path: '/smart-human',
    title: 'Smart Human (English)',
    description: 'Pocket Superpower for adults — a free talk on taking your attention back from the phone.',
    indexed: true,
    priority: 0.9,
  },
  {
    path: '/smart-manav',
    title: 'Smart Human (Hindi)',
    description: 'The Smart Human talk in Hindi.',
    indexed: true,
    priority: 0.8,
  },
  {
    path: '/smart-manoos',
    title: 'Smart Human (Marathi)',
    description: 'The Smart Human talk in Marathi.',
    indexed: true,
    priority: 0.8,
  },
  {
    path: '/smart-manas',
    title: 'Smart Human (Gujarati)',
    description: 'The Smart Human talk in Gujarati.',
    indexed: true,
    priority: 0.8,
  },
  {
    path: '/kids-zero-mobile-phone',
    title: 'Zero Mobile Phone for Kids',
    description: 'A campaign for parents, schools and communities to keep young children phone-free.',
    indexed: true,
    priority: 0.9,
  },
  {
    path: '/about',
    title: 'About SevaPremi',
    description: 'What SevaPremi is and how to reach the team.',
    indexed: true,
    priority: 0.5,
  },
  { path: '/privacy', title: 'Privacy', description: 'Privacy policy.', indexed: false },
  { path: '/terms', title: 'Terms', description: 'Terms of use.', indexed: false },
];

/**
 * Route segments that pass the middleware but are not (yet) in the sitemap —
 * the Part 2 brand pages that build without a database, kept as-is until they
 * are reviewed.
 */
const EXTRA_ALLOWED_SEGMENTS = [
  'charter',
  'pledge',
  'pratigya',
  'pratidnya',
  'pratigna',
  'stakeholders',
  'be-a-sevapremi',
  'be-a-seva-mentor',
  'seva-yatra',
  'samaj-vikas',
  'funding',
  'media',
  'whats-new',
  'coming-soon',
];

/** Root-level metadata routes Next serves without a file extension. */
const METADATA_ROUTES = new Set(['/icon', '/apple-icon', '/opengraph-image', '/twitter-image']);

/** Served from app/ root — must bypass locale rewriting. */
export function isRootMetadataPath(pathname: string): boolean {
  return METADATA_ROUTES.has(pathname);
}

const ALLOWED_SEGMENTS = new Set([
  ...LIVE_PAGES.map((p) => p.path.split('/')[1]).filter(Boolean),
  ...EXTRA_ALLOWED_SEGMENTS,
]);

/** `bare` is a pathname with any locale prefix already stripped. */
export function isAllowedPath(bare: string): boolean {
  if (bare === '/') return true;
  return ALLOWED_SEGMENTS.has(bare.split('/')[1] ?? '');
}

const KEPT_API = /^\/api\/(og|health)(\/|$)/;

const BLOCKED = [
  /^\/(admin|auth|verify)(\/|$)/i,
  /^\/wp[-_]/i,
  /^\/xmlrpc/i,
  /^\/(cgi-bin|phpmyadmin|pma|myadmin|server-status|vendor|owa|boaform|actuator|HNAP1)(\/|$)/i,
  /(^|\/)\.(env|git|svn|hg|aws|ssh|docker|vscode|idea|DS_Store|htaccess|htpasswd)/i,
  /\.(php\d?|asp|aspx|jsp|cgi|pl|sql|bak|old|swp|ini|conf|log|yml|yaml|sh)$/i,
];

/** Admin/auth/API (except og + health) and common scanner probes. */
export function isBlockedPath(bare: string): boolean {
  if (bare.startsWith('/api/') || bare === '/api') return !KEPT_API.test(bare);
  return BLOCKED.some((re) => re.test(bare));
}
