import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/solution-innovators',
  name: 'Solution Innovators',
  seo: {
    title: 'Solution Innovators: ventures that make civic fixes cheaper',
    description:
      'The ventures and tools behind SevaPremi Solution Blueprints. Who qualifies as a Solution Innovator, what they get, and the no-sales-pitch rule.',
  },
  indexed: true,
  h1: 'The ventures and tools that make civic fixes cheaper and faster.',
  promise:
    'Some local fixes depend on a product: a low-cost water filter, a composting unit, an app that maps streetlights. Solution Innovators are the people who build them, listed alongside the blueprints their work makes possible.',
  ctas: [
    {
      kind: 'email',
      label: 'Tell us about your venture',
      subject: 'Solution Innovator',
      body: 'Venture or tool:\nThe problem it addresses:\nWhere it is in use:\nEvidence it works:',
    },
    { kind: 'internal', label: 'For impact investors', href: '/stakeholders/investor' },
  ],
  problem: {
    title: 'Good tools, hard to find',
    body: [
      'An RWA wants to compost its wet waste. It has heard there are machines, pits and services, but has no way to tell which ones work, which are affordable and which are just good marketing. A small venture with a genuinely better product cannot reach the thousand RWAs who need it.',
      'Linking tools to blueprints solves both sides. The RWA finds a tested approach and the tool it depends on. The venture is found through evidence, not advertising.',
    ],
  },
  steps: {
    title: 'How it will work',
    items: [
      {
        title: 'Apply with evidence',
        body: 'Tell us what your product does, where it is in use and how you know it works.',
      },
      {
        title: 'Link to a blueprint',
        body: 'Your tool is listed on the blueprints that rely on it, with its cost and any alternatives.',
      },
      {
        title: 'Get found by teams',
        body: 'Action Circles applying the blueprint see your tool, and can ask you questions directly.',
      },
      {
        title: 'Report results',
        body: 'Where your tool is used, results are recorded on the blueprint, good or bad.',
      },
    ],
  },
  sections: [
    {
      id: 'who-qualifies',
      title: 'Who qualifies',
      bullets: [
        'Startups, social enterprises, makers and research teams with a working product or service.',
        'The product addresses a civic or community problem in one of SevaPremi’s categories.',
        'It is already in use somewhere, with evidence you can share.',
        'Pricing is published, and a version is affordable for community groups.',
      ],
    },
    {
      id: 'what-they-get',
      title: 'What innovators get',
      bullets: [
        'A listing on every blueprint your tool supports.',
        'Direct questions from the teams applying those blueprints.',
        'Honest field results that help you improve the product.',
        'A route to funders and impact investors who follow the marketplace.',
      ],
      links: [
        { label: 'SevaPremi for investors', href: '/stakeholders/investor' },
        { label: 'Solution Blueprints', href: '/solution-blueprints' },
      ],
    },
    {
      id: 'no-sales-pitch',
      title: 'The no-sales-pitch rule',
      body: [
        'Innovators are listed for what their tool does, not for what they say about it. Listings are plain: what it is, what it costs, where it has been used and what the results were. No adjectives, no discount codes, no paid placement.',
        'Innovators may not message residents or circles who have not asked. A blueprint that only works with one paid product must say so, and list free or cheaper alternatives where they exist. Breaking these rules ends a listing.',
      ],
    },
  ],
  personas: [
    { key: 'innovator', role: 'get your tool in front of the teams who need it, on evidence.' },
    { key: 'leader', role: 'find tools that have actually worked in localities like yours.' },
    { key: 'donor', role: 'fund the tools behind fixes that are proven.' },
    { key: 'sevapremi', role: 'see the real cost of a fix, tools included.' },
  ],
  today: {
    answer: [
      'Not yet. There are no listings online, because listings hang off blueprints, and blueprints are still being reviewed.',
      'You can tell us about your venture by email now. We will contact you when blueprints in your area of work are being prepared.',
    ],
    links: [
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Test your product with students, employees and residents.',
      },
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Have a method rather than a product? Send it as an idea.',
      },
      {
        label: 'Find your role',
        href: '/stakeholders',
        body: 'See every way organisations take part in SevaPremi.',
      },
    ],
  },
  faqs: [
    {
      q: 'Does it cost anything to be listed?',
      a: 'No. Listings are free and cannot be bought. That is what keeps them trustworthy.',
    },
    {
      q: 'Can a for-profit company be a Solution Innovator?',
      a: 'Yes. What matters is that the product works, is honestly priced and is affordable for community groups in at least one form.',
    },
    {
      q: 'What if field results are poor?',
      a: 'They are recorded as they are. You can respond, and improved versions can be re-tested. Hiding poor results would make every listing worthless.',
    },
  ],
  siblings: [
    {
      label: 'Solution Marketplace',
      href: '/solution-marketplace',
      body: 'Where blueprints, experts and tools come together.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The fixes your tool can be linked to.',
    },
    {
      label: 'Solution Experts',
      href: '/solution-experts',
      body: 'The reviewers who check blueprints, tools included.',
    },
  ],
  waitlist: { topic: 'solution-innovators', label: 'Solution Innovators' },
};
