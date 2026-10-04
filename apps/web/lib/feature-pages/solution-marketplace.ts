import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/solution-marketplace',
  name: 'Solution Marketplace',
  seo: {
    title: 'Solution Marketplace: proven civic fixes, ready to reuse',
    description:
      'Browse Solution Blueprints by problem, compare them side by side, find an expert to review one and back the innovators behind them. How SevaPremi’s Solution Marketplace will work.',
  },
  indexed: true,
  h1: 'Proven fixes for civic problems, ready to reuse.',
  promise:
    'Somewhere in India, someone has already fixed the problem on your street. The Solution Marketplace will put those fixes in one place, so you can find one, compare it with others and get help applying it where you live.',
  ctas: [
    { kind: 'internal', label: 'What is a blueprint?', href: '/solution-blueprints' },
    {
      kind: 'whatsapp',
      label: 'Ask for a fix on WhatsApp',
      message:
        'I am looking for a proven fix for a local problem.\nThe problem:\nWhere (area and city):',
    },
  ],
  problem: {
    title: 'Every locality starts from zero',
    body: [
      'A ward in one city works out how to get wet waste composted. Two hundred kilometres away, another ward faces the same problem and starts from scratch. The knowledge exists, but it sits in one person’s head, one NGO report or one newspaper story.',
      'The marketplace is where that knowledge is collected, checked and made easy to reuse. It is called a marketplace because you choose between options, not because it is a shop. Most blueprints will be free.',
    ],
  },
  steps: {
    title: 'How you will use it',
    items: [
      {
        title: 'Browse by problem',
        body: 'Start from the problem you face. The marketplace shows every blueprint that has addressed it, filtered by category and tags.',
      },
      {
        title: 'Compare',
        body: 'See blueprints side by side: cost, time, people needed, where they have worked and what went wrong.',
      },
      {
        title: 'Find an expert',
        body: 'Ask a Solution Expert to review a blueprint against your locality before you commit people or money.',
      },
      {
        title: 'Back an innovator',
        body: 'Some fixes depend on a product or tool. Find the innovator behind it and support them directly.',
      },
    ],
  },
  sections: [
    {
      id: 'four-parts',
      title: 'The four parts of the marketplace',
      body: ['The marketplace is a hub. Each of its parts has a page of its own.'],
      items: [
        {
          title: 'Solution Blueprints',
          body: 'The recipes: what to do, step by step, with cost, time, people, pitfalls and proof.',
          href: '/solution-blueprints',
        },
        {
          title: 'Solution Experts',
          body: 'The reviewers who check a blueprint will work in a new place.',
          href: '/solution-experts',
        },
        {
          title: 'Solution Innovators',
          body: 'The ventures and tools that make some fixes cheaper or faster.',
          href: '/solution-innovators',
        },
        {
          title: 'Subject Experts',
          body: 'Specialists who write blueprints, mentor circles and answer questions.',
          href: '/experts',
        },
      ],
    },
    {
      id: 'comparing',
      title: 'What you will be able to compare',
      bullets: [
        'Rough cost, and who usually pays: residents, a CSR budget, a scheme or nobody.',
        'Time from start to a visible result.',
        'The number and kind of people needed.',
        'Where it has worked, and where it has not.',
        'Whether an expert has reviewed it, and when.',
      ],
    },
    {
      id: 'fair-rules',
      title: 'Fair rules',
      body: [
        'Blueprints are ranked by evidence and fit, not by who pays. No one can buy a higher place. Innovators can list the tool a blueprint depends on, but a blueprint cannot exist only to sell a product.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'find a fix for the problem in front of you.' },
    { key: 'leader', role: 'pick a tested approach before asking people to give time.' },
    { key: 'expert', role: 'review and improve the blueprints in your field.' },
    { key: 'innovator', role: 'show where your tool has helped, with evidence.' },
    { key: 'influencer', role: 'point your audience to fixes that work.' },
  ],
  today: {
    answer: [
      'Not yet. The marketplace has no blueprints online today, because each one has to be written up and reviewed first.',
      'If you need a fix now, message us the problem on WhatsApp. If we know of an approach that has worked elsewhere, or someone who has tried it, we will tell you.',
    ],
    links: [
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Send a fix you have seen work. It could be the first blueprint.',
      },
      {
        label: 'Become a SevaMentor',
        href: '/be-a-seva-mentor',
        body: 'Experts can start guiding local leaders today.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Bring a campus or company together to work on local problems.',
      },
    ],
  },
  faqs: [
    {
      q: 'Will I have to pay for a blueprint?',
      a: 'Most blueprints will be free to read and use. Where a fix needs a paid product or service, the blueprint will say so plainly and show free alternatives where they exist.',
    },
    {
      q: 'Who decides which blueprints are listed?',
      a: 'Blueprints go through an editorial review and, where possible, a check by a Solution Expert. The review is about clarity and evidence, not about who wrote it.',
    },
    {
      q: 'How is this different from searching online?',
      a: 'Each blueprint is written in the same format, linked to real problems, and honest about cost, effort and failure. Search results rarely tell you what went wrong.',
    },
  ],
  siblings: [
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The anatomy of a blueprint and how it is reviewed.',
    },
    {
      label: 'Solution Experts',
      href: '/solution-experts',
      body: 'The reviewers who check a fix will work here.',
    },
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'The problems that blueprints are matched to.',
    },
  ],
  waitlist: { topic: 'solution-marketplace', label: 'the Solution Marketplace' },
};
