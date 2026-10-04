import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/solution-experts',
  name: 'Solution Experts',
  seo: {
    title: 'Solution Experts: the reviewers who check a blueprint will work',
    description:
      'Solution Experts review SevaPremi Solution Blueprints and advise the Action Circles applying them. What they check, the time it takes, and how to become one.',
  },
  indexed: true,
  h1: 'The reviewers who make sure a blueprint will work here.',
  promise:
    'A fix that worked in one city can fail in the next because of soil, rules, money or habits. Solution Experts are the specialists who check a blueprint against a new locality before people commit their time to it.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Offer to review on WhatsApp',
      message:
        'I would like to review Solution Blueprints for SevaPremi.\nMy field:\nYears of experience:\nCity:',
    },
    { kind: 'internal', label: 'Become a SevaMentor', href: '/be-a-seva-mentor' },
  ],
  problem: {
    title: 'Good intentions, wrong method',
    body: [
      'Volunteers plant saplings that die in the first summer because the species was wrong. A community fixes a drain that floods the next street. A well-meant health camp skips the follow-up that makes it useful. In each case someone with training would have spotted the gap in an hour.',
      'Solution Experts give that hour. They do not run projects. They check the plan, flag risks and stay available to the team applying it.',
    ],
  },
  steps: {
    title: 'What a review involves',
    items: [
      {
        title: 'Read the blueprint',
        body: 'You get the blueprint, the locality it is being applied to and any questions from the team.',
      },
      {
        title: 'Check the method',
        body: 'Is it sound, safe and legal? Does the evidence support it? Is the cost realistic?',
      },
      {
        title: 'Check the fit',
        body: 'Will it work in this place, with this climate, these rules and these people? What should change?',
      },
      {
        title: 'Sign off or send back',
        body: 'You approve it with your name and the date, or send it back with clear changes. Either answer helps.',
      },
    ],
  },
  sections: [
    {
      id: 'what-they-check',
      title: 'What Solution Experts check',
      bullets: [
        'Safety: no step puts residents, workers or children at risk.',
        'Legality: permissions are named, and nothing breaks a rule or bylaw.',
        'Evidence: the proof shows what the blueprint claims.',
        'Cost and effort: the numbers are believable for this locality.',
        'Pitfalls: known failure points are listed, with how to avoid them.',
      ],
    },
    {
      id: 'advising-circles',
      title: 'Advising Action Circles',
      body: [
        'Once a blueprint is in use, the expert who reviewed it can stay on as an adviser to the Action Circle applying it. That usually means answering questions when the team gets stuck, not attending every meeting.',
      ],
      links: [{ label: 'About Action Circles', href: '/action-circles' }],
    },
    {
      id: 'time',
      title: 'How much time it takes',
      body: [
        'Reviews are designed to fit around a working life. We expect most to take a few hours of reading and, where useful, one call. You choose how many you take on, and you can pause at any time.',
      ],
    },
    {
      id: 'become-one',
      title: 'How to become one',
      body: [
        'Tell us your field and experience on WhatsApp or by email. We ask for evidence of expertise, such as a qualification, a professional role or published work, and a short conversation. Your name and field appear on the blueprints you review; your contact details do not.',
        'Many Solution Experts also mentor local leaders through the SevaMentor programme, which is open today.',
      ],
      links: [
        { label: 'Become a SevaMentor', href: '/be-a-seva-mentor' },
        { label: 'SevaPremi for experts', href: '/stakeholders/expert' },
      ],
    },
  ],
  personas: [
    { key: 'expert', role: 'review blueprints in your field and advise the teams using them.' },
    { key: 'leader', role: 'get a specialist’s eye on your plan before you start.' },
    { key: 'sevapremi', role: 'trust that a method has been checked before you give your time.' },
    { key: 'influencer', role: 'point to fixes that a named expert has stood behind.' },
  ],
  today: {
    answer: [
      'Not as a reviewer network yet. There are no blueprints online to review today, so there is no review queue.',
      'You can register your interest now, and you can start mentoring local leaders through the SevaMentor programme, which runs today.',
    ],
    links: [
      {
        label: 'Become a SevaMentor',
        href: '/be-a-seva-mentor',
        body: 'Guide the next generation of community leaders.',
      },
      {
        label: 'Subject Experts',
        href: '/experts',
        body: 'Other ways to contribute your knowledge.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'Bring your institution’s experts to local problems.',
      },
    ],
  },
  faqs: [
    {
      q: 'What is the difference between a Solution Expert and a Subject Expert?',
      a: 'A Subject Expert contributes knowledge in many ways: writing blueprints, mentoring, answering questions. A Solution Expert has one job, reviewing blueprints and advising the circles that use them.',
    },
    {
      q: 'Am I liable if a blueprint I reviewed fails?',
      a: 'Your sign-off says the method was sound on the evidence you saw. It is not a guarantee. Every blueprint states that local conditions vary and that teams are responsible for their own work.',
    },
    {
      q: 'Is this paid?',
      a: 'No. Reviewing is voluntary, like the rest of SevaPremi today. Your name is credited on every blueprint you review.',
    },
  ],
  siblings: [
    {
      label: 'Subject Experts',
      href: '/experts',
      body: 'All the ways specialists contribute, by domain.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'The recipes you will review, and their seven parts.',
    },
    {
      label: 'Solution Marketplace',
      href: '/solution-marketplace',
      body: 'Where reviewed blueprints will be listed.',
    },
  ],
  waitlist: { topic: 'solution-experts', label: 'Solution Experts' },
};
