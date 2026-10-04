import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/impact',
  name: 'Impact',
  seo: {
    title: 'Impact: how we’ll know SevaPremi is working',
    description:
      'The four things SevaPremi will measure: problems closed, people active, hours given and blueprints reused. Our promise to report failures as honestly as successes, with no invented numbers.',
  },
  indexed: true,
  h1: 'How we’ll know SevaPremi is working.',
  promise:
    'It is easy to count followers, downloads and events. None of them tells you whether a street is better. SevaPremi will measure a few things that do, and report them honestly, failures included.',
  ctas: [
    { kind: 'internal', label: 'Read the story format', href: '/stories' },
    {
      kind: 'email',
      label: 'Ask about our numbers',
      subject: 'Question about SevaPremi impact',
    },
  ],
  problem: {
    title: 'Numbers that flatter, numbers that inform',
    body: [
      '“10,000 volunteers mobilised” sounds impressive and says nothing about what changed. Civic projects are full of numbers like this: easy to collect, good for a brochure and useless for deciding what to do next.',
      'We would rather report a small number that is true than a large one that is not.',
    ],
  },
  sections: [
    {
      id: 'measures',
      title: 'The four measures',
      items: [
        {
          title: 'Problems closed',
          body: 'Problems confirmed fixed by people affected, not by the team that worked on them. Reported alongside problems stalled and still open.',
        },
        {
          title: 'People active',
          body: 'People who did something in the last three months: reported, confirmed, attended or acted. Not sign-ups.',
        },
        {
          title: 'Hours given',
          body: 'Time members and solvers spent on fixes, as recorded by their circles. A rough measure, reported as one.',
        },
        {
          title: 'Blueprints reused',
          body: 'How often a blueprint is applied in a new locality, and how often it works there.',
        },
      ],
    },
    {
      id: 'reporting-promise',
      title: 'Our reporting promise',
      bullets: [
        'We publish failures and stalls next to successes, with the same prominence.',
        'We do not publish a number nobody counted. Estimates are labelled as estimates.',
        'We say how each number was collected, and what it leaves out.',
        'We do not count the same thing twice to make a total look bigger.',
        'We do not use photographs of people, especially children, without consent.',
      ],
    },
    {
      id: 'where-we-are',
      title: 'Where we are now',
      body: [
        'There are no impact numbers on this page, because we have not yet built the systems that would make them trustworthy. Problems, circles and blueprints are still being set up, and those are what the measures depend on.',
        'When we publish the first numbers, they will be small. That is fine. The point is that they will be real.',
      ],
    },
    {
      id: 'checking',
      title: 'How you can check',
      body: [
        'Every measure will link back to the records behind it: the problem pages, circle updates and stories. If a number looks wrong, you will be able to see why, and tell us.',
      ],
    },
  ],
  personas: [
    { key: 'donor', role: 'see what changed, not just what was spent.' },
    { key: 'leader', role: 'know whether your circle’s work is landing.' },
    { key: 'influencer', role: 'report on SevaPremi with numbers you can trust.' },
    { key: 'sevapremi', role: 'see whether the hours you give make a difference.' },
  ],
  today: {
    answer: [
      'Not yet. There is no impact dashboard and no impact numbers to show, by design, until the systems behind them exist.',
      'What runs today, such as the 10-Person Pledge, is counted by hand. Ask us by email and we will tell you what we know and how we counted it.',
    ],
    links: [
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'The first thing SevaPremi counts, by hand.',
      },
      {
        label: 'Zero Mobile Phone for Kids',
        href: '/kids-zero-mobile-phone',
        body: 'A live campaign you can join today.',
      },
      {
        label: 'The SevaPremi Charter',
        href: '/charter',
        body: 'The principles behind the reporting promise.',
      },
    ],
  },
  faqs: [
    {
      q: 'Why not show how many people have signed up?',
      a: 'Sign-ups say who was curious once. People active says who is doing something. We will show the second.',
    },
    {
      q: 'Will impact be shown by locality?',
      a: 'Yes. Each measure will be available for a ward, a district and a state, so you can see what is happening where you live.',
    },
    {
      q: 'Who checks the numbers?',
      a: 'Anyone can, because each number links to its records. We will also invite an independent review once there is enough data to review.',
    },
  ],
  siblings: [
    {
      label: 'Impact Stories',
      href: '/stories',
      body: 'The individual accounts behind the numbers.',
    },
    {
      label: 'Missions',
      href: '/missions',
      body: 'Where shared measures matter most.',
    },
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'Where problems closed will be counted.',
    },
  ],
};
