import type { StakeholderPage } from './_schema';

const volunteer = {
  slug: 'volunteer',
  personas: ['sevapremi'],
  eyebrow: 'For Volunteers & Citizens',
  icon: 'Users',
  accent: 'saffron',
  headline: { pre: 'See something broken? ', accent: 'Help fix it', post: '.' },
  lede: 'Report what you notice, follow the causes you care about, and join a team near you — starting from thirty seconds, with no commitment to begin.',
  seo: {
    title: 'SevaPremi for Volunteers — report, follow and fix what matters',
    description:
      'Citizens on SevaPremi report local problems by photo, voice or text, follow their locality, verify reports, and join Action Circles — turning everyday complaints into action.',
  },
  problem: {
    title: 'You notice problems every day. Then what?',
    body: "A broken streetlight, an overflowing bin, a school that needs hands — you see it, but there's nowhere obvious to take it and no one to take it with.",
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Report a problem',
        body: "Photo, voice or text — log what's broken near you in about a minute.",
        icon: 'Megaphone',
      },
      {
        title: 'Follow your locality',
        body: 'Track the places and causes you care about and see what is moving.',
        icon: 'MapPin',
      },
      {
        title: "Verify what's real",
        body: "Confirm other people's reports so the genuine ones rise to the top.",
        icon: 'CheckCircle2',
      },
      {
        title: 'Join an Action Circle',
        body: 'Pick a subproject and lend an hour, a skill or a hand.',
        icon: 'Handshake',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Turn a complaint into action',
        body: 'Move from venting to fixing, with a team that shares the load.',
        icon: 'Sprout',
      },
      {
        title: 'Belong without leading',
        body: 'Join an existing effort — no need to run the whole thing yourself.',
        icon: 'Users',
      },
      {
        title: 'Certificates that count',
        body: 'Earn recognition for Sneh Milan attendance and the work you do.',
        icon: 'Award',
      },
      {
        title: 'Member perks',
        body: '₹365 a year unlocks your digest, member events, priority help and a council vote.',
        icon: 'Heart',
      },
    ],
  },
  flowNode: 'problem',
  proof: {
    title: 'Start in thirty seconds.',
    body: 'There is no commitment to begin. Follow a problem, verify a report, or show up once — and graduate to more only when you want to.',
  },
  units: [
    { label: 'Membership', href: '/coming-soon/membership' },
    { label: 'Sneh Milan', href: '/sneh-milan' },
    { label: 'Missions', href: '/coming-soon/missions' },
  ],
  whatsappMessage:
    'Hi SevaPremi — I want to help fix problems in my neighbourhood. How do I get started?',
  primaryCta: { label: 'Report a problem', href: '/coming-soon/problems' },
  related: ['leader', 'rwa', 'student', 'expert'],
} satisfies StakeholderPage;

export default volunteer;
