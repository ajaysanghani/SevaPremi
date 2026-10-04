import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/experts',
  name: 'Subject Experts',
  seo: {
    title: 'Subject Experts: turn your expertise into local action',
    description:
      'Engineers, doctors, teachers, lawyers and other specialists: the domains SevaPremi needs, and four ways to contribute your knowledge, from writing blueprints to answering questions.',
  },
  indexed: true,
  h1: 'Your expertise, turned into action in someone’s locality.',
  promise:
    'Most civic problems are not mysteries. Someone, somewhere, has the training to solve them. SevaPremi connects that someone, maybe you, with the neighbourhoods that need what you know.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Offer your expertise',
      message:
        'I would like to contribute my expertise to SevaPremi.\nMy field:\nHow I would like to help (author, review, mentor, answer):\nCity:',
    },
    { kind: 'internal', label: 'SevaPremi for experts', href: '/stakeholders/expert' },
  ],
  problem: {
    title: 'Knowledge stays where it is',
    body: [
      'A civil engineer could tell a resident group in ten minutes why its drain keeps flooding. A paediatrician could help a school write a sensible screen-time policy. A lawyer could explain which office a complaint should go to. These conversations rarely happen, because the expert and the community never meet.',
      'SevaPremi makes the introduction, and lets you choose how much to give.',
    ],
  },
  sections: [
    {
      id: 'domains',
      title: 'Domains we need',
      body: ['Every problem category needs specialists. These are the fields we hear about most.'],
      items: [
        {
          title: 'Engineering and urban planning',
          body: 'Water, drainage, roads, buildings, waste systems and public space.',
        },
        {
          title: 'Medicine and public health',
          body: 'Primary care, mental health, nutrition, disease prevention and elder care.',
        },
        {
          title: 'Education and child development',
          body: 'Learning, schools, early childhood and children’s digital well-being.',
        },
        {
          title: 'Law and public administration',
          body: 'Rights, schemes, grievance routes and how local government works.',
        },
        {
          title: 'Environment and agriculture',
          body: 'Trees, lakes, soil, farming and climate adaptation.',
        },
        {
          title: 'Finance, technology and communication',
          body: 'Budgets, livelihoods, data, tools and telling a story well.',
        },
      ],
    },
    {
      id: 'ways-to-contribute',
      title: 'Four ways to contribute',
      items: [
        {
          title: 'Author',
          body: 'Write up a method you know works as a Solution Blueprint, so any locality can reuse it.',
          href: '/solution-blueprints',
        },
        {
          title: 'Review',
          body: 'Check other people’s blueprints for safety, evidence and fit, as a Solution Expert.',
          href: '/solution-experts',
        },
        {
          title: 'Mentor',
          body: 'Guide a local leader or a Saathi Fellow through their first projects, as a SevaMentor.',
          href: '/be-a-seva-mentor',
        },
        {
          title: 'Answer',
          body: 'Take occasional questions from Action Circles in your field, when you have time.',
          href: '/action-circles',
        },
      ],
    },
    {
      id: 'your-terms',
      title: 'On your terms',
      body: [
        'You choose the role, the topics and the time. Some experts answer one question a month. Others mentor a cohort. You can change your mind at any point.',
        'Your name and field can appear on what you contribute. Your phone number and email are never shown publicly, and teams reach you through SevaPremi, not directly, unless you choose otherwise.',
      ],
    },
  ],
  personas: [
    { key: 'expert', role: 'pick a role and the topics you know best.' },
    { key: 'leader', role: 'find a specialist to sanity-check your plan.' },
    { key: 'sevapremi', role: 'get a straight answer from someone trained in the problem.' },
    { key: 'innovator', role: 'have your method reviewed by peers before it spreads.' },
  ],
  today: {
    answer: [
      'Partly. The expert directory and question routing are not online yet, so local teams cannot find you on the site today.',
      'Mentoring already runs: you can become a SevaMentor now. You can also send us a blueprint by email, and register for review or answering roles so we can contact you when they open.',
    ],
    links: [
      {
        label: 'Become a SevaMentor',
        href: '/be-a-seva-mentor',
        body: 'Guide community leaders, starting now.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Bring your institution’s experts to local problems.',
      },
      {
        label: 'SevaPremi for experts',
        href: '/stakeholders/expert',
        body: 'The full picture of how experts take part.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I need a formal qualification?',
      a: 'For reviewing, yes, or equivalent professional experience. For mentoring and answering, deep practical experience can count as much as a degree.',
    },
    {
      q: 'Is this paid work?',
      a: 'No. Expert contributions are voluntary. Contributions are credited by name if you wish.',
    },
    {
      q: 'Can I contribute from outside India?',
      a: 'Yes. Many experts in the diaspora review blueprints and answer questions remotely. The NRIs and diaspora page covers this.',
    },
    {
      q: 'Will I be asked to sell anything or give free consulting to companies?',
      a: 'No. Contributions are for community groups and public-interest projects only.',
    },
  ],
  siblings: [
    {
      label: 'Solution Experts',
      href: '/solution-experts',
      body: 'The reviewer role, in detail.',
    },
    {
      label: 'Solvers',
      href: '/solvers',
      body: 'Every kind of solver experts work alongside.',
    },
    {
      label: 'NRIs and diaspora',
      href: '/stakeholders/diaspora',
      body: 'Contributing your expertise from abroad.',
    },
  ],
  waitlist: { topic: 'experts', label: 'the expert network' },
};
