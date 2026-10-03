import type { StakeholderPage } from './_schema';

const government = {
  slug: 'government',
  personas: ['leader'],
  eyebrow: 'For Government & Local Bodies',
  icon: 'Landmark',
  accent: 'indigo',
  headline: { pre: 'A live, verified feed of ', accent: 'citizen priorities', post: '.' },
  lede: 'Publish what your office is working on, surface the schemes that fit, and adopt missions — with a public, auditable record at every step.',
  seo: {
    title: 'SevaPremi for Government — citizen priorities, schemes, missions',
    description:
      'Government and local bodies on SevaPremi publish priorities, surface schemes, adopt and replicate missions, and track citizen problems on a transparent, auditable record.',
  },
  problem: {
    title: 'Citizen problems are everywhere — and nowhere you can act on.',
    body: 'Issues scatter across calls, forms and WhatsApp, while scheme uptake and feedback loops stay weak and invisible.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Publish priorities',
        body: 'Tell residents what your office is focused on, on the record.',
        icon: 'Flag',
      },
      {
        title: 'Surface schemes',
        body: 'Link relevant government schemes to the problems they solve.',
        icon: 'ScrollText',
      },
      {
        title: 'Adopt missions',
        body: 'Back and track missions that move your wards toward their goals.',
        icon: 'Target',
      },
      {
        title: 'Replicate what works',
        body: 'Clone a proven mission across wards, blocks and districts.',
        icon: 'Repeat',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A verified problem feed',
        body: 'Genuine, de-duplicated citizen problems for your jurisdiction.',
        icon: 'Eye',
      },
      {
        title: 'Scheme-uptake tracking',
        body: 'Watch which schemes reach people, and where they stall.',
        icon: 'BarChart3',
      },
      {
        title: 'A real feedback loop',
        body: 'Structured citizen input you can actually respond to.',
        icon: 'Megaphone',
      },
      {
        title: 'Replication across wards',
        body: 'Spread successful fixes without starting from scratch.',
        icon: 'Repeat',
      },
    ],
  },
  flowNode: 'stakeholders',
  proof: {
    title: 'Transparent and on the record.',
    body: "Every problem, mission and outcome is public and auditable. There's nothing to take on faith — the record speaks for itself, ward by ward.",
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Organizations', href: '/coming-soon/organizations' },
  ],
  whatsappMessage:
    'Hi SevaPremi — I represent a government / local body and want to publish priorities and adopt missions.',
  primaryCta: { label: 'See missions in your area', href: '/coming-soon/missions' },
  related: ['ngo', 'csr', 'leader', 'rwa'],
} satisfies StakeholderPage;

export default government;
