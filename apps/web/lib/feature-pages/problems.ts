import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/problems',
  name: 'Problem Directory',
  seo: {
    title: 'Problem Directory: report and track local problems',
    description:
      'How SevaPremi will list every local problem once, let neighbours confirm it and track it until it is solved. Report a problem on WhatsApp today.',
  },
  indexed: true,
  h1: 'Every local problem, named once and tracked until it’s solved.',
  promise:
    'A broken streetlight, a choked drain, a school with no clean water. The Problem Directory will give each one a single shared page that neighbours confirm, solvers pick up and everyone can follow to the end.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Report a problem on WhatsApp',
      message:
        'I want to report a local problem.\nWhat is wrong:\nWhere (area and city):\nSince when:',
    },
    { kind: 'internal', label: 'See problem categories', href: '/problem-categories' },
  ],
  problem: {
    title: 'Complaints scatter. Problems stay.',
    body: [
      'Most local problems are reported many times and solved rarely. One neighbour posts in the society WhatsApp group, another tags the corporation online, a third calls a helpline. Each complaint lands somewhere different, so nobody can see how many people are affected, how long it has gone on, or whether anyone is already working on it.',
      'The Problem Directory fixes the bookkeeping first. One problem gets one page. Every new report of the same thing adds to that page instead of starting again. That shared record is what lets the right people act, and lets everyone else see whether they did.',
    ],
  },
  steps: {
    title: 'How it works',
    items: [
      {
        title: 'Report',
        body: 'You describe what is wrong, where, and since when. A photo helps. You do not need to know whose job it is to fix it.',
      },
      {
        title: 'Neighbours confirm',
        body: 'People nearby confirm the problem is real and still there. Confirmation keeps the directory honest and shows how many people it affects.',
      },
      {
        title: 'Match a blueprint and solvers',
        body: 'The problem is matched to a Solution Blueprint that has worked elsewhere, and to the solvers who can apply it: an RWA, an NGO, a ward office, a school.',
      },
      {
        title: 'An Action Circle acts',
        body: 'A small local team takes the problem on, follows the blueprint and posts progress until the problem is closed, or honestly marked as stalled.',
      },
    ],
  },
  sections: [
    {
      id: 'problem-page',
      title: 'What a problem page will show',
      body: ['Each problem page is meant to answer the questions people ask before they help.'],
      bullets: [
        'What is wrong, in plain words, and the locality it belongs to.',
        'How many neighbours have confirmed it, and when it was first reported.',
        'Its category and tags, so similar problems elsewhere can be found.',
        'Any Solution Blueprint that matches it, and who is working on it.',
        'Progress updates and the outcome: solved, stalled or still open.',
      ],
      links: [
        { label: 'Problem Categories', href: '/problem-categories' },
        { label: 'Tags', href: '/tags' },
      ],
    },
    {
      id: 'good-report',
      title: 'What makes a good report',
      body: [
        '“Garbage everywhere” is hard to act on. “The bin at the corner of 4th Cross has not been cleared for nine days and is spilling onto the road” tells a solver exactly where to go and what done looks like. Be specific about the place, the problem and how long it has lasted.',
        'Describe the problem, not a person. Do not name or photograph private individuals, and do not share anyone’s phone number or address. Problems are about places and systems.',
      ],
    },
    {
      id: 'what-it-is-not',
      title: 'What the directory is not',
      body: [
        'It is not an emergency service. If someone is in danger, call 112 first. Our Crisis Helplines page lists the national numbers.',
        'It does not replace official grievance channels either. When a problem belongs to a public body, the directory will point you to the right office and help neighbours raise it together, so one complaint carries the weight of many.',
      ],
      links: [{ label: 'Crisis Helplines', href: '/crisis' }],
    },
  ],
  personas: [
    {
      key: 'sevapremi',
      role: 'report what you see on your street and confirm what your neighbours report.',
    },
    { key: 'leader', role: 'see every open problem in your ward or society in one list.' },
    {
      key: 'expert',
      role: 'spot problems your knowledge can solve and point to the right blueprint.',
    },
    { key: 'donor', role: 'fund fixes for problems that many people have confirmed.' },
    {
      key: 'influencer',
      role: 'follow a problem from report to result, and tell the story honestly.',
    },
  ],
  today: {
    answer: [
      'Not as a website yet. Problem pages, confirmations and search are still being built, so you cannot browse or report problems on this site today.',
      'You can report a problem right now on WhatsApp. The SevaPremi team logs reports by hand and groups duplicates, so the directory starts with real problems from real localities when it opens.',
    ],
    links: [
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Already know how to fix something near you? Send the idea, not just the problem.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Most problems get solved by neighbours who already know each other. Start there.',
      },
      {
        label: 'Find your role',
        href: '/stakeholders',
        body: 'See how residents, RWAs, NGOs and local bodies each take part.',
      },
    ],
  },
  faqs: [
    {
      q: 'Can I report a problem anonymously?',
      a: 'Yes. On WhatsApp we see your number, but we never publish it or share it with solvers without asking you. Problem pages will show the problem, not the person who reported it.',
    },
    {
      q: 'What kinds of problems belong here?',
      a: 'Civic and community problems that affect more than one household: water, waste, roads, safety, health, schools, the environment and more. Personal disputes and emergencies do not belong here.',
    },
    {
      q: 'Who decides when a problem is solved?',
      a: 'The people affected. A problem is closed when neighbours confirm the fix is in place. If work stops, the problem is marked as stalled rather than quietly dropped.',
    },
    {
      q: 'Will SevaPremi fix the problem for me?',
      a: 'No. SevaPremi connects the people who can fix it: neighbours, solvers, experts and the public body responsible. The fixing is done locally, by people you can meet.',
    },
  ],
  siblings: [
    {
      label: 'Problem Categories',
      href: '/problem-categories',
      body: 'The ten kinds of problem, with sub-categories and typical solvers.',
    },
    {
      label: 'Tags',
      href: '/tags',
      body: 'Themes such as #monsoon or #seniors that cut across categories.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The reviewed recipes that problems get matched to.',
    },
  ],
  waitlist: { topic: 'problems', label: 'the Problem Directory' },
};
