import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/solvers',
  name: 'Solvers',
  seo: {
    title: 'Solvers: everyone who can fix a local problem',
    description:
      'The 13 kinds of solver on SevaPremi, from individuals, families and Saathis to NGOs, RWAs, schools, government, funders, startups and media, and how each one helps.',
  },
  indexed: true,
  h1: 'Everyone who can fix a local problem, in one network.',
  promise:
    'No local problem is solved by one kind of person alone. It takes the resident who notices, the group that organises, the expert who advises, the body that has the authority and often someone who pays. SevaPremi calls all of them solvers.',
  ctas: [
    { kind: 'internal', label: 'Find your role', href: '/stakeholders' },
    {
      kind: 'whatsapp',
      label: 'Join as a solver',
      message:
        'I would like to help solve local problems through SevaPremi.\nI am a (resident, NGO, school, business...):\nCity:',
    },
  ],
  problem: {
    title: 'The right solver is usually nearby',
    body: [
      'A school that needs a water filter may have a parent who works for a company with a CSR budget, an RWA next door with a plumber on call and a ward officer who can approve the connection. They have simply never been in the same conversation.',
      'Listing solvers by type, and matching them to problems, is how SevaPremi puts them in that conversation.',
    ],
  },
  sections: [
    {
      id: 'solver-types',
      title: 'The 13 kinds of solver',
      body: ['Each one helps differently. Tap a type to see how it takes part.'],
      items: [
        {
          title: 'Individuals',
          body: 'Notice problems, confirm reports and give a few hours to a fix.',
          href: '/stakeholders/volunteer',
        },
        {
          title: 'Families',
          body: 'Change habits at home, from waste to screen time, and bring the street along.',
          href: '/kids-zero-mobile-phone',
        },
        {
          title: 'Subject experts',
          body: 'Advise on method, review blueprints and mentor local teams.',
          href: '/stakeholders/expert',
        },
        {
          title: 'SevaSaathis',
          body: 'Trained ground leaders who shepherd problems in one defined area.',
          href: '/stakeholders/saathi',
        },
        {
          title: 'NGOs',
          body: 'Bring programmes, field experience and staff to problems in their focus area.',
          href: '/stakeholders/ngo',
        },
        {
          title: 'RWAs and community groups',
          body: 'Organise residents, hold common spaces and speak for a neighbourhood.',
          href: '/stakeholders/rwa',
        },
        {
          title: 'Schools and colleges',
          body: 'Mobilise students and staff, and host fixes on campus.',
          href: '/stakeholders/college',
        },
        {
          title: 'Government and local bodies',
          body: 'Hold the authority, budgets and schemes many fixes depend on.',
          href: '/stakeholders/government',
        },
        {
          title: 'International aid',
          body: 'Fund and advise programmes that scale across regions.',
          href: '/stakeholders/donor',
        },
        {
          title: 'Philanthropists and CSR',
          body: 'Fund proven fixes and the people who run them.',
          href: '/stakeholders/csr',
        },
        {
          title: 'Startups and innovators',
          body: 'Build the tools that make fixes cheaper and faster.',
          href: '/solution-innovators',
        },
        {
          title: 'Service providers and local businesses',
          body: 'Plumbers, electricians, shops and makers who do the work.',
          href: '/stakeholders/business',
        },
        {
          title: 'Media',
          body: 'Report problems and fixes honestly, including what stalled.',
          href: '/stakeholders/media',
        },
      ],
    },
    {
      id: 'working-together',
      title: 'How solvers work together',
      body: [
        'Solvers meet around a problem, not around an organisation. When a problem is matched to a Solution Blueprint, the blueprint lists the roles it needs. Solvers who fit those roles, in or near that locality, are invited to an Action Circle.',
        'Nobody is assigned. Every solver chooses which problems to take on, and can step back at any time.',
      ],
      links: [
        { label: 'Action Circles', href: '/action-circles' },
        { label: 'Solution Blueprints', href: '/solution-blueprints' },
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'see where you fit and who you will work with.' },
    { key: 'leader', role: 'map the solvers around your locality.' },
    { key: 'donor', role: 'fund the solvers closest to the problem.' },
    { key: 'connector', role: 'introduce solvers who should be talking.' },
  ],
  today: {
    answer: [
      'Not as a searchable network yet. Solver profiles and matching are still being built, so you cannot browse solvers here today.',
      'Every solver type already has a page explaining how it takes part, and each one has a WhatsApp line to start a conversation with us now.',
    ],
    links: [
      {
        label: 'Find your role',
        href: '/stakeholders',
        body: 'All 17 stakeholder pages, from NGOs to students.',
      },
      {
        label: 'Saathi Fellowship',
        href: '/be-a-sevapremi-saathi',
        body: 'Train to become a ground leader for your area.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Bring several kinds of solver together on one campus.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I have to belong to an organisation to be a solver?',
      a: 'No. Individuals and families are solvers too, and most fixes start with them.',
    },
    {
      q: 'What is the difference between a solver and an organisation?',
      a: 'Solver is the role: anyone who helps fix a problem. Organisations are one kind of solver, with their own profile page that shows who they are and what they work on.',
    },
    {
      q: 'Can a government office really take part?',
      a: 'Yes. Ward offices, panchayats and departments are solvers, often the essential ones. SevaPremi helps residents bring a problem to them clearly, with the evidence they need to act.',
    },
  ],
  siblings: [
    {
      label: 'Organizations',
      href: '/organizations',
      body: 'How NGOs, schools and public bodies get a profile.',
    },
    {
      label: 'Subject Experts',
      href: '/experts',
      body: 'The specialists among solvers, by domain.',
    },
    {
      label: 'Members',
      href: '/members',
      body: 'The individual people behind every fix.',
    },
  ],
  waitlist: { topic: 'solvers', label: 'the solver network' },
};
