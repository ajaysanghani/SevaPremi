import type { PersonaKey } from '@sevapremi/validators';

/**
 * The dynamic features of the full SevaPremi platform. Each one has a static
 * explainer page at `path` today; its old dynamic routes and its retired
 * `/coming-soon/<key>` URL 308 there. To bring one back, follow
 * docs/reactivation.md and flip `status` to `live`: the dynamic route replaces
 * the static page and the `oldRoutes` redirects drop out.
 *
 * Imported by next.config.ts — keep this file free of `@/` aliases and runtime imports.
 */

export type FeatureStatus = 'concept' | 'live';

export type Feature = {
  /** The retired `/coming-soon/<key>` slug; also the key in docs/reactivation.md. */
  key: string;
  /** The live page for this feature. */
  path: string;
  title: string;
  summary: string;
  personas: readonly PersonaKey[];
  status: FeatureStatus;
  /** Listed in sitemap.xml + llms.txt. */
  indexed: boolean;
  /**
   * Next.js redirect `source` patterns from the old site (un-prefixed). Use
   * `:path+` under `path` itself so the page never redirects to itself.
   */
  oldRoutes: string[];
};

const ALL: readonly PersonaKey[] = [
  'sevapremi',
  'leader',
  'expert',
  'influencer',
  'innovator',
  'donor',
  'connector',
];

export const PERSONA_LABELS: Record<PersonaKey, string> = {
  sevapremi: 'Citizens and members',
  leader: 'Community leaders',
  expert: 'Subject experts',
  influencer: 'Influencers and media',
  innovator: 'Innovators and ventures',
  donor: 'Donors and funders',
  connector: 'Connectors',
};

// Order matters: Next.js uses the first matching redirect.
export const FEATURES: Feature[] = [
  {
    key: 'problems',
    path: '/problems',
    title: 'Problem Directory',
    summary:
      'How SevaPremi will name every local problem once and track it until it is solved, and how to report one on WhatsApp today.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/problems/:path+', '/trending'],
  },
  {
    key: 'categories',
    path: '/problem-categories',
    title: 'Problem Categories',
    summary:
      'Ten kinds of civic problem, from water and waste to digital well-being, with their sub-categories and the solvers who usually fix them.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/categories/:path*'],
  },
  {
    key: 'tags',
    path: '/tags',
    title: 'Tags',
    summary:
      'Themes that cut across every problem category: seasons, people, places and approaches such as #monsoon, #seniors, #schools and #low-cost.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/tags/:path+'],
  },
  {
    key: 'solution-marketplace',
    path: '/solution-marketplace',
    title: 'Solution Marketplace',
    summary:
      'The hub for proven civic fixes: browse blueprints by problem, compare them, find an expert to review one and back the innovators behind them.',
    personas: ['sevapremi', 'leader', 'expert', 'innovator', 'influencer'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/solution-marketplace/:path+', '/blueprints', '/solutions'],
  },
  {
    key: 'solution-blueprints',
    path: '/solution-blueprints',
    title: 'Solution Blueprints',
    summary:
      'What a Solution Blueprint is: a reviewed recipe for a civic fix, with steps, cost, time, people, pitfalls and proof. Submit one by email.',
    personas: ['sevapremi', 'leader', 'expert', 'influencer'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/solution-blueprints/:path+', '/blueprints/:path+', '/solutions/:path+'],
  },
  {
    key: 'solution-experts',
    path: '/solution-experts',
    title: 'Solution Experts',
    summary:
      'The reviewers who check that a Solution Blueprint will work in a new locality, and advise the Action Circles applying it.',
    personas: ['sevapremi', 'leader', 'expert', 'influencer'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/solution-experts/:path+'],
  },
  {
    key: 'solution-innovators',
    path: '/solution-innovators',
    title: 'Solution Innovators',
    summary:
      'The ventures and tools that make civic fixes cheaper and faster, who qualifies, and the no-sales-pitch rule.',
    personas: ['sevapremi', 'leader', 'innovator', 'donor'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/solution-innovators/:path+'],
  },
  {
    key: 'experts',
    path: '/experts',
    title: 'Subject Experts',
    summary:
      'Engineers, doctors, teachers, lawyers and other specialists: the domains SevaPremi needs and four ways to turn your expertise into local action.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/experts/:path+'],
  },
  {
    key: 'solvers',
    path: '/solvers',
    title: 'Solvers',
    summary:
      'The 13 kinds of solver on SevaPremi, from individuals and RWAs to NGOs, government and media, and how each one helps fix a local problem.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/solvers/:path+', '/providers/:path*'],
  },
  {
    key: 'organizations',
    path: '/organizations',
    title: 'Organizations',
    summary:
      'How NGOs, schools, clubs and public bodies will get a free, verified profile on SevaPremi, and how to become a pilot organisation today.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/organizations/:path+'],
  },
  {
    key: 'action-circles',
    path: '/action-circles',
    title: 'Action Circles',
    summary:
      'Small teams of 5 to 15 people who apply one Solution Blueprint in one locality: roles, milestones and what "done" means.',
    personas: ['sevapremi', 'leader', 'expert', 'connector'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/action-circles/:path+', '/circles/:path*'],
  },
  {
    key: 'local-circles',
    path: '/local-circles',
    title: 'Local Circles',
    summary:
      'Interest and meetup circles near you: readers, walkers, cooks and meditators, and how they grow into civic action.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/local-circles/:path+'],
  },
  {
    key: 'missions',
    path: '/missions',
    title: 'Missions',
    summary:
      'When one locality’s fix should become every locality’s fix: how missions scale a proven blueprint, starting with Zero Mobile Phone for Kids.',
    personas: ['sevapremi', 'leader', 'expert', 'connector'],
    status: 'concept',
    indexed: true,
    oldRoutes: ['/missions/:path+'],
  },
  {
    key: 'localities',
    path: '/localities',
    title: 'Localities',
    summary:
      'SevaPremi one locality at a time: all 28 states and 8 union territories, the free weekly Locality Digest, and how to bring SevaPremi to your ward.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/localities/:path+', '/locality-digest/:path*'],
  },
  {
    key: 'stories',
    path: '/stories',
    title: 'Impact Stories',
    summary:
      'What worked, what stalled and what the next locality should know: the SevaPremi story format, and how to share yours.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/stories/:path+', '/inspiration/:path*'],
  },
  {
    key: 'sahayog-bazaar',
    path: '/sahayog-bazaar',
    title: 'Sahayog Bazaar',
    summary:
      'Buy from self-help groups, NGOs and disability-led makers: Khadi, organic, handmade, plastic-free, millets and upcycled goods, and how sellers are vetted.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/sahayog-bazaar/:path+', '/sevashop/:path*', '/eco-bazaar'],
  },
  {
    key: 'crisis',
    path: '/crisis',
    title: 'Crisis Helplines',
    summary:
      'Emergency help in India: 112, police, fire, ambulance, child, women, cyber-fraud, mental-health, disaster and elder helplines, in one list.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/crisis/:path+'],
  },
  {
    key: 'members',
    path: '/members',
    title: 'Members',
    summary:
      'The people behind every fix on SevaPremi: who members are, what they do, and what a member profile will and will not show.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/members/:path+', '/people', '/u/:path*'],
  },
  {
    key: 'help',
    path: '/help',
    title: 'Help Centre',
    summary:
      'How SevaPremi works in plain words: a glossary of Blueprint, Action Circle, Mission, Saathi and more, and the best first step for your role.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/help/:path+'],
  },
  {
    key: 'membership',
    path: '/membership',
    title: 'Membership',
    summary:
      'A rupee a day: the planned ₹365/year SevaPremi membership, what it will include, and how to be first in line. Nothing is collected yet.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/membership/:path+'],
  },
  {
    key: 'join',
    path: '/join',
    title: 'Join SevaPremi',
    summary:
      'Meet your neighbours, fix one thing, start today: three steps that work right now, then find your role.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: ['/join/:path+', '/welcome/:path*', '/dashboard/:path*', '/limit-reached'],
  },
  {
    key: 'login',
    path: '/login',
    title: 'Sign in',
    summary: 'Member accounts are not open yet. Join on WhatsApp or by email instead.',
    personas: ALL,
    status: 'concept',
    indexed: false,
    oldRoutes: ['/login/:path+', '/reset-password/:path*'],
  },
  {
    key: 'idea-new',
    path: '/ideas',
    title: 'Share an Idea',
    summary:
      'Have an idea that could fix something near you? What makes a good idea, how ideas become blueprints, and how to send one today.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: [],
  },
  {
    key: 'impact',
    path: '/impact',
    title: 'Impact',
    summary:
      'How we will know SevaPremi is working: the four things we will measure, and our promise to report failures as honestly as successes.',
    personas: ALL,
    status: 'concept',
    indexed: true,
    oldRoutes: [],
  },
];

