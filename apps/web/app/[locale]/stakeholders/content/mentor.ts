import type { StakeholderPage } from './_schema';

const mentor = {
  slug: 'mentor',
  personas: ['expert'],
  eyebrow: 'For Mentors',
  icon: 'Compass',
  accent: 'terracotta',
  headline: { pre: 'Shape the next ', accent: 'changemaker', post: '.' },
  lede: 'Set your scope, accept mentees, and log sessions that count toward both your ladders — freely, or on your own terms.',
  seo: {
    title: 'SevaPremi for Mentors — guide changemakers through SevaMentor',
    description:
      'Mentors on SevaPremi define scope, accept mentees, and log sessions that build reputation and advance the Saathi ladder — free or ₹500 a session.',
  },
  problem: {
    title: "You'd mentor — if it weren't a hassle.",
    body: 'Pairing, scheduling and tracking usually eat the time you wanted to spend actually helping.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Define your scope',
        body: 'Set domain, duration and cadence so expectations are clear.',
        icon: 'Compass',
      },
      {
        title: 'Accept mentees',
        body: 'Take requests from Saathis and changemakers in your field.',
        icon: 'UserPlus',
      },
      {
        title: 'Log your sessions',
        body: 'Each session counts toward both your ladders, on the record.',
        icon: 'Clock',
      },
      {
        title: 'Mentor your way',
        body: 'Give freely, or charge ₹500 a session — your call.',
        icon: 'HandCoins',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Hours that count',
        body: 'Logged time advances your own seasoning ladder too.',
        icon: 'Clock',
      },
      {
        title: 'A mentor reputation',
        body: 'Recognition that unlocks higher Saathi tiers.',
        icon: 'Award',
      },
      {
        title: 'Optional income',
        body: '₹500 per session if you want it (SevaPremi keeps 10%).',
        icon: 'Wallet',
      },
      {
        title: 'Real influence',
        body: 'Shape how the next wave of changemakers works.',
        icon: 'Sprout',
      },
    ],
  },
  flowNode: 'progress',
  proof: {
    title: 'Structured, time-boxed, fair.',
    body: 'Scope, cadence and hours are explicit from the start — so mentorship stays light for you and clear for your mentee.',
  },
  units: [
    { label: 'SevaSaathi', href: '/coming-soon/saathi' },
    { label: 'Samaj Vikas', href: '/samaj-vikas' },
    { label: 'Experts', href: '/coming-soon/experts' },
  ],
  whatsappMessage: "Hi SevaPremi — I'd like to mentor changemakers through SevaMentor.",
  primaryCta: { label: 'See the Saathi & Mentor path', href: '/coming-soon/saathi' },
  related: ['expert', 'leader', 'saathi', 'college'],
} satisfies StakeholderPage;

export default mentor;
