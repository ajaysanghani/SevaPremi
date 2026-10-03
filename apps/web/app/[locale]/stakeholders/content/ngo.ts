import type { StakeholderPage } from './_schema';

const ngo = {
  slug: 'ngo',
  personas: ['leader', 'connector'],
  eyebrow: 'For NGOs & Nonprofits',
  icon: 'HeartHandshake',
  accent: 'primary',
  headline: {
    pre: 'Find volunteers, partners and ',
    accent: 'visibility',
    post: ' for your cause.',
  },
  lede: 'List the work you already do, get matched to local missions, and receive donations straight to your own account — SevaPremi connects and coordinates, it never sits in the middle.',
  seo: {
    title: 'SevaPremi for NGOs — volunteers, partners & direct donations',
    description:
      'NGOs on SevaPremi find volunteers, get matched to local missions and Action Circles, and receive donations directly — non-custody, with a verified org badge and funder-ready impact.',
  },
  problem: {
    title: "You do the work. Being seen shouldn't be the hard part.",
    body: 'Great grassroots work goes unnoticed because finding volunteers, local partners and credible visibility means juggling WhatsApp groups, cold emails and a website nobody visits — while donor money leaks through intermediaries.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Claim your organisation',
        body: 'Create or claim your NGO profile and link the problems and localities you already work in.',
        icon: 'ClipboardCheck',
      },
      {
        title: 'Answer stakeholder invites',
        body: 'Get invited into Action Circles and Missions that match your cause and turf — and respond on the record.',
        icon: 'Handshake',
      },
      {
        title: 'Recruit volunteers & co-leaders',
        body: 'Post what you need and let nearby members, students and experts join your subprojects.',
        icon: 'UserPlus',
      },
      {
        title: 'Receive donations directly',
        body: 'Share a donation referral and supporters pay your NGO on your own rails.',
        icon: 'HandCoins',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A verified badge',
        body: 'Your org badge rides along on every problem, mission and story you touch — instant credibility.',
        icon: 'BadgeCheck',
      },
      {
        title: 'A volunteer pipeline',
        body: 'Reach people already looking for local work to do, filtered to your area and cause.',
        icon: 'Users',
      },
      {
        title: '100% of every rupee',
        body: 'Donations never touch SevaPremi. You keep the full amount; we only record the referral.',
        icon: 'Wallet',
      },
      {
        title: 'Funder-ready proof',
        body: 'A public impact trail you can show donors and boards without building a deck.',
        icon: 'BarChart3',
      },
    ],
  },
  flowNode: 'stakeholders',
  proof: {
    title: 'Non-custody, always.',
    body: 'Donors pay your NGO directly on your own rails. SevaPremi records the referral but never holds, routes or skims a single rupee of donated money.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Organizations', href: '/coming-soon/organizations' },
    { label: 'Sahayog Bazaar', href: '/coming-soon/sahayog-bazaar' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'm from an NGO and I'd like to list our work, find volunteers, and partner on local missions.",
  primaryCta: { label: 'Browse open problems', href: '/coming-soon/problems' },
  related: ['donor', 'csr', 'government', 'expert'],
} satisfies StakeholderPage;

export default ngo;
