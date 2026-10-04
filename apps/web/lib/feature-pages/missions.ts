import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/missions',
  name: 'Missions',
  seo: {
    title: 'Missions: when one locality’s fix should become every locality’s',
    description:
      'SevaPremi Missions scale a proven Solution Blueprint across many localities, starting with Zero Mobile Phone for Kids. How missions are governed, and how CSR and donors back them.',
  },
  indexed: true,
  h1: 'When one locality’s fix should become every locality’s fix.',
  promise:
    'Some fixes are too good to stay in one place. A Mission takes a blueprint that has worked, and helps hundreds of Action Circles apply it across a city, a state or the country, with shared training, shared funding and shared results.',
  ctas: [
    { kind: 'internal', label: 'See the live mission', href: '/kids-zero-mobile-phone' },
    {
      kind: 'email',
      label: 'Back a mission',
      subject: 'Backing a SevaPremi mission',
      body: 'Organisation (if any):\nThe kind of mission you would like to support:\nRegion:',
    },
  ],
  problem: {
    title: 'Good fixes stay small',
    body: [
      'A school that gets its children off phones, or a ward that segregates its waste, usually depends on a few determined people. When they move on, the fix fades, and the next locality never hears about it.',
      'A Mission is how a fix outgrows its founders: a clear blueprint, a network of circles applying it, and enough shared support that each new locality does not start alone.',
    ],
  },
  steps: {
    title: 'How a mission works',
    items: [
      {
        title: 'A proven blueprint',
        body: 'A mission starts only from a blueprint that has worked in more than one locality.',
      },
      {
        title: 'Many circles',
        body: 'Action Circles in each locality apply the blueprint, with the same training and materials.',
      },
      {
        title: 'Shared support',
        body: 'Funders, experts and media support the whole mission, not one circle at a time.',
      },
      {
        title: 'Shared results',
        body: 'Every circle reports the same few measures, so the mission can see what is working where.',
      },
    ],
  },
  sections: [
    {
      id: 'live',
      title: 'Live today',
      items: [
        {
          badge: 'Live',
          title: 'Zero Mobile Phone for Kids',
          body: 'A campaign for parents, schools and communities to keep young children phone-free, together. You can join it today.',
          href: '/kids-zero-mobile-phone',
        },
      ],
    },
    {
      id: 'examples',
      title: 'Examples of what a mission could be',
      body: ['These are illustrations of the idea, not running missions.'],
      items: [
        {
          badge: 'Example',
          title: 'Clean water at every school',
          body: 'Circles in each ward audit school drinking water, fix filters and taps, and set up a maintenance rota with the school.',
        },
        {
          badge: 'Example',
          title: 'Waste-segregated wards',
          body: 'Circles help every household in a ward segregate at source, working with waste pickers and the ward office until collection matches.',
        },
      ],
    },
    {
      id: 'governance',
      title: 'How missions are governed',
      body: [
        'Each mission has a small steering group: the people who wrote the blueprint, a Solution Expert, and representatives of the circles applying it. They decide changes to the blueprint, approve new regions and publish results.',
        'Money raised for a mission is spent on the mission, and how it is spent is reported publicly. A mission that is not working is paused, not quietly continued.',
      ],
    },
    {
      id: 'backing',
      title: 'How CSR teams and donors back a mission',
      body: [
        'Funders can back a whole mission, a region or a set of circles. Support can be money, materials, staff volunteering time or expert hours. Every funder sees the same results the steering group sees.',
        'Funders do not choose which localities are helped first, and cannot put their brand on a mission in a way that hides the community’s own work.',
      ],
      links: [
        { label: 'SevaPremi for CSR', href: '/stakeholders/csr' },
        { label: 'SevaPremi for donors', href: '/stakeholders/donor' },
      ],
    },
  ],
  personas: [
    { key: 'leader', role: 'bring a proven fix to your locality with support behind you.' },
    { key: 'donor', role: 'fund a fix at scale, with shared results.' },
    { key: 'expert', role: 'steer a mission in your field.' },
    { key: 'connector', role: 'bring new localities and partners into a mission.' },
  ],
  today: {
    answer: [
      'One mission is live. Zero Mobile Phone for Kids runs today and you can join it as a parent, school or community.',
      'The wider missions system, with circles, funding and shared results online, is not built yet. If you want to back or propose a mission, email us.',
    ],
    links: [
      {
        label: 'Zero Mobile Phone for Kids',
        href: '/kids-zero-mobile-phone',
        body: 'The live mission. Join as a parent or school.',
      },
      {
        label: 'Smart Human',
        href: '/smart-human',
        body: 'The free talk for adults that goes with it.',
      },
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'Ten people, one promise about phones.',
      },
    ],
  },
  faqs: [
    {
      q: 'Who can propose a mission?',
      a: 'Anyone with a blueprint that has worked in more than one locality. Email us the blueprint and where it has been used.',
    },
    {
      q: 'Is a mission run by SevaPremi?',
      a: 'SevaPremi provides the structure and tools. The work is done by local circles, and the mission is steered by the people closest to it.',
    },
    {
      q: 'Can a government department lead a mission?',
      a: 'A department can be a key partner, and often must be. Missions stay community-led so they survive changes in office.',
    },
  ],
  siblings: [
    {
      label: 'Action Circles',
      href: '/action-circles',
      body: 'The local teams every mission is made of.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The proven fix a mission is built on.',
    },
    {
      label: 'Impact',
      href: '/impact',
      body: 'How results are measured and reported.',
    },
  ],
  waitlist: { topic: 'missions', label: 'Missions' },
};
