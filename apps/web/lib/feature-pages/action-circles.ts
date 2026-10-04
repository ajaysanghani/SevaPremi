import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/action-circles',
  name: 'Action Circles',
  seo: {
    title: 'Action Circles: small teams that turn a blueprint into a result',
    description:
      'An Action Circle is 5 to 15 people applying one Solution Blueprint in one locality. Roles, milestones, what “done” means, and what happens when a circle stalls.',
  },
  indexed: true,
  h1: 'Small teams that turn a blueprint into a result.',
  promise:
    'An Action Circle is 5 to 15 people, one blueprint and one locality. It forms around a single problem, follows a plan that has worked elsewhere, and stays together until the problem is fixed or honestly marked as stalled.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Start a circle on WhatsApp',
      message:
        'I would like to start an Action Circle.\nThe problem:\nWhere (area and city):\nPeople already interested (number only):',
    },
    { kind: 'internal', label: 'What is a blueprint?', href: '/solution-blueprints' },
  ],
  problem: {
    title: 'Big groups talk, small teams act',
    body: [
      'A WhatsApp group of 300 residents can agree a problem is terrible and still do nothing about it. Everyone assumes someone else will act. Nobody owns the next step.',
      'Action Circles are deliberately small. Each member has a role, the team has a plan and progress is visible. That is usually enough to get a local fix done.',
    ],
  },
  steps: {
    title: 'How a circle works',
    items: [
      {
        title: 'Pick a problem and a blueprint',
        body: 'A circle forms around one confirmed problem and the Solution Blueprint that best fits it.',
      },
      {
        title: 'Fill the roles',
        body: 'Five to fifteen people take on the roles the blueprint needs. Gaps are posted so others can join.',
      },
      {
        title: 'Work through milestones',
        body: 'The blueprint’s steps become milestones with dates. Progress is posted after each one.',
      },
      {
        title: 'Close or stall honestly',
        body: 'When the fix is in place and neighbours confirm it, the circle closes and writes up what happened.',
      },
    ],
  },
  sections: [
    {
      id: 'roles',
      title: 'Roles in a circle',
      items: [
        { title: 'Anchor', body: 'Keeps the circle moving, runs check-ins and posts progress.' },
        {
          title: 'Liaison',
          body: 'Speaks to the ward office, the RWA or whichever body has authority.',
        },
        { title: 'Doers', body: 'Carry out the steps on the ground, from surveys to clean-ups.' },
        {
          title: 'Adviser',
          body: 'A Solution Expert who answers questions when the team gets stuck.',
          href: '/solution-experts',
        },
      ],
    },
    {
      id: 'milestones',
      title: 'Milestones and what “done” means',
      body: [
        'Every milestone has an owner and a date. A circle posts a short update after each one: what was done, what changed and what is next.',
        'A circle is done when the problem is fixed and at least three neighbours who were not in the circle confirm it. A circle that only finishes its tasks, without the problem going away, is not done.',
      ],
    },
    {
      id: 'stalled',
      title: 'When a circle stalls',
      body: [
        'Some circles stall: a permission is refused, people move away, the money runs out. That is normal. A circle with no update for six weeks is marked as stalled, and the problem goes back to the open list with everything the circle learned.',
        'Stalled circles are not hidden. What stopped them is often the most useful thing the next team can read.',
      ],
      links: [{ label: 'Impact Stories', href: '/stories' }],
    },
  ],
  personas: [
    { key: 'leader', role: 'anchor a circle and keep it moving.' },
    { key: 'sevapremi', role: 'give a few hours a week to one fix you care about.' },
    { key: 'expert', role: 'advise a circle applying a blueprint in your field.' },
    { key: 'connector', role: 'bring the liaison or the missing skill to a circle.' },
  ],
  today: {
    answer: [
      'Not online yet. Circle pages, milestones and progress updates need the Problem Directory and blueprints, which are still being built.',
      'You can start the groundwork now. Message us the problem and how many people are interested; we will share what we know and help you find more people nearby.',
    ],
    links: [
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Most circles start with neighbours who have already met.',
      },
      {
        label: 'Saathi Fellowship',
        href: '/be-a-sevapremi-saathi',
        body: 'Train to anchor circles in your area.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Run several circles from one campus or company.',
      },
    ],
  },
  faqs: [
    {
      q: 'Why 5 to 15 people?',
      a: 'Fewer than five and the work falls on one or two people. More than fifteen and coordination takes more time than the fix.',
    },
    {
      q: 'Can a circle work on a problem without a blueprint?',
      a: 'Yes, but it should write down what it tries. If the fix works, that write-up can become the first blueprint for that problem.',
    },
    {
      q: 'Does a circle need money?',
      a: 'Many fixes need little or none. Where money is needed, the blueprint says how much, and the circle can look for local funders, CSR support or a government scheme.',
    },
  ],
  siblings: [
    {
      label: 'Local Circles',
      href: '/local-circles',
      body: 'Interest and meetup circles, where many Action Circles begin.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The plan every Action Circle follows.',
    },
    {
      label: 'Missions',
      href: '/missions',
      body: 'When many circles apply the same fix across a state.',
    },
  ],
  waitlist: { topic: 'action-circles', label: 'Action Circles' },
};
