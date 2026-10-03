/**
 * Typed, editable copy for the homepage `FeaturedSolution` section (P4.23
 * Slice C) — a static, live example of the Problem → Solution Blueprint model
 * that `LoopStrip` explains just above it.
 *
 * i18n is postponed (docs/i18n-postponed.md), so copy lives here rather than
 * in a next-intl catalog. No DB reads: every href below is a known, seeded
 * slug (blueprints live on Live since P4.16; /smart-human and
 * /kids-zero-mobile-phone are static routes).
 *
 * Language links only exist for the 18+ side — Slice D (HI/MR/GU on the kids
 * page) is deferred, so the under-18 card carries none (founder, 26 Sep 2026).
 */

export type LanguageLink = { label: string; href: string; lang: string };

export type AudienceCard = {
  key: 'adult' | 'kids';
  eyebrow: string;
  title: string;
  bullets: string[];
  ctaLabel: string;
  href: string;
  languageLinks?: LanguageLink[];
};

export const FEATURED_SOLUTION_EYEBROW = 'Featured Solution · Smart Human';

export const FEATURED_SOLUTION_PROBLEM_STATEMENT = 'Is the phone yours, or are you the phone’s?';

export const FEATURED_SOLUTION_BLUEPRINT = {
  label: 'Solution Blueprint: Screen Dependency Reset',
  href: '/solution-blueprints/screen-dependency-reset',
};

export const FEATURED_SOLUTION_RELATED_BLUEPRINT = {
  label: 'Related blueprint: Digital Fraud Shield',
  href: '/solution-blueprints/digital-fraud-shield',
};

export const FEATURED_SOLUTION_CARDS: AudienceCard[] = [
  {
    key: 'adult',
    eyebrow: '18 and above',
    title: 'Smart Phone → Smart Human → Smart Family',
    bullets: [
      'Spot the scams aimed at adults',
      'Protect your sleep, not just your screen time',
      'Know what the phone is really costing you',
    ],
    ctaLabel: 'Read the guide',
    href: '/smart-human',
    languageLinks: [
      { label: 'हिंदी', href: '/smart-manav', lang: 'hi' },
      { label: 'मराठी', href: '/smart-manoos', lang: 'mr' },
      { label: 'ગુજરાતી', href: '/smart-manas', lang: 'gu' },
    ],
  },
  {
    key: 'kids',
    eyebrow: 'Below 18',
    title: 'Kids Zero Mobile Phone',
    bullets: [
      'A richer day, not an emptier one',
      'The whole village decides together',
      'Co-create the plan for your family',
    ],
    ctaLabel: 'Join the programme',
    href: '/kids-zero-mobile-phone',
  },
];
