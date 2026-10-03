import type { PersonaKey } from '@sevapremi/validators';

/**
 * The dynamic features of the full SevaPremi platform that the lite site does
 * not run. A `concept` feature renders /coming-soon/<key> and its old routes
 * permanently redirect there. To bring one back, follow docs/reactivation.md
 * and flip `status` to `live`: the redirects and the sitemap entry drop out.
 *
 * Imported by next.config.ts — keep this file free of `@/` aliases and runtime imports.
 */

export type FeatureStatus = 'concept' | 'live';

export type Feature = {
  key: string;
  title: string;
  summary: string;
  personas: readonly PersonaKey[];
  status: FeatureStatus;
  /** Next.js redirect `source` patterns from the old site (un-prefixed). */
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

// Order matters: Next.js uses the first matching redirect, so exact sources
// (e.g. /blueprints) come before broader ones (/blueprints/:path*).
export const FEATURES: Feature[] = [
  {
    key: 'problems',
    title: 'Problem Directory',
    summary:
      'Browse unsolved civic and social problems across India — by locality, category, and stakeholder. The most active problems, missions, and localities each week.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/problems/:path*', '/trending'],
  },
  {
    key: 'categories',
    title: 'Problem Categories',
    summary:
      'Browse problems by category and sub-category. Pick the one closest to you to see what is already being tracked, and where you can help.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/problem-categories', '/categories/:path*'],
  },
  {
    key: 'tags',
    title: 'Tags',
    summary:
      'Hashtag-style tags grouped by theme. Each tag shows the problems filed under it across India.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/tags/:path*'],
  },
  {
    key: 'solution-marketplace',
    title: 'Solution Marketplace',
    summary:
      'Proven Solution Blueprints, the experts who verify them, and the innovators behind them — then join an Action Circle applying one, or start your own.',
    personas: ['sevapremi', 'leader', 'expert', 'innovator', 'influencer'],
    status: 'concept',
    oldRoutes: ['/solution-marketplace/:path*', '/blueprints', '/solutions'],
  },
  {
    key: 'solution-blueprints',
    title: 'Solution Blueprints',
    summary:
      'Verified, reusable methodologies for civic problems — authored by experts and editorially reviewed, ready to apply through an Action Circle in your locality.',
    personas: ['sevapremi', 'leader', 'expert', 'influencer'],
    status: 'concept',
    oldRoutes: ['/solution-blueprints/:path*', '/blueprints/:path*', '/solutions/:path*'],
  },
  {
    key: 'solution-experts',
    title: 'Solution Experts',
    summary:
      'Verified experts who review Solution Blueprints and guide Action Circles — find a domain specialist to vet your plan or advise your mission.',
    personas: ['sevapremi', 'leader', 'expert', 'influencer'],
    status: 'concept',
    oldRoutes: ['/solution-experts/:path*'],
  },
  {
    key: 'solution-innovators',
    title: 'Solution Innovators',
    summary:
      'The ventures and technologies behind Solution Blueprints — innovators powering civic solutions, and the blueprints they enable.',
    personas: ['sevapremi', 'leader', 'innovator', 'donor'],
    status: 'concept',
    oldRoutes: ['/solution-innovators/:path*'],
  },
  {
    key: 'experts',
    title: 'Subject Experts',
    summary:
      'Domain experts who author Solution Blueprints — engineers, doctors, educators, lawyers, and specialists who turn knowledge into replicable civic action.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/experts/:path*'],
  },
  {
    key: 'solvers',
    title: 'Solvers',
    summary:
      'Every kind of Solver on SevaPremi — individuals, families, subject experts, local Saathis, NGOs, RWAs, schools, government, international aid, philanthropists, startups, service providers, and media.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/solvers/:path*', '/providers/:path*'],
  },
  {
    key: 'action-circles',
    title: 'Action Circles',
    summary:
      'A small team anchored to a verified Solution Blueprint, executing it in one locality with subprojects, milestones, and tasks. Find one near you or start your own.',
    personas: ['sevapremi', 'leader', 'expert', 'connector'],
    status: 'concept',
    oldRoutes: ['/action-circles/:path*', '/circles/:path*'],
  },
  {
    key: 'local-circles',
    title: 'Local Circles',
    summary:
      'Interest and meetup circles in your locality — reading, fitness, meditation, potluck and more.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/local-circles/:path*'],
  },
  {
    key: 'localities',
    title: 'Localities',
    summary:
      'Every state and union territory, with districts and wards where SevaPremi is active — plus a free weekly digest of what is actually moving in your locality.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/localities/:path*', '/locality-digest/:path*'],
  },
  {
    key: 'missions',
    title: 'Missions',
    summary:
      'State-wide and national programmes that unite Action Circles, verified Solution Blueprints, and community leaders to drive real civic change.',
    personas: ['sevapremi', 'leader', 'expert', 'connector'],
    status: 'concept',
    oldRoutes: ['/missions/:path*'],
  },
  {
    key: 'organizations',
    title: 'Organizations',
    summary:
      'NGOs, clubs, schools, government bodies, startups, associations — every organisational stakeholder with their own profile and role on SevaPremi.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/organizations/:path*'],
  },
  {
    key: 'members',
    title: 'Members',
    summary:
      'Members of SevaPremi — citizens, leaders, experts and changemakers from across India, each with a public profile.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/members/:path*', '/people', '/u/:path*'],
  },
  {
    key: 'stories',
    title: 'Stories',
    summary:
      'Stories of civic action — what happened, who showed up, what changed, and what stalled. Successes inspire replication; abandoned attempts teach the next locality what to watch for.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/stories/:path*'],
  },
  {
    key: 'inspiration',
    title: 'Inspirations',
    summary:
      'Verified civic inspirations — proven examples that can become reusable solutions across India.',
    personas: ['sevapremi', 'leader', 'influencer', 'expert'],
    status: 'concept',
    oldRoutes: ['/inspiration/:path*'],
  },
  {
    key: 'help',
    title: 'Help Centre',
    summary:
      'Understand how SevaPremi works, learn the platform vocabulary, and find the best first step for your role.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/help/:path*'],
  },
  {
    key: 'crisis',
    title: 'Crisis Response',
    summary: 'Verified emergency information and helplines for active crises across India.',
    personas: ['sevapremi', 'expert'],
    status: 'concept',
    oldRoutes: ['/crisis/:path*'],
  },
  {
    key: 'sahayog-bazaar',
    title: 'Sahayog Bazaar',
    summary:
      'A hyperlocal marketplace for vetted, sustainable goods from SHGs, NGOs and disability-led makers — Khadi, organic, handmade, plastic-free and more.',
    personas: ALL,
    status: 'concept',
    oldRoutes: [
      '/sahayog-bazaar/:path*',
      '/sevashop/:path*',
      '/eco-bazaar',
      '/coming-soon/eco-bazaar',
    ],
  },
  {
    key: 'saathi',
    title: 'SevaSaathi Applications',
    summary:
      'Turning interested citizens into officially badged field operators: apply, review, offer letter, field work, completion, certificate and public verification.',
    personas: ['sevapremi', 'donor', 'leader'],
    status: 'concept',
    oldRoutes: ['/saathi/:path*'],
  },
  {
    key: 'membership',
    title: 'Membership',
    summary:
      'A ₹365/year ("a rupee a day") membership for member-only events, priority help, a certificate badge on your profile, and digest preferences.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/membership/:path*'],
  },
  {
    key: 'join',
    title: 'Join SevaPremi',
    summary:
      'Join SevaPremi — meet neighbours, solve local problems, and make your community better.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/join/:path*', '/welcome/:path*', '/dashboard/:path*', '/limit-reached'],
  },
  {
    key: 'login',
    title: 'Sign in',
    summary: 'Member accounts — sign in to your profile, circles and contributions.',
    personas: ALL,
    status: 'concept',
    oldRoutes: ['/login/:path*', '/reset-password/:path*'],
  },
];

export const CONCEPT_FEATURES = FEATURES.filter((f) => f.status === 'concept');

export function featureByKey(key: string): Feature | undefined {
  return FEATURES.find((f) => f.key === key);
}

export function conceptPath(key: string): string {
  return `/coming-soon/${key}`;
}

/** 308s from every old route of a concept feature, un-prefixed and `/en`-prefixed. */
export function featureRedirects(): { source: string; destination: string; permanent: true }[] {
  return CONCEPT_FEATURES.flatMap((f) =>
    f.oldRoutes.flatMap((source) => [
      { source, destination: conceptPath(f.key), permanent: true as const },
      { source: `/en${source}`, destination: conceptPath(f.key), permanent: true as const },
    ]),
  );
}
