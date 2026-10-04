import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/organizations',
  name: 'Organizations',
  seo: {
    title: 'Organizations: a free profile for every NGO, school and public body',
    description:
      'How NGOs, schools, clubs, RWAs and public bodies will get a free, verified SevaPremi profile, what it will show, and how to become a pilot organisation today.',
  },
  indexed: true,
  h1: 'A place for every NGO, school, club and public body that serves a community.',
  promise:
    'Organisations do much of the steady work of fixing local problems. SevaPremi will give each one a free, verified profile, so residents, funders and other organisations can see what you do and where.',
  ctas: [
    {
      kind: 'email',
      label: 'Become a pilot organisation',
      subject: 'Pilot organisation',
      body: 'Organisation name:\nType (NGO, school, RWA, club, public body...):\nCity and areas you work in:\nWhat you work on:',
    },
    { kind: 'internal', label: 'SevaPremi for NGOs', href: '/stakeholders/ngo' },
  ],
  problem: {
    title: 'Hard to find, harder to trust',
    body: [
      'A resident looking for help with a stray-dog problem, a learning gap or a polluted lake rarely knows which local organisations already work on it. Funders struggle to tell active groups from dormant ones. Organisations working on the same street often do not know each other exists.',
      'A verified profile, linked to real problems and real results, fixes all three.',
    ],
  },
  sections: [
    {
      id: 'types',
      title: 'Organisations that will have a profile',
      items: [
        {
          title: 'NGOs and trusts',
          body: 'Registered nonprofits working in one or more localities.',
          href: '/stakeholders/ngo',
        },
        {
          title: 'Schools and colleges',
          body: 'Including student clubs and NSS units.',
          href: '/stakeholders/college',
        },
        {
          title: 'RWAs and community groups',
          body: 'Resident welfare associations, housing societies and mohalla committees.',
          href: '/stakeholders/rwa',
        },
        {
          title: 'Clubs and associations',
          body: 'Service clubs, sports clubs, professional and trade associations.',
        },
        {
          title: 'Public bodies',
          body: 'Ward offices, panchayats, municipal departments and public institutions.',
          href: '/stakeholders/government',
        },
        {
          title: 'Companies',
          body: 'CSR teams and businesses that take part in local fixes.',
          href: '/stakeholders/csr',
        },
      ],
    },
    {
      id: 'profile',
      title: 'What a profile will show',
      bullets: [
        'Who you are, what you work on and the localities you serve.',
        'Your verification status and the date it was checked.',
        'The problems you are working on and the Action Circles you are part of.',
        'Results you have reported, including what did not work.',
        'How to reach you: a public contact you choose, never a personal number.',
      ],
    },
    {
      id: 'verification',
      title: 'How verification will work',
      body: [
        'For registered organisations, we check registration documents against public records. For informal groups such as RWAs or clubs, we check with two independent members of the community they serve.',
        'Verification confirms who you are. It is not an endorsement of your work; that is what reported results are for.',
      ],
    },
    {
      id: 'no-fee',
      title: 'No fee, no ranking for sale',
      body: [
        'Profiles are free and will stay free. Organisations cannot pay to appear higher, to be featured or to hide results. That is what makes the directory worth trusting.',
      ],
    },
  ],
  personas: [
    { key: 'leader', role: 'put your organisation where residents and funders can find it.' },
    { key: 'donor', role: 'find verified groups doing the work you want to fund.' },
    { key: 'sevapremi', role: 'find out who already works on the problem near you.' },
    { key: 'connector', role: 'introduce organisations working on the same street.' },
  ],
  today: {
    answer: [
      'Not yet. Organisation profiles are not online, and there is no directory to search today.',
      'You can become a pilot organisation now by email. Pilot organisations help us shape the profile and verification process, and are among the first listed when it opens.',
    ],
    links: [
      {
        label: 'SevaPremi for NGOs',
        href: '/stakeholders/ngo',
        body: 'How nonprofits take part, in detail.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Host a hub where your organisation works with others.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Meet the residents you serve in an open gathering.',
      },
    ],
  },
  faqs: [
    {
      q: 'Does my organisation need to be registered?',
      a: 'No. Registered and informal groups can both have profiles. They are verified differently, and the profile says which.',
    },
    {
      q: 'Who can edit our profile?',
      a: 'People your organisation nominates. Changes to verified details, such as your name or registration, are checked again.',
    },
    {
      q: 'Can a government office have a profile?',
      a: 'Yes. Public bodies are essential solvers. A profile helps residents bring problems to the right office with the right information.',
    },
  ],
  siblings: [
    {
      label: 'Solvers',
      href: '/solvers',
      body: 'All 13 kinds of solver, organisations included.',
    },
    {
      label: 'Action Circles',
      href: '/action-circles',
      body: 'Where organisations join residents on one fix.',
    },
    {
      label: 'Localities',
      href: '/localities',
      body: 'The places organisations serve.',
    },
  ],
  waitlist: { topic: 'organizations', label: 'organisation profiles' },
};
