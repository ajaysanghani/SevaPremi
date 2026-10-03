/**
 * ════════════════════════════════════════════════════════════════════════
 *  EDIT THE INTRO TOUR COPY HERE.
 * ════════════════════════════════════════════════════════════════════════
 *
 * This file holds ALL the words on the /intro tour. You can safely change
 * any text below — headlines, taglines, bullets, button labels — without
 * touching the layout. The slide design, icons, colours and links live in
 * the component files and don't need editing for a copy change.
 *
 * Two small conventions:
 *  • A heading is split into { pre, accent, post }. `accent` is the part
 *    shown in the saffron highlight colour. Leave `accent` and `post` as
 *    "" if you don't want a highlight. Example:
 *       pre: 'Join SevaPremi — ', accent: 'it’s free', post: '.'
 *    renders:  Join SevaPremi — it’s free.   (with "it’s free" highlighted)
 *  • The `nav` list order = the order the section slides appear in. You can
 *    reorder items, but keep each `id` exactly as-is (it wires the slide to
 *    its icon and its link).
 *
 * The shape is checked at build time (`satisfies IntroContent`), so if an
 * edit breaks the structure CI will catch it before it ships. Use straight
 * text and keep the quotes around each value.
 */

type AccentTitle = { pre: string; accent: string; post: string };
type TitledItem = { title: string; body: string };
// A "Find your role" card links out to a stakeholder one-pager (/stakeholders/<slug>).
type RoleItem = { title: string; body: string; href: string };

export type IntroContent = {
  cover: {
    eyebrow: string;
    title: AccentTitle;
    lede: string;
    tagline: string;
    joinCta: string;
    browseCta: string;
    scrollHint: string;
  };
  what: { eyebrow: string; title: AccentTitle; lede: string; cards: TitledItem[] };
  why: { eyebrow: string; title: AccentTitle; lede: string; pills: string[]; quote: string };
  how: { eyebrow: string; title: AccentTitle; lede: string; steps: TitledItem[] };
  inside: { eyebrow: string; title: AccentTitle; lede: string };
  gate: {
    badge: string;
    title: AccentTitle;
    lede: string;
    joinCta: string;
    loginCta: string;
    browseCta: string;
  };
  nav: Array<{
    id: string;
    name: string;
    stage: string;
    tagline: string;
    bullets: string[];
    who: string;
    cta: string;
  }>;
  roles: { eyebrow: string; title: AccentTitle; lede: string; items: RoleItem[]; cta: string };
  trust: { eyebrow: string; title: AccentTitle; items: TitledItem[] };
  register: {
    eyebrow: string;
    title: AccentTitle;
    lede: string;
    joinCta: string;
    loginCta: string;
  };
  collaborate: { eyebrow: string; title: AccentTitle; lede: string };
  share: {
    eyebrow: string;
    title: AccentTitle;
    lede: string;
    shareTitle: string;
    communityCta: string;
    tagline: string;
    taglineSub: string;
    joinCta: string;
  };
};

