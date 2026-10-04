import type { StakeholderPage } from './_schema';

const saathi = {
  slug: 'saathi',
  personas: ['connector', 'leader'],
  eyebrow: 'For SevaSaathi Field Operators',
  icon: 'ShieldCheck',
  accent: 'primary',
  headline: { pre: 'Do community work as a ', accent: 'recognised role', post: ' — not alone.' },
  lede: 'Apply, train through the seasoning ladder, activate your locality, and earn an official badge, a verified track record and a seat at the table.',
  seo: {
    title: 'SevaPremi for SevaSaathi — an official, supported field role',
    description:
      'SevaSaathis on SevaPremi train through a seasoning ladder, activate localities, run programs, and earn an official badge, a verified track record and council eligibility.',
  },
  problem: {
    title: 'You want to serve — with backing, not on your own.',
    body: 'Doing real community work solo means no training, no mandate and no recognition. It burns good people out.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Apply to the role',
        body: 'Join the pipeline and start the seasoning ladder.',
        icon: 'ClipboardList',
      },
      {
        title: 'Activate your locality',
        body: 'Improve problem quality and switch on local changemakers.',
        icon: 'MapPin',
      },
      {
        title: 'Unblock Action Circles',
        body: 'Help teams get unstuck and keep missions moving.',
        icon: 'Handshake',
      },
      {
        title: 'Host & operate',
        body: 'Run Sneh Milan events, operate a Kendra, mentor trainees.',
        icon: 'Calendar',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'An official badge',
        body: "Recognition that you act on SevaPremi's behalf.",
        icon: 'ShieldCheck',
      },
      {
        title: 'A Community Impact Portfolio',
        body: 'A documented, verifiable record of what you activated, ran and achieved.',
        icon: 'ClipboardList',
      },
      {
        title: 'A clear ladder',
        body: 'Climb 10 → 30 → 100 → 250 → 500 hours, with status at each rung.',
        icon: 'TrendingUp',
      },
      {
        title: 'A seat at the table',
        body: 'Eligibility for council seats and mentorship.',
        icon: 'UsersRound',
      },
    ],
  },
  flowNode: 'progress',
  proof: {
    title: 'Trained, mandated, supported.',
    body: "SevaSaathi is a real role with structure behind it — training, a clear mandate and recognition — so you're never improvising alone.",
  },
  units: [
    { label: 'SevaSaathi', href: '/be-a-sevapremi-saathi' },
    { label: 'Sneh Milan', href: '/sneh-milan' },
  ],
  whatsappMessage: "Hi SevaPremi — I'd like to become a SevaSaathi and operate in my area.",
  primaryCta: { label: 'Become a SevaSaathi', href: '/be-a-sevapremi-saathi' },
  related: ['leader', 'mentor', 'volunteer', 'rwa'],
} satisfies StakeholderPage;

export default saathi;