/**
 * Retired `/coming-soon/<key>` stubs with no page of their own, and the closest
 * live page each one 308s to.
 */
export const DROPPED: Record<string, string> = {
  inspiration: '/stories',
  'learn-and-grow': '/samaj-vikas#learning-tracks',
  saathi: '/be-a-sevapremi-saathi',
  'validate-queue': '/problems',
  'template-new': '/solution-blueprints',
  'event-new': '/sneh-milan',
  'amplify-queue': '/stories',
  polls: '/explore',
  'my-contributions': '/join',
  schemes: '/explore',
  'eco-bazaar': '/sahayog-bazaar',
};

/** Old routes of dropped features, sent to the same place as their stub. */
const DROPPED_OLD_ROUTES: [source: string, destination: string][] = [
  ['/saathi/:path*', DROPPED.saathi!],
];

export const CONCEPT_FEATURES = FEATURES.filter((f) => f.status === 'concept');

type Redirect = { source: string; destination: string; permanent: true };

function withEnTwin(source: string, destination: string): Redirect[] {
  return [
    { source, destination, permanent: true },
    { source: `/en${source}`, destination, permanent: true },
  ];
}

/**
 * 308s, each straight to a final page: concept features' old routes, every
 * retired `/coming-soon/<key>`, and dropped features' old routes. Each source
 * also gets an `/en`-prefixed twin.
 */
export function featureRedirects(): Redirect[] {
  return [
    ...CONCEPT_FEATURES.flatMap((f) => f.oldRoutes.flatMap((source) => withEnTwin(source, f.path))),
    ...FEATURES.flatMap((f) => withEnTwin(`/coming-soon/${f.key}`, f.path)),
    ...Object.entries(DROPPED).flatMap(([key, to]) => withEnTwin(`/coming-soon/${key}`, to)),
    ...DROPPED_OLD_ROUTES.flatMap(([source, to]) => withEnTwin(source, to)),
  ];
}
