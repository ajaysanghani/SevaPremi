import type { StakeholderPage } from './_schema';

const rwa = {
  slug: 'rwa',
  personas: ['connector'],
  eyebrow: 'For RWAs & Community Groups',
  icon: 'Home',
  accent: 'saffron',
  headline: { pre: 'Turn your residents into a ', accent: 'team', post: '.' },
  lede: 'Mobilise neighbours around the issues you already spot, host meetups, and run Missions for your ward — with the tools to actually finish them.',
  seo: {
    title: 'SevaPremi for RWAs & Community Groups — organise your ward',
    description:
      'RWAs and community groups on SevaPremi mobilise residents, host Sneh Milan meetups, start local circles, and run Missions — turning concern into finished work.',
  },
  problem: {
    title: 'Your group spots issues daily. Organising the fix is the gap.',
    body: "WhatsApp threads and AGM complaints rarely become action — there's no shared system to turn concern into a finished job.",
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Mobilise residents',
        body: 'Rally neighbours behind specific problems and missions.',
        icon: 'Megaphone',
      },
      {
        title: 'Host Sneh Milan',
        body: 'Run local meetups that build a real team.',
        icon: 'Calendar',
      },
      {
        title: 'Start a local circle',
        body: 'Give your area a home base for ongoing action.',
        icon: 'Users',
      },
      {
        title: 'Recruit members',
        body: 'Pull neighbours into subprojects by what they bring.',
        icon: 'UserPlus',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A team, not a thread',
        body: 'Turn scattered residents into an organised group.',
        icon: 'Handshake',
      },
      {
        title: 'Recognised leadership',
        body: 'Community-sanctioned events and a public track record.',
        icon: 'ShieldCheck',
      },
      {
        title: 'Built hyperlocal',
        body: 'Your ward, your residents, your wins — anchored to the map.',
        icon: 'MapPin',
      },
      {
        title: 'A reputation for results',
        body: 'Be known as the group that actually gets things done.',
        icon: 'Award',
      },
    ],
  },
  flowNode: 'circle',
  proof: {
    title: 'Made for your ward.',
    body: 'Everything is anchored to a real place. SevaPremi is built hyperlocal — so the work, the team and the wins all stay in your neighbourhood.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Sneh Milan', href: '/sneh-milan' },
    { label: 'Local Circles', href: '/coming-soon/local-circles' },
    { label: 'Missions', href: '/coming-soon/missions' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'm from an RWA / community group and want to mobilise our residents.",
  primaryCta: { label: 'Host a Sneh Milan', href: '/sneh-milan' },
  related: ['volunteer', 'leader', 'government', 'saathi'],
} satisfies StakeholderPage;

export default rwa;
