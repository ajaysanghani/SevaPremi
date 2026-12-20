import { FEATURES } from './features';
import { SNEH_MILAN_FORMATS } from './sneh-milan';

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

const CORE_PAGES: LivePage[] = [
  {
    path: '/',
    title: 'SevaPremi',
    description:
      'Home — Mission to Movement, the Smart Human talk and the Mobile Mukti Under 18 campaign.',
    indexed: true,
    priority: 1,
  },
  {
    path: '/mission-to-movement',
    title: 'Mission to Movement',
    description:
      'A practical framework for turning an idea into a mission people join: seven foundations, four stages and a ₹99 workbook.',
    indexed: true,
    priority: 0.9,
  },
  {
    path: '/smart-human',
    title: 'Smart Human (English)',
    description:
      'Pocket Superpower for adults — a free talk on taking your attention back from the phone.',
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
    path: '/mobile-mukti-under18',
    title: 'Mobile Mukti Under 18',
    description:
      'A campaign for parents, schools and communities to keep young children phone-free.',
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
  {
    path: '/ecosystem',
    title: 'The SaSarjan Ecosystem',
    description:
      'The seven SaSarjan initiatives, SevaPremi among them, and how they work together.',
    indexed: true,
    priority: 0.5,
  },
  { path: '/privacy', title: 'Privacy', description: 'Privacy policy.', indexed: false },
  { path: '/terms', title: 'Terms', description: 'Terms of use.', indexed: false },
];

/** Stakeholder one-pagers at /stakeholders/<slug>; label is the audience name. */
const STAKEHOLDER_KINDS: [slug: string, label: string][] = [
  ['ngo', 'NGOs & Nonprofits'],
  ['donor', 'Donors & Funders'],
  ['csr', 'CSR & Companies'],
  ['volunteer', 'Volunteers & Citizens'],
  ['expert', 'Domain Experts'],
  ['government', 'Government & Local Bodies'],
  ['leader', 'Changemakers & SevaLeaders'],
  ['college', 'Schools & Colleges'],
  ['student', 'Students & Interns'],
  ['mentor', 'Mentors'],
  ['saathi', 'SevaSaathi Field Operators'],
  ['rwa', 'RWAs & Community Groups'],
  ['business', 'Local Businesses & Artisans'],
  ['ecomerchant', 'Eco-Merchants & Green Producers'],
  ['media', 'Media & Journalists'],
  ['investor', 'Social-Impact Investors'],
  ['diaspora', 'NRIs & Diaspora'],
];

const PART_2_PAGES: LivePage[] = [
  {
    path: '/charter',
    title: 'The SevaPremi Charter',
    description: 'The principles SevaPremi members, mentors and fellows commit to.',
    indexed: true,
    priority: 0.7,
  },
  {
    path: '/pledge',
    title: 'The 10-Person Pledge (English)',
    description:
      'Take the pledge and invite nine people to take their attention back from the phone.',
    indexed: true,
    priority: 0.7,
  },
  {
    path: '/pratigya',
    title: 'The 10-Person Pledge (Hindi)',
    description: 'The 10-Person Pledge in Hindi.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/pratidnya',
    title: 'The 10-Person Pledge (Marathi)',
    description: 'The 10-Person Pledge in Marathi.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/pratigna',
    title: 'The 10-Person Pledge (Gujarati)',
    description: 'The 10-Person Pledge in Gujarati.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/stakeholders',
    title: 'Find your role on SevaPremi',
    description:
      'NGOs, donors, companies, volunteers, experts, government, students and more — how each participates.',
    indexed: true,
    priority: 0.7,
  },
  ...STAKEHOLDER_KINDS.map(([slug, label]) => ({
    path: `/stakeholders/${slug}`,
    title: `SevaPremi for ${label}`,
    description: `How ${label} participate in and benefit from SevaPremi.`,
    indexed: true,
    priority: 0.5,
  })),
  {
    path: '/be-a-sevapremi',
    title: 'Be a SevaPremi',
    description: 'Ways to take part in SevaPremi as a member of your community.',
    indexed: true,
    priority: 0.7,
  },
  {
    path: '/be-a-sevapremi-saathi',
    title: 'SevaPremi Saathi Fellowship',
    description: 'A 500-hour community-leadership fellowship for field operators.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/be-a-seva-mentor',
    title: 'Become a SevaMentor',
    description: 'Guide the next generation of community leaders as a SevaMentor.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/cocreation-hub',
    title: 'Start a CoCreation Hub',
    description:
      'Bring students, employees, experts and communities together to solve local problems.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/explore',
    title: 'Explore SevaPremi',
    description: 'Every SevaPremi module in one map, with all stakeholder types.',
    indexed: true,
    priority: 0.6,
  },
  {
    path: '/sneh-milan',
    title: 'Sneh Milan',
    description: 'Open neighbourhood gatherings — potlucks, reading circles, open mics and more.',
    indexed: true,
    priority: 0.6,
  },
  ...SNEH_MILAN_FORMATS.map((f) => ({
    path: `/sneh-milan/formats/${f.slug}`,
    title: `${f.name} · Sneh Milan`,
    description: `${f.tagline}.`,
    indexed: true,
    priority: 0.4,
  })),
  {
    path: '/samaj-vikas',
    title: 'Samaj Vikas',
    description:
      'Life-skills programmes on healthy food, parenting, mental well-being, civic leadership and money, plus learning tracks: 200 topics across 10 areas.',
    indexed: true,
    priority: 0.5,
  },
  {
    path: '/seva-yatra',
    title: 'Seva Yatra',
    description:
      'A preview of the SevaYatra categories — volunteer travel, rural immersions, fellowships, learning journeys and more.',
    indexed: true,
    priority: 0.5,
  },
  // Placeholders with no real content yet: reachable, kept out of the index.
  { path: '/funding', title: 'Funding', description: 'Funding.', indexed: false },
  { path: '/media', title: 'Media', description: 'Media.', indexed: false },
  { path: '/whats-new', title: "What's New", description: "What's new.", indexed: false },
  { path: '/intro', title: 'Introduction', description: 'A guided introduction.', indexed: false },
];

/** Static explainer pages for the platform's dynamic features (lib/features.ts). */
const FEATURE_PAGES: LivePage[] = FEATURES.map((f) => ({
  path: f.path,
  title: f.title,
  description: f.summary,
  indexed: f.indexed,
  priority: 0.6,
}));

export const LIVE_PAGES: LivePage[] = [...CORE_PAGES, ...PART_2_PAGES, ...FEATURE_PAGES];

/** Root-level metadata routes Next serves without a file extension. */
const METADATA_ROUTES = new Set(['/icon', '/apple-icon', '/opengraph-image', '/twitter-image']);

/** Served from app/ root — must bypass locale rewriting. */
export function isRootMetadataPath(pathname: string): boolean {
  return METADATA_ROUTES.has(pathname);
}

const ALLOWED_SEGMENTS = new Set(LIVE_PAGES.map((p) => p.path.split('/')[1]).filter(Boolean));

/** `bare` is a pathname with any locale prefix already stripped. */
export function isAllowedPath(bare: string): boolean {
  if (bare === '/') return true;
  return ALLOWED_SEGMENTS.has(bare.split('/')[1] ?? '');
}

const KEPT_API = /^\/api\/((og|health)(\/|$)|mission\/(submit|order|verify|webhook|download)$)/;

const BLOCKED = [
  /^\/(admin|auth|verify)(\/|$)/i,
  /^\/wp[-_]/i,
  /^\/xmlrpc/i,
  /^\/(cgi-bin|phpmyadmin|pma|myadmin|server-status|vendor|owa|boaform|actuator|HNAP1)(\/|$)/i,
  /(^|\/)\.(env|git|svn|hg|aws|ssh|docker|vscode|idea|DS_Store|htaccess|htpasswd)/i,
  /\.(php\d?|asp|aspx|jsp|cgi|pl|sql|bak|old|swp|ini|conf|log|yml|yaml|sh)$/i,
];

/** Admin/auth/API (except og, health and the mission endpoints) and common scanner probes. */
export function isBlockedPath(bare: string): boolean {
  if (bare.startsWith('/api/') || bare === '/api') return !KEPT_API.test(bare);
  return BLOCKED.some((re) => re.test(bare));
}
