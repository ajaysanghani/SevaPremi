import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/members',
  name: 'Members',
  seo: {
    title: 'Members: the people behind every fix on SevaPremi',
    description:
      'Who SevaPremi members are, what they do, what a member profile will and will not show, and how SevaPremi protects members’ privacy.',
  },
  indexed: true,
  h1: 'The people behind every fix on SevaPremi.',
  promise:
    'Every fixed streetlight and every cleaned-up lane starts with a person who decided to care. SevaPremi members are those people: residents, parents, students, retirees and professionals who give a little time to the place they live.',
  ctas: [
    { kind: 'internal', label: 'Join SevaPremi', href: '/join' },
    { kind: 'internal', label: 'Be a SevaPremi', href: '/be-a-sevapremi' },
  ],
  problem: {
    title: 'Willing people, no way to find each other',
    body: [
      'In most neighbourhoods there are dozens of people who would help with a local problem if they knew who else cared and what to do. They never find each other, so each one waits for someone else to start.',
      'Membership is how SevaPremi makes those people visible to each other, without making them visible to everyone.',
    ],
  },
  sections: [
    {
      id: 'who',
      title: 'Who members are',
      body: [
        'Anyone who lives, works or studies in India, or cares about a place in India from abroad, can be a member. Children take part with their families, through gatherings such as Sneh Milan and campaigns such as Zero Mobile Phone for Kids.',
        'Members are not a type of expert or official. They are the neighbours who show up.',
      ],
    },
    {
      id: 'what-they-do',
      title: 'What members do',
      items: [
        {
          title: 'Notice and report',
          body: 'Spot problems and report them, and confirm what neighbours report.',
          href: '/problems',
        },
        {
          title: 'Show up',
          body: 'Come to a Sneh Milan, a reading circle, a potluck or a clean-up.',
          href: '/sneh-milan',
        },
        {
          title: 'Act',
          body: 'Join an Action Circle and give a few hours to one fix.',
          href: '/action-circles',
        },
        {
          title: 'Spread',
          body: 'Take the 10-Person Pledge, share a story and bring the next person in.',
          href: '/pledge',
        },
      ],
    },
    {
      id: 'profile',
      title: 'What a member profile will show',
      bullets: [
        'Your first name, or a name you choose, and your locality at ward level.',
        'The circles you belong to and the problems you have helped with, if you choose to show them.',
        'Badges for completed work, such as a Saathi Fellowship certificate.',
        'Your interests and skills, so teams can invite you.',
      ],
    },
    {
      id: 'privacy',
      title: 'Our privacy stance',
      body: [
        'A profile will never show your phone number, email, street address or exact location. Other members reach you through SevaPremi, and you choose whether to reply.',
        'Profiles will be private by default. You decide what to make public, and you can delete your account and its history at any time. We will never sell member data or show you advertising based on it.',
      ],
      links: [{ label: 'Privacy policy', href: '/privacy' }],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'find neighbours who care about the same things.' },
    { key: 'leader', role: 'build a team from people already nearby.' },
    { key: 'connector', role: 'bring the right people into the right circle.' },
    { key: 'influencer', role: 'show the real people behind local change, with their consent.' },
  ],
  today: {
    answer: [
      'Not as profiles yet. Member accounts and the members directory are not open, so there is nothing to sign up for or browse on the site today.',
      'You can be part of SevaPremi right now through the WhatsApp community, the 10-Person Pledge and Sneh Milan gatherings. The Join page lays out the steps.',
    ],
    links: [
      {
        label: 'Join SevaPremi',
        href: '/join',
        body: 'Three steps that work today.',
      },
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'Ten people, one promise about phones.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Meet your neighbours in an open gathering.',
      },
    ],
  },
  faqs: [
    {
      q: 'Does membership cost money?',
      a: 'Being a member will be free. A separate paid Membership plan, ₹365 a year, is planned for people who want extra benefits; it is not open yet and nothing is collected.',
    },
    {
      q: 'Can I be a member without giving my phone number?',
      a: 'Accounts will need one way to reach you, such as a phone number or email, but it is never shown on your profile or shared without your consent.',
    },
    {
      q: 'What if I only have an hour a month?',
      a: 'That is enough. Confirming a problem, attending one gathering or answering one question all count.',
    },
  ],
  siblings: [
    {
      label: 'Join SevaPremi',
      href: '/join',
      body: 'The steps to become a member today.',
    },
    {
      label: 'Membership',
      href: '/membership',
      body: 'The planned ₹365 a year plan, and what it includes.',
    },
    {
      label: 'Local Circles',
      href: '/local-circles',
      body: 'Interest circles where members meet.',
    },
  ],
  waitlist: { topic: 'members', label: 'member profiles' },
};
