import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/sahayog-bazaar',
  name: 'Sahayog Bazaar',
  seo: {
    title: 'Sahayog Bazaar: buy from makers who strengthen your community',
    description:
      'Sahayog Bazaar will be a marketplace for goods from self-help groups, NGOs and disability-led makers: Khadi, organic, handmade, plastic-free, millets and upcycled. How sellers are vetted.',
  },
  indexed: true,
  h1: 'Buy from the makers who make your community stronger.',
  promise:
    'Every day we buy soap, snacks, bags and gifts. Sahayog Bazaar will make it easy to buy them from self-help groups, NGOs and disability-led makers instead, so ordinary spending supports local livelihoods.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Ask for maker contacts',
      message:
        'I would like to buy from makers through Sahayog Bazaar.\nWhat I am looking for:\nCity:',
    },
    { kind: 'internal', label: 'For eco-merchants', href: '/stakeholders/ecomerchant' },
  ],
  problem: {
    title: 'Good makers, small reach',
    body: [
      'A women’s self-help group makes excellent pickles. A workshop employing people with disabilities sews sturdy cloth bags. An NGO trains farmers to grow millets. Each sells at a few fairs a year and struggles to reach buyers in between.',
      'Meanwhile, many buyers would gladly choose them if they knew where to look and could trust what they were getting.',
    ],
  },
  steps: {
    title: 'How it will work',
    items: [
      {
        title: 'Makers are vetted',
        body: 'Each seller is checked before listing: who they are, who makes the goods and how.',
      },
      {
        title: 'You browse by category',
        body: 'Find goods by category and by the kind of maker, close to where you live first.',
      },
      {
        title: 'You buy directly',
        body: 'Orders go to the maker, and most of the price reaches the people who made it.',
      },
      {
        title: 'Feedback stays honest',
        body: 'Buyers rate quality and delivery. Makers can reply. Ratings cannot be bought.',
      },
    ],
  },
  sections: [
    {
      id: 'makers',
      title: 'Who sells here',
      items: [
        {
          title: 'Self-help groups',
          body: 'Women’s and community SHGs making food, crafts and household goods.',
        },
        {
          title: 'NGOs',
          body: 'Organisations whose livelihood programmes produce goods for sale.',
        },
        {
          title: 'Disability-led makers',
          body: 'Workshops and enterprises run by, or employing, people with disabilities.',
        },
        {
          title: 'Local businesses and artisans',
          body: 'Small makers whose goods meet the bazaar’s standards.',
          href: '/stakeholders/business',
        },
      ],
    },
    {
      id: 'categories',
      title: 'Categories',
      bullets: [
        'Khadi and handloom: clothing, towels and home textiles.',
        'Organic: food and staples grown without synthetic inputs.',
        'Handmade: crafts, pottery, toys and gifts.',
        'Plastic-free: everyday goods that replace single-use plastic.',
        'Millets: grains, flours and snacks.',
        'Upcycled: products made from waste materials.',
      ],
    },
    {
      id: 'vetting',
      title: 'How sellers will be vetted',
      body: [
        'Before a seller is listed, we confirm who they are, check that the people named as makers actually make the goods, and check claims such as “organic” or “Khadi” against certificates or a visit where possible.',
        'Sellers who mislead buyers are removed. Vetting is free for makers; there is no listing fee.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'turn everyday shopping into support for local makers.' },
    { key: 'innovator', role: 'list a social enterprise’s goods, once vetted.' },
    { key: 'donor', role: 'buy gifts in bulk from makers instead of brands.' },
    { key: 'connector', role: 'introduce makers you know who should be listed.' },
  ],
  today: {
    answer: [
      'Not as a shop yet. There is no catalogue, cart or payment on the site, and nothing can be bought here today.',
      'If you want to buy from makers now, message us what you are looking for and where you are. We will share contacts for makers we know, and you deal with them directly.',
    ],
    links: [
      {
        label: 'SevaPremi for eco-merchants',
        href: '/stakeholders/ecomerchant',
        body: 'For green producers who want to be listed.',
      },
      {
        label: 'SevaPremi for local businesses',
        href: '/stakeholders/business',
        body: 'How shops and artisans take part.',
      },
      {
        label: 'SevaPremi for NGOs',
        href: '/stakeholders/ngo',
        body: 'For organisations with livelihood programmes.',
      },
    ],
  },
  faqs: [
    {
      q: 'Can I sell on Sahayog Bazaar?',
      a: 'When it opens, self-help groups, NGOs, disability-led makers and small artisans can apply. Email us now to be on the list for vetting.',
    },
    {
      q: 'Is it only for my city?',
      a: 'It will show makers near you first, so goods travel less and you can meet the people who made them. Some goods will ship further.',
    },
    {
      q: 'Does SevaPremi take a cut?',
      a: 'Any fee will be published before the bazaar opens, and most of the price will reach the maker. There is no listing fee.',
    },
    {
      q: 'What was SevaShop?',
      a: 'SevaShop and Eco Bazaar were earlier names for Sahayog Bazaar.',
    },
  ],
  siblings: [
    {
      label: 'Organizations',
      href: '/organizations',
      body: 'Many sellers are NGOs and SHGs with profiles.',
    },
    {
      label: 'Membership',
      href: '/membership',
      body: 'Members will get bazaar updates in their digest.',
    },
    {
      label: 'Problem Categories',
      href: '/problem-categories',
      body: 'Livelihoods is one of the ten categories.',
    },
  ],
  waitlist: { topic: 'sahayog-bazaar', label: 'Sahayog Bazaar' },
};
