import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/crisis',
  name: 'Crisis Helplines',
  seo: {
    title: 'Crisis Helplines: emergency numbers in India',
    description:
      'The national emergency and helpline numbers in India: 112, police 100, fire 101, ambulance 108 and 102, Childline 1098, women 181, cyber fraud 1930, Tele-MANAS 14416, disaster 1078 and Elder Line 14567.',
  },
  indexed: true,
  h1: 'Emergency help in India: the numbers to call first.',
  promise:
    'SevaPremi is not an emergency service. Call 112 first. If someone is in danger, do not message us; call the right number below.',
  ctas: [
    { kind: 'tel', label: 'Call 112', number: '112' },
    { kind: 'internal', label: 'All helplines', href: '/crisis#helplines' },
  ],
  sections: [
    {
      id: 'helplines',
      title: 'National helplines',
      body: [
        'These numbers work across India and are free to call. Tap a number to call it from your phone. 112 connects you to police, fire and ambulance in one call, and works even if you are not sure which service you need.',
      ],
      slot: {
        kind: 'helplines',
        lastChecked: '2026-10-04',
        lines: [
          {
            number: '112',
            label: 'All emergencies',
            note: 'Police, fire and ambulance in one call.',
          },
          { number: '100', label: 'Police' },
          { number: '101', label: 'Fire' },
          { number: '108', label: 'Ambulance', note: 'Emergency medical help.' },
          {
            number: '102',
            label: 'Ambulance',
            note: 'In many states, for pregnant women and infants.',
          },
          { number: '1098', label: 'Children in distress', note: 'Childline, day and night.' },
          { number: '181', label: 'Women in distress', note: 'Women Helpline.' },
          { number: '1930', label: 'Cyber fraud', note: 'Report online financial fraud quickly.' },
          {
            number: '14416',
            label: 'Mental health support',
            note: 'Tele-MANAS, free counselling.',
          },
          { number: '1078', label: 'Disasters', note: 'NDMA disaster helpline.' },
          { number: '14567', label: 'Senior citizens', note: 'Elder Line.' },
        ],
      },
    },
    {
      id: 'when-you-call',
      title: 'When you call',
      bullets: [
        'Say what is happening and whether anyone is hurt.',
        'Give the exact location: building, street, landmark, area and city.',
        'Stay on the line and answer questions. Do not hang up first.',
        'For cyber fraud, call 1930 as soon as possible. Speed matters for stopping payments.',
      ],
    },
    {
      id: 'what-crisis-response-will-add',
      title: 'What Crisis Response will add',
      body: [
        'Helplines handle the emergency. What often goes missing is the help that comes after: finding blood donors, getting food and water to a flooded street, checking on elderly neighbours in a heatwave, or knowing which shelters are open.',
        'SevaPremi Crisis Response will connect verified local volunteers to these needs during floods, heatwaves and other emergencies, alongside official responders and never instead of them. Information will be checked before it is shared, so rumours do not spread faster than help.',
      ],
    },
    {
      id: 'volunteer',
      title: 'How to volunteer',
      body: [
        'Crisis volunteers will need basic training and will work only through official channels and verified requests. If you have first-aid, medical, rescue or logistics experience, or simply want to help your neighbourhood in an emergency, tell us now and we will contact you when training opens.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'keep the right numbers one tap away.' },
    { key: 'expert', role: 'offer medical, rescue or logistics skills for crisis response.' },
    { key: 'leader', role: 'share these numbers with your RWA or community group.' },
    { key: 'connector', role: 'help verified requests reach the right volunteers.' },
  ],
  today: {
    answer: [
      'The helpline list, yes. Every number above works today; call it directly.',
      'Crisis Response, the volunteer network for the help that comes after, is not running yet. SevaPremi cannot dispatch help, and messages to us are not monitored as emergencies.',
    ],
    links: [
      {
        label: 'SevaPremi for volunteers',
        href: '/stakeholders/volunteer',
        body: 'How citizens give time to their locality.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Neighbours who know each other help each other faster in a crisis.',
      },
      {
        label: 'SevaPremi for RWAs',
        href: '/stakeholders/rwa',
        body: 'Resident groups are often first on the scene.',
      },
    ],
  },
  faqs: [
    {
      q: 'Can I message SevaPremi in an emergency?',
      a: 'No. SevaPremi is not an emergency service and cannot dispatch help. Call 112 or the right helpline above.',
    },
    {
      q: 'Are these numbers free?',
      a: 'Yes. National emergency and helpline numbers are free to call from any phone.',
    },
    {
      q: 'What if a number does not connect?',
      a: 'Call 112, which works across India. Some services also have state numbers; your local police station can tell you which apply.',
    },
    {
      q: 'How do I report a wrong number on this page?',
      a: 'Email us. We re-check the list regularly and show the date it was last checked.',
    },
  ],
  siblings: [
    {
      label: 'Help Centre',
      href: '/help',
      body: 'How SevaPremi works, in plain words.',
    },
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'For local problems that are not emergencies.',
    },
    {
      label: 'Localities',
      href: '/localities',
      body: 'How SevaPremi is organised where you live.',
    },
  ],
  waitlist: {
    topic: 'crisis',
    label: 'Crisis Response',
    title: 'Volunteer for Crisis Response',
    body: 'Tell us you want to help in emergencies. We will contact you when training opens. This is not an emergency line.',
  },
};
