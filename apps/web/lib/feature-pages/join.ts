import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/join',
  name: 'Join SevaPremi',
  seo: {
    title: 'Join SevaPremi: meet your neighbours, fix one thing, start today',
    description:
      'Three steps to join SevaPremi that work today: the WhatsApp community, the 10-Person Pledge and a Sneh Milan gathering. Then find your role.',
  },
  indexed: true,
  h1: 'Meet your neighbours. Fix one thing. Start today.',
  promise:
    'You do not need an account to be part of SevaPremi. Three simple steps work right now, and each one puts you in touch with people who care about the same things you do.',
  ctas: [
    { kind: 'community', label: 'Join the WhatsApp community' },
    { kind: 'internal', label: 'Take the 10-Person Pledge', href: '/pledge' },
  ],
  problem: {
    title: 'Why join',
    body: [
      'Most of us would help with a local problem if we knew who else cared and where to start. SevaPremi is a way to find those people and that starting point.',
      'Joining costs nothing and asks for very little: a message, a promise and an evening with neighbours.',
    ],
  },
  steps: {
    title: 'Three steps that work today',
    items: [
      {
        title: 'Join the WhatsApp community',
        body: 'Hear about gatherings, campaigns and new parts of SevaPremi as they open. You can leave at any time.',
      },
      {
        title: 'Take the 10-Person Pledge',
        body: 'Promise to pick up your phone on purpose, not on reflex, with nine people you know. It works by WhatsApp.',
      },
      {
        title: 'Go to, or host, a Sneh Milan',
        body: 'An open neighbourhood gathering: a potluck, a reading circle, a board-game night. Pick a format and invite five people.',
      },
    ],
  },
  sections: [
    {
      id: 'find-your-role',
      title: 'Then find your role',
      body: ['Once you have met a few people, choose how you want to take part.'],
      items: [
        {
          title: 'Be a SevaPremi',
          body: 'The everyday ways members help their community.',
          href: '/be-a-sevapremi',
        },
        {
          title: 'Saathi Fellowship',
          body: 'A 500-hour fellowship to become a ground leader for your area.',
          href: '/be-a-sevapremi-saathi',
        },
        {
          title: 'Become a SevaMentor',
          body: 'Guide community leaders with your experience.',
          href: '/be-a-seva-mentor',
        },
        {
          title: 'Start a CoCreation Hub',
          body: 'Bring a campus or company together on local problems.',
          href: '/cocreation-hub',
        },
        {
          title: 'Find your role',
          body: 'Pages for NGOs, donors, companies, students, RWAs and more.',
          href: '/stakeholders',
        },
        {
          title: 'Smart Human',
          body: 'Watch or host the free talk on taking your attention back.',
          href: '/smart-human',
        },
      ],
    },
    {
      id: 'what-you-will-not-need',
      title: 'What you will not be asked for',
      bullets: [
        'No account, password or app to install.',
        'No payment. Taking part is free.',
        'No personal details beyond a first name, if you choose to give one.',
      ],
    },
    {
      id: 'already-a-member',
      title: 'Already a member?',
      body: [
        'Member accounts are not open yet, so there is nothing to sign in to. When they open, everyone who joined through these steps will be invited first.',
      ],
      links: [{ label: 'Sign in', href: '/login' }],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'take three small steps and meet people nearby.' },
    { key: 'leader', role: 'bring your group in through one shared gathering.' },
    { key: 'connector', role: 'invite the nine people for your pledge.' },
    { key: 'influencer', role: 'start the pledge with your own audience.' },
  ],
  today: {
    answer: [
      'Yes. Every step on this page works today, without an account.',
      'Member profiles, sign-in and the paid Membership plan are not open yet. You will not miss anything by starting with the steps above.',
    ],
    links: [
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'Ten people, one promise about phones.',
      },
      {
        label: 'Sneh Milan formats',
        href: '/sneh-milan',
        body: 'Eight ready ways to host a first gathering.',
      },
      {
        label: 'The SevaPremi Charter',
        href: '/charter',
        body: 'The principles members commit to.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I have to do all three steps?',
      a: 'No. Any one of them is a good start. Most people begin with whichever feels easiest.',
    },
    {
      q: 'Is there an age limit?',
      a: 'Anyone can come to a Sneh Milan with family. If you are under 18, tell a parent before you take the pledge or join the WhatsApp community.',
    },
    {
      q: 'What if there is no one near me yet?',
      a: 'Then you can be the first. Host a small gathering with people you already know, and message us your area so we can connect you with others who ask.',
    },
  ],
  siblings: [
    {
      label: 'Members',
      href: '/members',
      body: 'Who members are and what they do.',
    },
    {
      label: 'Membership',
      href: '/membership',
      body: 'The optional ₹365 a year plan, coming later.',
    },
    {
      label: 'Help Centre',
      href: '/help',
      body: 'The words we use, explained.',
    },
  ],
  waitlist: {
    topic: 'join',
    label: 'SevaPremi',
    title: 'Bring SevaPremi to your locality',
    body: 'Message us your area and we will tell you who else nearby has joined, and how to take the next step together.',
  },
};
