import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/solution-blueprints',
  name: 'Solution Blueprints',
  seo: {
    title: 'Solution Blueprints: reviewed recipes for civic fixes',
    description:
      'What a SevaPremi Solution Blueprint is: problem, steps, cost, time, people, pitfalls and proof, reviewed by an editor and an expert. What “verified” means, and how to submit one.',
  },
  indexed: true,
  h1: 'A recipe for a civic fix that has already worked somewhere.',
  promise:
    'A Solution Blueprint is a short, structured write-up of how a local problem was actually solved: what was done, in what order, what it cost, who it took and what went wrong. Written so the next locality can do it again.',
  ctas: [
    {
      kind: 'email',
      label: 'Submit a blueprint',
      subject: 'Solution Blueprint submission',
      body: 'The problem:\nWhere it was solved (area and city):\nWhat was done, step by step:\nRough cost and time:\nPeople involved (roles, not names):\nWhat went wrong:\nProof (photos, reports or links):',
    },
    { kind: 'internal', label: 'Browse the marketplace', href: '/solution-marketplace' },
  ],
  problem: {
    title: 'Success stories are not instructions',
    body: [
      'A newspaper story says a ward cleaned up its lake. It rarely says how many people it took, who had to give permission, what it cost, or what nearly made it fail. Without that, nobody else can repeat it.',
      'A blueprint is the missing manual. It is less inspiring than a story and much more useful.',
    ],
  },
  sections: [
    {
      id: 'anatomy',
      title: 'The anatomy of a blueprint',
      body: [
        'Every blueprint follows the same seven parts, so two fixes for the same problem can be compared.',
      ],
      items: [
        {
          title: 'Problem',
          body: 'The exact problem it solves, its category and tags, and where it has been used.',
        },
        { title: 'Steps', body: 'What to do, in order, with who does each step.' },
        { title: 'Cost', body: 'A rough range, what the money is spent on and who usually pays.' },
        {
          title: 'Time',
          body: 'How long until a visible result, and until the fix is self-sustaining.',
        },
        { title: 'People', body: 'The roles needed and roughly how many hours each one gives.' },
        { title: 'Pitfalls', body: 'What went wrong where it was tried, and how to avoid it.' },
        {
          title: 'Proof',
          body: 'Photos, records or reports that show it worked, and how that was checked.',
        },
      ],
    },
    {
      id: 'example',
      title: 'What a blueprint entry looks like',
      items: [
        {
          badge: 'Example',
          title: 'Pre-monsoon drain clearing by residents',
          body: 'Problem: lanes flood every July. Steps: map blocked drains in May, request a desilting date from the ward office, residents clear inlets on one Sunday. Cost: low. Time: about a month. Pitfalls: waste dumped back into drains within weeks.',
        },
      ],
      body: [
        'This is an illustration of the format, not a reviewed blueprint. Real blueprints will carry their proof and review date.',
      ],
    },
    {
      id: 'review',
      title: 'How blueprints are reviewed',
      body: [
        'Each submission first gets an editorial review for clarity and completeness. If a step is vague or the cost is missing, it goes back to the author.',
        'Then a Solution Expert in the field checks that the method is sound and safe. Where possible, the expert speaks to someone who took part.',
      ],
      links: [{ label: 'About Solution Experts', href: '/solution-experts' }],
    },
    {
      id: 'verified',
      title: 'What “verified” means',
      body: [
        '“Verified” means an editor and an expert have checked the write-up and the evidence behind it, and both are named on the blueprint with the date. It does not guarantee the fix will work everywhere. Every blueprint will say where it has and has not been tried.',
      ],
    },
  ],
  personas: [
    { key: 'leader', role: 'pick a method with known costs before you ask people for time.' },
    { key: 'expert', role: 'write up what you know works, or review what others submit.' },
    { key: 'sevapremi', role: 'apply a fix in your locality with a clear plan.' },
    { key: 'influencer', role: 'share fixes that come with proof, not just a good photo.' },
  ],
  today: {
    answer: [
      'Not as a library yet. No blueprints are published on the site today; the format and review process are being finalised first.',
      'You can submit one by email right now. If you have solved a local problem, or watched one get solved, write it up using the seven parts above.',
    ],
    links: [
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Not tested yet? Send it as an idea instead.',
      },
      {
        label: 'Find your role',
        href: '/stakeholders',
        body: 'See how NGOs, experts and residents take part.',
      },
      {
        label: 'Become a SevaMentor',
        href: '/be-a-seva-mentor',
        body: 'Guide the local leaders who will apply blueprints.',
      },
    ],
  },
  faqs: [
    {
      q: 'Does a blueprint have to be my own work?',
      a: 'No. You can write up a fix you witnessed. Credit the people who did it, by role or with their permission, and say how you know it worked.',
    },
    {
      q: 'Can a failed attempt be a blueprint?',
      a: 'A failed attempt is not a blueprint, but it is valuable. Send it as a story; what stalled often teaches more than what worked.',
    },
    {
      q: 'Can a blueprint recommend a product?',
      a: 'Yes, if the fix genuinely depends on it. The blueprint must say so plainly and list alternatives where they exist. A blueprint cannot exist only to sell something.',
    },
  ],
  siblings: [
    {
      label: 'Solution Marketplace',
      href: '/solution-marketplace',
      body: 'Browse and compare blueprints by problem.',
    },
    {
      label: 'Solution Experts',
      href: '/solution-experts',
      body: 'The reviewers who check each blueprint.',
    },
    {
      label: 'Action Circles',
      href: '/action-circles',
      body: 'The teams who apply a blueprint in one locality.',
    },
  ],
  waitlist: { topic: 'solution-blueprints', label: 'Solution Blueprints' },
};
