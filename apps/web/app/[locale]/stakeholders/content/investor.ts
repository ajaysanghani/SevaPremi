import type { StakeholderPage } from './_schema';

const investor = {
  slug: 'investor',
  personas: ['donor'],
  eyebrow: 'For Social-Impact Investors',
  icon: 'LineChart',
  accent: 'success',
  headline: { pre: 'Diligence you can ', accent: 'verify', post: ', not take on faith.' },
  lede: 'Filter for investable missions, review verified outcomes and transparent finances, and co-fund alongside NGOs and SevaLeaders.',
  seo: {
    title: 'SevaPremi for Impact Investors — investable, verified missions',
    description:
      'Impact investors on SevaPremi filter investable missions, review verified outcomes and transparent finances, and co-fund with NGOs and SevaLeaders on a public ledger.',
  },
  problem: {
    title: 'You need a diligence layer before you deploy capital.',
    body: 'Impact claims are easy to make and hard to verify — and building diligence from scratch for every deal is slow.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Filter investable missions',
        body: 'Screen by outcome, locality and stage.',
        icon: 'Search',
      },
      {
        title: 'Review the metrics',
        body: 'Inspect impact metrics and financial transparency.',
        icon: 'BarChart3',
      },
      {
        title: 'Co-fund the work',
        body: 'Invest alongside the NGO or SevaLeader running it.',
        icon: 'Handshake',
      },
      {
        title: 'Track milestones',
        body: 'Follow progress on a public ledger after you commit.',
        icon: 'TrendingUp',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Built-in diligence',
        body: 'Public missions plus verified outcomes do the first pass for you.',
        icon: 'ShieldCheck',
      },
      {
        title: 'A co-investment pipeline',
        body: 'A steady flow of vetted, investable opportunities.',
        icon: 'Network',
      },
      {
        title: 'Standardised reporting',
        body: 'Impact mapped to SDGs in a consistent format.',
        icon: 'FileCheck2',
      },
      {
        title: 'Transparent by default',
        body: 'Finances and outcomes are open — nothing to take on trust.',
        icon: 'Eye',
      },
    ],
  },
  flowNode: 'impact',
  proof: {
    title: "Verify, don't believe.",
    body: 'Outcomes live on a public ledger. You diligence the evidence directly instead of relying on a pitch — because the record is the pitch.',
  },
  units: [
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Funding', href: '/funding' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'm an impact investor looking for investable, verified local missions.",
  primaryCta: { label: 'Filter investable missions', href: '/coming-soon/missions' },
  related: ['donor', 'csr', 'ngo', 'business'],
} satisfies StakeholderPage;

export default investor;
