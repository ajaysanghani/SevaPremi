import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/localities',
  name: 'Localities',
  seo: {
    title: 'Localities: SevaPremi in all 28 states and 8 union territories',
    description:
      'How SevaPremi is organised by state, district and ward, the free weekly Locality Digest, and how to bring SevaPremi to your ward. Lists every state and union territory of India.',
  },
  indexed: true,
  h1: 'SevaPremi, one locality at a time.',
  promise:
    'Every problem, circle and gathering on SevaPremi belongs to a place. Localities are how we organise that: state, then district, then ward. You will see what is happening where you live, not everywhere at once.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Bring SevaPremi to your ward',
      message: 'I would like to bring SevaPremi to my ward.\nWard or area:\nCity:\nState:',
    },
    { kind: 'internal', label: 'Host a Sneh Milan', href: '/sneh-milan' },
  ],
  problem: {
    title: 'Local means local',
    body: [
      'A national feed of problems is overwhelming and mostly irrelevant. What you need to know is what is wrong on your street, who nearby is working on it and what is happening this weekend within walking distance.',
      'Organising everything by locality keeps SevaPremi useful, and keeps attention where you can actually act.',
    ],
  },
  steps: {
    title: 'How localities are organised',
    items: [
      {
        title: 'State or union territory',
        body: 'The widest level. Missions and state schemes live here.',
      },
      { title: 'District', body: 'Where most public offices and many NGOs are organised.' },
      {
        title: 'Ward or panchayat',
        body: 'The everyday level. Problems, circles and gatherings belong to a ward.',
      },
    ],
  },
  sections: [
    {
      id: 'regions',
      title: 'Every state and union territory',
      body: [
        'SevaPremi is open to people in all of India. District and ward pages will come later, as people in each place start using it.',
      ],
      slot: { kind: 'regions' },
    },
    {
      id: 'digest',
      title: 'The Locality Digest',
      body: [
        'The Locality Digest will be a free weekly email for your ward: new problems, problems solved, circles looking for people and gatherings coming up. Short enough to read in two minutes, and only about where you live.',
        'You will choose your ward and what you want in it, and you can stop it with one click.',
      ],
    },
    {
      id: 'bring-it',
      title: 'Bringing SevaPremi to your ward',
      body: [
        'SevaPremi grows where people ask for it. A ward becomes active when a few residents start: hosting a gathering, reporting the first problems and finding a Saathi or a local leader to anchor the work.',
      ],
      bullets: [
        'Message us your ward, city and state.',
        'Host a first Sneh Milan to meet neighbours who care.',
        'Report two or three real problems from your ward.',
        'Find someone willing to anchor the work, or train as a Saathi yourself.',
      ],
      links: [{ label: 'Saathi Fellowship', href: '/be-a-sevapremi-saathi' }],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'see only what is happening where you live.' },
    { key: 'leader', role: 'bring SevaPremi to your ward and anchor it.' },
    { key: 'connector', role: 'link neighbouring wards that face the same problems.' },
    { key: 'donor', role: 'focus support on the districts you care about.' },
  ],
  today: {
    answer: [
      'Not as locality pages yet. District and ward pages and the Locality Digest are not online.',
      'You can still start in your ward today. Don’t see your ward yet? Message us to bring SevaPremi there, and host a first gathering with the Sneh Milan formats.',
    ],
    links: [
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'The usual first step in a new ward.',
      },
      {
        label: 'Saathi Fellowship',
        href: '/be-a-sevapremi-saathi',
        body: 'Train to lead SevaPremi in one defined area.',
      },
      {
        label: 'SevaPremi for RWAs',
        href: '/stakeholders/rwa',
        body: 'How resident groups bring SevaPremi to their area.',
      },
    ],
  },
  faqs: [
    {
      q: 'Is SevaPremi active in my state?',
      a: 'SevaPremi is open everywhere in India, and anyone can start in their ward today. Activity grows ward by ward as residents take the first steps.',
    },
    {
      q: 'What if I live in a village?',
      a: 'Villages work the same way, with the gram panchayat in place of the ward. Many fixes are simpler where everyone already knows each other.',
    },
    {
      q: 'Will you show my exact location?',
      a: 'No. SevaPremi uses ward or panchayat level only. Your street address is never shown.',
    },
  ],
  siblings: [
    {
      label: 'Local Circles',
      href: '/local-circles',
      body: 'Interest circles that meet in your locality.',
    },
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'Problems will be listed by locality.',
    },
    {
      label: 'Organizations',
      href: '/organizations',
      body: 'The groups that serve each locality.',
    },
  ],
  waitlist: {
    topic: 'localities',
    label: 'SevaPremi',
    title: 'Don’t see your ward yet?',
    body: 'Message us to bring SevaPremi there. We will tell you who else nearby has asked, and help you take the first step.',
  },
};
