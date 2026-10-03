import type { StakeholderPage } from './_schema';

const csr = {
  slug: 'csr',
  personas: ['donor'],
  eyebrow: 'For CSR & Companies',
  icon: 'Building2',
  accent: 'indigo',
  headline: {
    pre: 'Matched projects, real ',
    accent: 'employee engagement',
    post: ', audit-ready impact.',
  },
  lede: "Tell us your focus areas and we'll surface local missions that fit — with built-in volunteering for your team and a clean, direct-to-NGO trail for compliance.",
  seo: {
    title: 'SevaPremi for CSR — matched missions, employee engagement, impact',
    description:
      'CSR teams on SevaPremi get weekly matched missions, built-in employee volunteering, and audit-ready, SDG-mapped impact — funds flow employer to NGO directly.',
  },
  problem: {
    title: "CSR shouldn't mean chasing three things at once.",
    body: "Finding fitting projects, engaging employees and producing audit-ready reports usually takes three vendors and a quarter you don't have.",
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Set your CSR criteria',
        body: 'Pick causes, geographies and outcomes; receive matched missions every week.',
        icon: 'Target',
      },
      {
        title: 'Fund milestone by milestone',
        body: 'Commit against clear milestones and release support as the work lands.',
        icon: 'HandCoins',
      },
      {
        title: 'Mobilise your employees',
        body: 'Turn staff into volunteers and Action Circle members near your offices.',
        icon: 'Users',
      },
      {
        title: 'Report with a clean trail',
        body: 'Every rupee flows employer to NGO directly, with the paper trail your audit needs.',
        icon: 'ScrollText',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A curated pipeline',
        body: 'Missions matched to your focus areas and locations — no more cold sourcing.',
        icon: 'Sparkles',
      },
      {
        title: 'Volunteering built in',
        body: 'Give your team real, local work, not a token CSR day.',
        icon: 'Handshake',
      },
      {
        title: 'Audit-ready impact',
        body: 'Outcomes mapped to SDGs with evidence you can hand to a board.',
        icon: 'FileCheck2',
      },
      {
        title: 'Compliant by design',
        body: 'Non-custody, direct-to-NGO flows keep your funds and your reputation clean.',
        icon: 'ShieldCheck',
      },
    ],
  },
  flowNode: 'impact',
  proof: {
    title: 'Direct, documented, defensible.',
    body: 'Funds move from your company to the NGO directly. SevaPremi records the referral and the outcomes — giving you a defensible CSR trail without ever custodying the money.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Funding', href: '/funding' },
    { label: 'Membership', href: '/coming-soon/membership' },
  ],
  whatsappMessage:
    "Hi SevaPremi — our company has a CSR budget and we'd like matched local missions plus employee engagement.",
  primaryCta: { label: 'See how CSR matching works', href: '/funding' },
  related: ['donor', 'ngo', 'government', 'investor'],
} satisfies StakeholderPage;

export default csr;
