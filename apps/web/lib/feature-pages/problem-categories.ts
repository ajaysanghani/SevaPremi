import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/problem-categories',
  name: 'Problem Categories',
  seo: {
    title: 'Problem Categories: the ten kinds of local problem',
    description:
      'Water, waste, roads, safety, health, education, environment, digital well-being, livelihoods and governance: SevaPremi’s problem categories, sub-categories and typical solvers.',
  },
  indexed: true,
  h1: 'Find the kind of problem you care about.',
  promise:
    'Every problem on SevaPremi will sit in one of ten categories. Each category has a few sub-categories and the solvers who usually fix that kind of problem, so you can go straight to the part you know best.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Report a problem on WhatsApp',
      message:
        'I want to report a local problem.\nCategory (if you know it):\nWhat is wrong:\nWhere (area and city):',
    },
    { kind: 'internal', label: 'How the directory works', href: '/problems' },
  ],
  problem: {
    title: 'Why categories matter',
    body: [
      'A water engineer should not have to scroll past potholes to find a leaking pipeline. A parent worried about screen time should not have to search for the right word. Categories let each person find the problems they can help with, and let a fix for one locality be found by the next.',
    ],
  },
  sections: [
    {
      id: 'water',
      title: 'Water',
      body: [
        'Sub-categories: drinking-water supply, leaks and contamination, drainage and waterlogging. Typical solvers: the municipal water department, RWAs and water-quality experts.',
      ],
    },
    {
      id: 'waste',
      title: 'Waste',
      body: [
        'Sub-categories: missed collection, segregation at source, open dumping and burning. Typical solvers: the ward sanitation office, waste-picker collectives and RWAs.',
      ],
    },
    {
      id: 'roads-and-transport',
      title: 'Roads and transport',
      body: [
        'Sub-categories: potholes and broken footpaths, streetlights, safe crossings near schools. Typical solvers: the public works department, traffic police and resident groups.',
      ],
    },
    {
      id: 'safety',
      title: 'Safety',
      body: [
        'Sub-categories: dark or unsafe stretches, women’s and children’s safety, fire and building risks. Typical solvers: local police, RWAs and NGOs working on safety. Emergencies go to 112, not here.',
      ],
    },
    {
      id: 'health',
      title: 'Health',
      body: [
        'Sub-categories: access to primary care, mosquito breeding and disease outbreaks, elder and disability care. Typical solvers: primary health centres, doctors and health NGOs.',
      ],
    },
    {
      id: 'education',
      title: 'Education',
      body: [
        'Sub-categories: school infrastructure, learning gaps, dropouts and out-of-school children. Typical solvers: school management committees, teachers, colleges and volunteers.',
      ],
    },
    {
      id: 'environment',
      title: 'Environment',
      body: [
        'Sub-categories: trees and green cover, lakes and rivers, air and noise pollution. Typical solvers: environmental groups, the forest or pollution-control office and schools.',
      ],
    },
    {
      id: 'digital-well-being',
      title: 'Digital well-being',
      body: [
        'Sub-categories: children and phones, screen addiction in adults, online fraud and scams. Typical solvers: parents, schools, counsellors and cyber-crime cells. This is where SevaPremi started, with Smart Human and Zero Mobile Phone for Kids.',
      ],
      links: [
        { label: 'Smart Human', href: '/smart-human' },
        { label: 'Zero Mobile Phone for Kids', href: '/kids-zero-mobile-phone' },
      ],
    },
    {
      id: 'livelihoods',
      title: 'Livelihoods',
      body: [
        'Sub-categories: local jobs and skills, informal and street vendors, self-help groups and small makers. Typical solvers: SHG federations, local businesses and skilling NGOs.',
      ],
    },
    {
      id: 'governance',
      title: 'Governance',
      body: [
        'Sub-categories: access to government schemes, unresponsive offices, public records and ward meetings. Typical solvers: elected representatives, ward offices and civic NGOs.',
      ],
    },
    {
      id: 'choosing',
      title: 'When a problem fits two categories',
      body: [
        'Many do. A garbage heap that breeds mosquitoes is both waste and health. Pick the category of the cause, here waste, and add a tag for the effect. Tags exist for exactly this, so the problem still shows up for people who follow health.',
        'If you are not sure, leave the category blank when you report. We will file it, and a neighbour or expert can suggest a better fit later.',
      ],
      links: [{ label: 'How tags work', href: '/tags' }],
    },
  ],
  personas: [
    {
      key: 'sevapremi',
      role: 'find the problems on your street by the kind of thing that is wrong.',
    },
    { key: 'expert', role: 'follow the one category your training covers.' },
    { key: 'leader', role: 'see which kinds of problem your ward reports most.' },
    { key: 'donor', role: 'fund the category your organisation exists for.' },
  ],
  today: {
    answer: [
      'Not as live listings yet. Category pages with real problems need the Problem Directory, which is still being built.',
      'What you see here is the working taxonomy. You can report a problem in any category on WhatsApp today, and it will be filed under these headings when the directory opens.',
    ],
    links: [
      {
        label: 'Zero Mobile Phone for Kids',
        href: '/kids-zero-mobile-phone',
        body: 'A live campaign in the digital well-being category you can join now.',
      },
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'Ten people, one promise about phones. It works today, by WhatsApp.',
      },
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Know a fix for a problem in one of these categories? Send it in.',
      },
    ],
  },
  faqs: [
    {
      q: 'Why only ten categories?',
      a: 'Few enough to remember, broad enough to hold almost every local problem. Detail lives in sub-categories and tags, which can grow without making the top level harder to use.',
    },
    {
      q: 'Can I suggest a new sub-category?',
      a: 'Yes. Email or WhatsApp us with the sub-category and two or three real problems that would belong in it.',
    },
    {
      q: 'Is a typical solver the only one who can help?',
      a: 'No. It is the solver most often responsible or most able to act. Anyone can help with any problem, and many fixes need several solvers working together.',
    },
  ],
  siblings: [
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'How problems are reported, confirmed and tracked to the end.',
    },
    {
      label: 'Tags',
      href: '/tags',
      body: 'Cross-cutting themes such as seasons, people and places.',
    },
    {
      label: 'Solvers',
      href: '/solvers',
      body: 'The 13 kinds of solver and how each one helps.',
    },
  ],
  waitlist: { topic: 'categories', label: 'Problem Categories' },
};
