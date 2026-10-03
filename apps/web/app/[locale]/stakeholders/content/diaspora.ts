import type { StakeholderPage } from './_schema';

const diaspora = {
  slug: 'diaspora',
  personas: ['donor', 'connector'],
  eyebrow: 'For NRIs & Diaspora',
  icon: 'Globe',
  accent: 'saffron',
  headline: { pre: 'Help your hometown — ', accent: 'and see it land', post: '.' },
  lede: 'Fund missions in your home locality, mentor remotely, and join SevaYatra journeys — with impact tagged to the place you care about.',
  seo: {
    title: 'SevaPremi for NRIs & Diaspora — support your home locality',
    description:
      'NRIs and diaspora on SevaPremi fund home-locality missions directly, mentor remotely, host webinars, and join SevaYatra journeys — with impact tagged to their hometown.',
  },
  problem: {
    title: 'You want to help back home — and stay connected.',
    body: 'Giving from abroad usually means losing the thread: no way to verify impact, no way to stay involved.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Fund your home locality',
        body: "Back missions tagged to the place you're from.",
        icon: 'HandCoins',
      },
      {
        title: 'Mentor remotely',
        body: 'Guide changemakers and Saathis from anywhere.',
        icon: 'Compass',
      },
      {
        title: 'Host a webinar',
        body: 'Share skills and networks with communities at home.',
        icon: 'Mic',
      },
      {
        title: 'Join a SevaYatra',
        body: 'Travel home to serve, not just to visit.',
        icon: 'Plane',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Home-locality impact',
        body: 'Support tagged to your hometown — verified and visible.',
        icon: 'MapPin',
      },
      {
        title: 'Participate remotely',
        body: 'Stay involved from wherever you are.',
        icon: 'Globe',
      },
      {
        title: 'Named attribution',
        body: 'Be recognised as a diaspora supporter, if you wish.',
        icon: 'Award',
      },
      {
        title: 'SevaYatra journeys',
        body: 'Purposeful trips that pair travel with service.',
        icon: 'Plane',
      },
    ],
  },
  flowNode: 'stakeholders',
  proof: {
    title: 'Non-custody, locality-tagged.',
    body: 'Your support reaches your hometown directly and stays anchored to it — you can follow exactly where it went and what it changed.',
  },
  units: [
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'SevaYatra', href: '/seva-yatra' },
    { label: 'Membership', href: '/coming-soon/membership' },
  ],
  whatsappMessage: "Hi SevaPremi — I'm an NRI and want to support missions in my home locality.",
  primaryCta: { label: 'Fund a home-locality mission', href: '/coming-soon/missions' },
  related: ['donor', 'csr', 'mentor', 'investor'],
} satisfies StakeholderPage;

export default diaspora;
