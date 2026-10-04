import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/tags',
  name: 'Tags',
  seo: {
    title: 'Tags: themes that cut across every problem category',
    description:
      'How SevaPremi tags work: seasons such as #monsoon, people such as #seniors, places such as #schools and approaches such as #low-cost, across every problem category.',
  },
  indexed: true,
  h1: 'Themes that cut across every category.',
  promise:
    'A category says what kind of problem it is. A tag says what else is true about it: the season it peaks in, the people it hurts most, the place it happens and the kind of fix that suits it.',
  ctas: [
    { kind: 'internal', label: 'See the categories', href: '/problem-categories' },
    {
      kind: 'email',
      label: 'Suggest a tag',
      subject: 'Tag suggestion',
      body: 'Tag:\nWhat it means:\nTwo problems it would fit:',
    },
  ],
  problem: {
    title: 'One problem, many angles',
    body: [
      'Waterlogging outside a school in July is a water problem. It is also a monsoon problem, a children’s problem and a schools problem. A parent, a school principal and a drainage engineer would each search for it differently.',
      'Tags let all three find it. They also let a fix travel: a low-cost, volunteer-led way of clearing drains before the rains is useful in a thousand localities, whatever category they file it under.',
    ],
  },
  steps: {
    title: 'How tags work',
    items: [
      {
        title: 'One category, a few tags',
        body: 'Each problem gets exactly one category and up to five tags. Fewer, well-chosen tags are more useful than many.',
      },
      {
        title: 'Tags come from a shared list',
        body: 'Tags are picked from a curated list so #seniors and #elderly do not split the same theme in two.',
      },
      {
        title: 'Anyone can suggest one',
        body: 'Neighbours and experts can suggest a tag on any problem. Suggestions are reviewed before they appear.',
      },
      {
        title: 'Tags link similar fixes',
        body: 'Following a tag shows problems and Solution Blueprints from every locality that share it.',
      },
    ],
  },
  sections: [
    {
      id: 'seasons',
      title: 'Seasons',
      body: [
        'Some problems arrive on a calendar. Seasonal tags help localities prepare before the peak, not after.',
      ],
      items: [
        {
          title: '#monsoon',
          body: 'Waterlogging, leaks, mosquitoes and road damage that peak in the rains.',
        },
        {
          title: '#heatwave',
          body: 'Water shortages, heat stress and power cuts in the hottest weeks.',
        },
        {
          title: '#winter-smog',
          body: 'Air quality that worsens in the cold months, with stubble and waste burning.',
        },
        { title: '#festivals', body: 'Crowds, noise, waste and traffic around festival days.' },
      ],
    },
    {
      id: 'people',
      title: 'People',
      body: ['Tags for the people a problem hurts most, so those who serve them can find it.'],
      items: [
        {
          title: '#seniors',
          body: 'Problems that hit older residents hardest, from broken footpaths to isolation.',
        },
        { title: '#children', body: 'Safety, schooling, play space and phones.' },
        { title: '#women', body: 'Safety, sanitation, health and access to work.' },
        { title: '#disability', body: 'Ramps, accessible toilets, transport and information.' },
      ],
    },
    {
      id: 'places',
      title: 'Places',
      body: [
        'Tags for where a problem happens. A school gate and a market lane need different solvers.',
      ],
      items: [
        { title: '#schools', body: 'Inside and around schools, including the route to them.' },
        { title: '#markets', body: 'Markets, bazaars and vendor zones.' },
        { title: '#parks', body: 'Parks, playgrounds and open spaces.' },
        { title: '#public-transport', body: 'Bus stops, stations and the walk to them.' },
      ],
    },
    {
      id: 'approaches',
      title: 'Approaches',
      body: [
        'Tags for the kind of fix that suits a problem. These help people with limited time or money find something they can do.',
      ],
      items: [
        { title: '#low-cost', body: 'Fixes that need little or no money.' },
        { title: '#volunteer-led', body: 'Fixes that neighbours can carry out themselves.' },
        {
          title: '#needs-government',
          body: 'Fixes that only a public body can make, where the job is to get it done.',
        },
        { title: '#quick-win', body: 'Fixes that can be finished in a weekend.' },
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'follow the themes you care about, such as #children or #monsoon.' },
    { key: 'expert', role: 'find every problem your approach suits, whatever its category.' },
    { key: 'influencer', role: 'spot the patterns behind many local stories.' },
    { key: 'donor', role: 'fund one theme, such as #seniors, across localities.' },
  ],
  today: {
    answer: [
      'Not yet. Tag pages need the Problem Directory, which is not online, so there is nothing to follow or filter today.',
      'The tag list above is the working draft. If you report a problem on WhatsApp, mention any tags that fit, and suggest new ones by email.',
    ],
    links: [
      {
        label: 'Problem Directory',
        href: '/problems',
        body: 'How to report a problem today, and what happens to it.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'A #volunteer-led, #low-cost way to get to know your street.',
      },
      {
        label: 'Zero Mobile Phone for Kids',
        href: '/kids-zero-mobile-phone',
        body: 'A live campaign tagged #children and #schools.',
      },
    ],
  },
  faqs: [
    {
      q: 'What is the difference between a category and a tag?',
      a: 'A problem has one category, the kind of problem it is. It can have several tags, which describe when, where and to whom it happens, and what kind of fix suits it.',
    },
    {
      q: 'Can I make up my own tag?',
      a: 'You can suggest one. Tags come from a shared list so the same theme is not split across spellings, and new ones are added after a quick review.',
    },
    {
      q: 'Will tags be in other languages?',
      a: 'Yes, when the directory is translated. A tag will mean the same thing in every language, so #monsoon in Hindi still finds the same problems.',
    },
  ],
  siblings: [
    {
      label: 'Problem Categories',
      href: '/problem-categories',
      body: 'The ten kinds of problem every report is filed under.',
    },
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'Where tagged problems will be listed and tracked.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'Fixes carry the same tags, so you can find a #low-cost one.',
    },
  ],
  waitlist: { topic: 'tags', label: 'Tags' },
};