export const introContent = {
  // ── 1 · Cover ──────────────────────────────────────────────────────────
  cover: {
    eyebrow: 'A guided tour',
    title: { pre: 'Spot a problem. Solve it ', accent: 'together', post: '. See it change.' },
    lede: 'SevaPremi connects neighbours, NGOs, experts, donors and government to fix real local problems — one Indian locality at a time.',
    tagline: 'सेवाप्रेमी — सेवा से प्रेम',
    joinCta: 'Join free',
    browseCta: 'Browse problems',
    scrollHint: 'Scroll to explore',
  },

  // ── 2 · What is SevaPremi ──────────────────────────────────────────────
  what: {
    eyebrow: 'What is SevaPremi',
    title: { pre: 'A place where local problems ', accent: 'actually get solved', post: '.' },
    lede: 'Not another feed. A structured way to go from “someone should fix this” to a real team, a real plan, and real proof it changed.',
    cards: [
      {
        title: 'Hyperlocal',
        body: 'Every problem and mission is anchored to a real place — your street, ward, city or state.',
      },
      {
        title: 'Trust-first',
        body: 'Activity is public by default and endorsements are weighted by verified authority. Reputation is earned, not bought.',
      },
      {
        title: 'Non-custodial',
        body: 'SevaPremi never holds donated money. Donors pay NGOs directly — we only connect and coordinate.',
      },
    ],
  },

  // ── 3 · Why it matters ─────────────────────────────────────────────────
  why: {
    eyebrow: 'Why it matters',
    title: {
      pre: 'India doesn’t lack people who care. It lacks the ',
      accent: 'connective tissue',
      post: '.',
    },
    lede: 'Today the help is scattered across surfaces that don’t talk to each other:',
    pills: [
      'WhatsApp groups',
      'NGO websites',
      'CSR portals',
      'RWA mailing lists',
      'Crowdfunding sites',
      'Government data no one sees',
    ],
    quote:
      'Solvable problems stay unsolved because coordinating the fix is harder than the fix itself.',
  },

  // ── 4 · How it works ───────────────────────────────────────────────────
  how: {
    eyebrow: 'How it works',
    title: { pre: 'From a problem to real change.', accent: '', post: '' },
    lede: 'Six clear stages. Every mission moves through them — and the platform tracks each step.',
    steps: [
      {
        title: 'Discover',
        body: 'A problem appears — reported by a resident, seeded from public data, or surfaced by AI.',
      },
      {
        title: 'Adopt',
        body: 'Someone steps up as a Solver and announces a Mission for a place or a cause.',
      },
      {
        title: 'Assemble',
        body: 'An Action Circle forms — people join by what they bring: time, skill, funds, influence.',
      },
      {
        title: 'Execute',
        body: 'Real projects, milestones and tasks — cloned from an expert template where one exists.',
      },
      {
        title: 'Evidence',
        body: 'Photos, updates, donation referrals and outcomes — public by default.',
      },
      { title: 'Compound', body: 'Every success becomes a template the next locality can reuse.' },
    ],
  },

  // ── 5 · What’s inside (teaser) ─────────────────────────────────────────
  inside: {
    eyebrow: 'What’s inside',
    title: { pre: 'Everything you can do here.', accent: '', post: '' },
    lede: 'Each part of SevaPremi is one tab away. Here’s the whole map — we’ll walk through them next.',
  },

  // ── 6 · Register gate (guests only) ────────────────────────────────────
  gate: {
    badge: 'Free account',
    title: { pre: 'Create your free account to see the ', accent: 'rest of the tour', post: '.' },
    lede: 'The full walkthrough shows every way you can take part — and helps you find your role. It takes a minute, and it’s free.',
    joinCta: 'Join free',
    loginCta: 'Log in',
    browseCta: 'or browse problems first →',
  },

  // ── 7–13 · One slide per top-nav destination ───────────────────────────
  // Reorder freely; keep each `id` exactly as written. Parked units
  // (Sneh Milan / Samaj Vikas / Sahayog Bazaar / SevaYatra) are not toured — they
  // left the top bar on 11 Jul 2026 (P4.0 parking policy).
  nav: [
    {
      id: 'problems',
      name: 'Problems',
      stage: 'Support & Solve',
      tagline: 'The civic problem directory — find what needs fixing near you.',
      bullets: [
        'Search by locality, category or severity',
        'Report a problem in minutes — even by voice',
        'Follow the ones you care about',
      ],
      who: 'For every citizen who’s noticed something broken.',
      cta: 'Browse problems',
    },
    {
      id: 'solution-marketplace',
      name: 'Solutions',
      stage: 'Support & Solve',
      tagline: 'The Solution Marketplace — proven blueprints and the people behind them.',
      bullets: [
        'Expert-verified Solution Blueprints, step by step',
        'Meet the experts and innovators behind each one',
        'Adopt one into an Action Circle near you',
      ],
      who: 'For doers who want a head start — and experts who want scale.',
      cta: 'Explore Solutions',
    },
    {
      id: 'solvers',
      name: 'Solvers',
      stage: 'Support & Solve',
      tagline: 'The people doing the work — follow them, back them, join them.',
      bullets: ['Discover local changemakers', 'See their track record', 'Become one yourself'],
      who: 'For anyone ready to lead or lend a hand.',
      cta: 'Meet the Solvers',
    },
    {
      id: 'action-circles',
      name: 'Action Circles',
      stage: 'Support & Solve',
      tagline: 'Small teams that get a fix done together.',
      bullets: [
        'Join by what you bring — time, skill, funds, influence',
        'Clear roles and a shared plan',
        'Live activity as the work happens',
      ],
      who: 'For collaborators who’d rather act than watch.',
      cta: 'See Action Circles',
    },
    {
      id: 'missions',
      name: 'Missions',
      stage: 'Support & Solve',
      tagline: 'Bigger campaigns you can join, fund, or lead.',
      bullets: [
        'Adopt a locality or a cause',
        'Rally stakeholders behind one goal',
        'Track progress all the way to impact',
      ],
      who: 'For change leaders, funders and partners thinking big.',
      cta: 'Explore Missions',
    },
    {
      id: 'stories',
      name: 'Stories',
      stage: 'Success & Stories',
      tagline: 'Real outcomes — the wins, and the honest failures we learn from.',
      bullets: [
        'Success and failure stories',
        'Evidence, photos and what changed',
        'Inspiration you can copy',
      ],
      who: 'For everyone who wants proof it works.',
      cta: 'Read the Stories',
    },
    {
      id: 'crisis',
      name: 'Crisis & SOS',
      stage: 'Always on',
      tagline: 'When something urgent hits, help is one tap away — always on.',
      bullets: [
        'Report and find emergency help',
        'A locality safety net',
        'Always visible, day or night',
      ],
      who: 'For everyone, the moment it matters most.',
      cta: 'Open Crisis & SOS',
    },
  ],

  // ── 18 · Find your role ────────────────────────────────────────────────
  roles: {
    eyebrow: 'Find your role',
    title: { pre: 'Whoever you are, ', accent: 'there’s a way in', post: '.' },
    lede: 'A single person wears many hats — a parent is a resident, a school donor and an RWA member all at once. Pick where to start.',
    items: [
      {
        title: 'Individuals & Families',
        body: 'Report problems, volunteer, and join a Circle near you.',
        href: '/stakeholders/volunteer',
      },
      {
        title: 'Community Groups & RWAs',
        body: 'Adopt local problems and host Missions for your area.',
        href: '/stakeholders/rwa',
      },
      {
        title: 'Schools & Colleges',
        body: 'Student-led Circles and campus-to-community programs.',
        href: '/stakeholders/college',
      },
      {
        title: 'Donors & Funders',
        body: 'Back verified work — your money goes straight to the NGO.',
        href: '/stakeholders/donor',
      },
      {
        title: 'Startups & Builders',
        body: 'Pilot real solutions and earn a public track record.',
        href: '/stakeholders/leader',
      },
      {
        title: 'Government',
        body: 'Publish priorities, surface schemes, and adopt missions.',
        href: '/stakeholders/government',
      },
      {
        title: 'Domain Experts',
        body: 'Author solution blueprints, validate, and guide Circles.',
        href: '/stakeholders/expert',
      },
      {
        title: 'NGOs',
        body: 'Find volunteers, partners and visibility for your cause.',
        href: '/stakeholders/ngo',
      },
      {
        title: 'Eco-Merchants & Producers',
        body: 'Sell sustainable goods through a local Sahayog Bazaar Kendra.',
        href: '/stakeholders/ecomerchant',
      },
    ],
    cta: 'Find your role — join free',
  },

  // ── 19 · Built on trust ────────────────────────────────────────────────
  trust: {
    eyebrow: 'Built on trust',
    title: { pre: 'Transparent by default — ', accent: 'never your custodian', post: '.' },
    items: [
      {
        title: 'We never hold your money',
        body: 'Donations go directly to the NGO on their own rails. SevaPremi records the referral — it is never a custodian of funds.',
      },
      {
        title: 'Public by default',
        body: 'Who joined, what they did, and what changed lives on each mission’s own page — open for anyone to check.',
      },
      {
        title: 'Endorsements that mean something',
        body: 'Support is weighted by verified, domain-scoped authority — so trust is earned with evidence, not bought.',
      },
    ],
  },

  // ── 20 · Register (closing 1) ──────────────────────────────────────────
  register: {
    eyebrow: 'Start where you are',
    title: { pre: 'Join SevaPremi — ', accent: 'it’s free', post: '.' },
    lede: 'Follow a problem you care about. Lend an hour. Back a mission. Lead a Circle. Start small today and grow into more.',
    joinCta: 'Create your free account',
    loginCta: 'Log in',
  },

  // ── 21 · Collaborate (closing 2) ───────────────────────────────────────
  // The email + WhatsApp number come from apps/web/lib/constants.ts.
  collaborate: {
    eyebrow: 'Let’s build this together',
    title: {
      pre: 'Are you an NGO, company, expert or official? ',
      accent: 'Write to us',
      post: '.',
    },
    lede: 'We’re inviting partners across India — NGOs, government desks, CSR teams, domain experts, advisors, and people who want to help build SevaPremi. If that’s you, let’s talk.',
  },

  // ── 22 · Share (closing 3) ─────────────────────────────────────────────
  share: {
    eyebrow: 'Pass it on',
    title: { pre: 'Know someone who’d care? ', accent: 'Share SevaPremi', post: '.' },
    lede: 'Every share brings one more neighbour, donor or expert into the fold. It’s the simplest way to help — even before you’ve solved a thing.',
    shareTitle: 'SevaPremi — find and solve local problems together',
    communityCta: 'Join our WhatsApp Community',
    tagline: 'सेवाप्रेमी — सेवा से प्रेम',
    taglineSub: 'Service, out of love.',
    joinCta: 'Join free',
  },
} satisfies IntroContent;
