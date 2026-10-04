import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/help',
  name: 'Help Centre',
  seo: {
    title: 'Help Centre: how SevaPremi works, in plain words',
    description:
      'A plain-words guide to SevaPremi: what Blueprints, Action Circles, Missions, Saathis, Sneh Milan, Solvers, Localities and Samaj Vikas mean, the best first step for your role, and how to reach us.',
  },
  indexed: true,
  h1: 'How SevaPremi works, in plain words.',
  promise:
    'SevaPremi helps neighbours find each other, name local problems and fix them using methods that have worked elsewhere. This page explains the words we use and the best place for you to start.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Ask a question on WhatsApp',
      message: 'I have a question about SevaPremi:',
    },
    { kind: 'internal', label: 'Take the guided tour', href: '/intro' },
  ],
  problem: {
    title: 'The short version',
    body: [
      'Someone notices a problem and reports it. Neighbours confirm it. It is matched to a Solution Blueprint, a tested recipe for fixing it. A small team called an Action Circle applies the blueprint, with help from the right solvers. When it works, the story is shared so the next locality can do the same.',
      'Around that loop sit the things that build trust first: gatherings, learning and campaigns that bring people together.',
    ],
  },
  sections: [
    {
      id: 'glossary',
      title: 'Glossary',
      items: [
        {
          title: 'Blueprint',
          body: 'A Solution Blueprint: a reviewed, step-by-step recipe for a civic fix, with cost, time, people, pitfalls and proof.',
          href: '/solution-blueprints',
        },
        {
          title: 'Action Circle',
          body: 'A team of 5 to 15 people applying one blueprint to one problem in one locality.',
          href: '/action-circles',
        },
        {
          title: 'Mission',
          body: 'A proven blueprint applied by many circles across a city, state or the country.',
          href: '/missions',
        },
        {
          title: 'Saathi',
          body: 'A trained, verified ground leader for one defined area, prepared through the Saathi Fellowship.',
          href: '/be-a-sevapremi-saathi',
        },
        {
          title: 'Sneh Milan',
          body: 'An open neighbourhood gathering, such as a potluck, reading circle or open mic.',
          href: '/sneh-milan',
        },
        {
          title: 'Solver',
          body: 'Anyone who helps fix a problem: residents, RWAs, NGOs, experts, businesses, government and more.',
          href: '/solvers',
        },
        {
          title: 'Locality',
          body: 'The place a problem or circle belongs to: state, district, then ward or panchayat.',
          href: '/localities',
        },
        {
          title: 'Samaj Vikas',
          body: 'SevaPremi’s learning shelf: life-skills programmes and learning tracks.',
          href: '/samaj-vikas',
        },
      ],
    },
    {
      id: 'first-step',
      title: 'The best first step for your role',
      items: [
        {
          title: 'Resident or parent',
          body: 'Take the 10-Person Pledge with nine people you know, or host a Sneh Milan.',
          href: '/pledge',
        },
        {
          title: 'Community leader or RWA',
          body: 'Read the RWA page, then message us about bringing SevaPremi to your ward.',
          href: '/stakeholders/rwa',
        },
        {
          title: 'Subject expert',
          body: 'Become a SevaMentor, or offer to review blueprints in your field.',
          href: '/be-a-seva-mentor',
        },
        {
          title: 'Student',
          body: 'Apply for the Saathi Fellowship, or start a CoCreation Hub on campus.',
          href: '/stakeholders/student',
        },
        {
          title: 'NGO or school',
          body: 'Read your stakeholder page and become a pilot organisation.',
          href: '/organizations',
        },
        {
          title: 'Funder or CSR team',
          body: 'See how funders back proven fixes, starting with Zero Mobile Phone for Kids.',
          href: '/stakeholders/csr',
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact',
      body: [
        'The fastest way to reach us is WhatsApp on +91 98200 20753. You can also email team@sevapremi.com, or join the SevaPremi WhatsApp community to meet other members.',
        'We are a small team. We read every message, but replies can take a few days. For emergencies, do not message us; call 112.',
      ],
      links: [
        { label: 'About SevaPremi', href: '/about' },
        { label: 'Crisis Helplines', href: '/crisis' },
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'understand the words and pick a first step.' },
    { key: 'leader', role: 'explain SevaPremi to your community in plain terms.' },
    { key: 'connector', role: 'point people to the right page for their role.' },
  ],
  today: {
    answer: [
      'Yes. This guide, the WhatsApp line and email work today. A searchable help library with articles and feature requests is not online yet.',
      'If your question is not answered here, ask us on WhatsApp and we will reply as soon as we can.',
    ],
    links: [
      {
        label: 'Take the guided tour',
        href: '/intro',
        body: 'A short walk through SevaPremi, step by step.',
      },
      {
        label: 'Explore SevaPremi',
        href: '/explore',
        body: 'Every part of the platform on one map.',
      },
      {
        label: 'Join SevaPremi',
        href: '/join',
        body: 'Three steps you can take today.',
      },
    ],
  },
  faqs: [
    {
      q: 'Is SevaPremi free?',
      a: 'Yes. Taking part is free. A paid Membership plan of ₹365 a year is planned for extra benefits, but it is not open yet and nothing is collected.',
    },
    {
      q: 'Is SevaPremi a government body or an NGO?',
      a: 'Neither. It is a community movement that works with government bodies, NGOs and residents alike.',
    },
    {
      q: 'Why are some parts marked “Early access”?',
      a: 'Those parts of SevaPremi are explained on the site but not running online yet. Each page says honestly what you can do today.',
    },
    {
      q: 'Can I use SevaPremi in Hindi, Marathi or Gujarati?',
      a: 'The Smart Human talk and the 10-Person Pledge are available in all three. The rest of the site is in English for now.',
    },
  ],
  siblings: [
    {
      label: 'Explore SevaPremi',
      href: '/explore',
      body: 'The whole platform in one map.',
    },
    {
      label: 'Find your role',
      href: '/stakeholders',
      body: 'How each kind of stakeholder takes part.',
    },
    {
      label: 'The SevaPremi Charter',
      href: '/charter',
      body: 'The principles members commit to.',
    },
  ],
};
