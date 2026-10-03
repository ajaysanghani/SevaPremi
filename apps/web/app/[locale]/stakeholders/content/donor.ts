import type { StakeholderPage } from './_schema';

const donor = {
  slug: 'donor',
  personas: ['donor'],
  eyebrow: 'For Donors & Funders',
  icon: 'HandCoins',
  accent: 'success',
  headline: { pre: "Give to work that's ", accent: 'verified', post: ' — and watch it land.' },
  lede: 'Filter to the missions that match what you care about, fund the NGO directly, and follow the outcome on a public ledger. No platform cut, no middleman.',
  seo: {
    title: 'SevaPremi for Donors — fund verified local missions directly',
    description:
      'Donors on SevaPremi back AI-screened, expert-verified missions and pay the NGO directly — 100% reaches the cause, with real-time impact you can follow.',
  },
  problem: {
    title: "You want to give. You can't always tell what's real.",
    body: "Between glossy appeals and opaque receipts, it's hard to know which work is genuine — and even harder to see where your money actually went.",
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Find missions you believe in',
        body: 'Filter by cause, locality and the impact metric that matters to you.',
        icon: 'Search',
      },
      {
        title: 'Back verified work',
        body: 'Every mission is AI-screened and expert-verified before it asks for support.',
        icon: 'CheckCircle2',
      },
      {
        title: 'Pay the NGO directly',
        body: "Pledge and pay on the NGO's own rails — SevaPremi never sits in the middle.",
        icon: 'HandCoins',
      },
      {
        title: 'Follow the outcome',
        body: "Watch milestones, evidence and impact update on the mission's public page.",
        icon: 'LineChart',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Only vetted missions',
        body: 'AI-screened and expert-verified, so your shortlist is already credible.',
        icon: 'ShieldCheck',
      },
      {
        title: '100% reaches the NGO',
        body: 'No platform cut on donations. Every rupee you give arrives in full.',
        icon: 'Wallet',
      },
      {
        title: 'Real-time impact',
        body: 'See what changed, with photos and numbers — not a year-end PDF.',
        icon: 'Eye',
      },
      {
        title: 'Named attribution',
        body: 'Be recognised on the missions you back, if you want to be.',
        icon: 'Award',
      },
    ],
  },
  flowNode: 'impact',
  proof: {
    title: 'Your money never touches us.',
    body: "SevaPremi is non-custody by design. You pay the NGO directly; we only record the referral. We can't hold, delay or skim a donation — because it never reaches us.",
  },
  units: [
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Funding', href: '/funding' },
    { label: 'Membership', href: '/coming-soon/membership' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'd like to fund verified local missions and understand how donations reach NGOs directly.",
  primaryCta: { label: 'Browse verified missions', href: '/coming-soon/missions' },
  related: ['csr', 'ngo', 'investor', 'diaspora'],
} satisfies StakeholderPage;

export default donor;
