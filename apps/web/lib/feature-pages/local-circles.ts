import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/local-circles',
  name: 'Local Circles',
  seo: {
    title: 'Local Circles: readers, walkers, cooks and meditators near you',
    description:
      'Local Circles are interest and meetup groups in your neighbourhood: reading, walking, cooking, meditation and more. How they start, how they grow into civic action, and the Sneh Milan formats you can use today.',
  },
  indexed: true,
  h1: 'Find your people nearby: readers, walkers, cooks, meditators.',
  promise:
    'A Local Circle is a small group of neighbours who meet regularly around something they enjoy. No agenda, no fixing required. Just people on the same street getting to know each other.',
  ctas: [
    { kind: 'internal', label: 'See Sneh Milan formats', href: '/sneh-milan' },
    { kind: 'community', label: 'Join the WhatsApp community' },
  ],
  problem: {
    title: 'Neighbours who never meet',
    body: [
      'Many of us live closer to strangers than ever. We share walls and lifts with people whose names we do not know. When something goes wrong on the street, there is nobody to call and no trust to draw on.',
      'Local Circles rebuild that trust slowly, through ordinary things done together.',
    ],
  },
  steps: {
    title: 'How a circle starts',
    items: [
      {
        title: 'Pick an interest',
        body: 'Books, morning walks, cooking, board games, meditation, gardening. Something you would do anyway.',
      },
      {
        title: 'Choose a format',
        body: 'Use a Sneh Milan format, such as a reading circle or a potluck, so you do not have to invent one.',
      },
      {
        title: 'Invite five people',
        body: 'Neighbours, colleagues, parents from the school gate. Small is better for a first meeting.',
      },
      {
        title: 'Meet again',
        body: 'Set the next date before you leave. A circle is a circle once it meets a second time.',
      },
    ],
  },
  sections: [
    {
      id: 'kinds',
      title: 'Kinds of circle',
      items: [
        {
          title: 'Reading circle',
          body: 'A book a month, shared over chai.',
          href: '/sneh-milan/formats/reading-circle',
        },
        {
          title: 'Potluck',
          body: 'One table, many kitchens.',
          href: '/sneh-milan/formats/potluck',
        },
        {
          title: 'Board game circle',
          body: 'Carrom, chess and cards.',
          href: '/sneh-milan/formats/board-game',
        },
        {
          title: 'Open mic',
          body: 'A warm, low-stakes stage.',
          href: '/sneh-milan/formats/open-mic',
        },
        {
          title: 'Walking and fitness',
          body: 'Morning walks, yoga in the park, a weekend cycle ride.',
        },
        { title: 'Meditation and quiet', body: 'Sitting together in silence, then tea.' },
      ],
    },
    {
      id: 'into-action',
      title: 'From interest to civic action',
      body: [
        'Circles are not meant to become committees. But once people know each other, problems get noticed and talked about. A walking circle sees the broken footpath every morning. A parents’ reading circle starts asking about the library.',
        'When a circle wants to fix something, it can become, or seed, an Action Circle with a blueprint and a plan. Many of the most reliable Action Circles will start this way.',
      ],
      links: [{ label: 'Action Circles', href: '/action-circles' }],
    },
    {
      id: 'good-circle',
      title: 'What keeps a circle going',
      bullets: [
        'A regular rhythm: same day, same place, every week or month.',
        'A host who sends the reminder, rotating if possible.',
        'No cost, or a cost everyone can afford.',
        'Open to newcomers, with a simple way to bring a friend.',
        'Phones away while you meet. It changes the conversation.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'find people nearby who like what you like.' },
    { key: 'connector', role: 'host the circle that brings a street together.' },
    { key: 'leader', role: 'grow trust before you ask anyone to act.' },
    { key: 'influencer', role: 'start a circle around something you already share.' },
  ],
  today: {
    answer: [
      'Partly. There is no circle directory or sign-up on the site yet, so you cannot search for circles near you.',
      'You can start one today. The Sneh Milan formats give you a ready plan for a first gathering, and the WhatsApp community is where hosts share what worked.',
    ],
    links: [
      {
        label: 'Sneh Milan',
        href: '/sneh-milan',
        body: 'Eight ready formats for a first gathering.',
      },
      {
        label: 'Reading Circle format',
        href: '/sneh-milan/formats/reading-circle',
        body: 'The simplest circle to start.',
      },
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'A good first thing for a new circle to do together.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I need permission to start a circle?',
      a: 'No. Meet in a home, a park or a café. If you use a society hall or a public space, check its rules first.',
    },
    {
      q: 'How is a Local Circle different from a Sneh Milan?',
      a: 'A Sneh Milan is a single gathering, often open to anyone. A Local Circle is the group that keeps meeting afterwards.',
    },
    {
      q: 'Can children come?',
      a: 'Yes, with a parent or guardian. Many circles, such as reading and board games, work well for families.',
    },
  ],
  siblings: [
    {
      label: 'Action Circles',
      href: '/action-circles',
      body: 'When a circle decides to fix something.',
    },
    {
      label: 'Sneh Milan',
      href: '/sneh-milan',
      body: 'Open neighbourhood gatherings and their formats.',
    },
    {
      label: 'Members',
      href: '/members',
      body: 'Who the people in these circles are.',
    },
  ],
  waitlist: { topic: 'local-circles', label: 'Local Circles' },
};
