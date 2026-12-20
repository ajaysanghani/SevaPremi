/** Editable copy for /mission-to-movement. The framework follows "From Idea to Collective Action". */

export const PATH = '/mission-to-movement';

export const seo = {
  title: 'Mission to Movement: turn an idea into action with others',
  description:
    'A practical framework to turn an idea into a mission people join. Seven foundations, four stages and a ₹99 workbook for social initiatives, NGOs and startups.',
  keywords: [
    'how to start a social initiative',
    'how to build a movement',
    'how to start an NGO',
    'how to develop a mission statement',
    'how to start a startup',
    'how to build a team around an idea',
    'how to turn an idea into action',
    'community development initiatives',
  ],
};

export const hero = {
  title: 'Mission to Movement',
  subtitle: 'From an idea in your mind to a mission that brings people together.',
  body: [
    'Every meaningful change begins with an idea. It could be a community problem you want to solve, a business you want to build, an educational initiative you want to start, or a better future you wish to create.',
    'Mission to Movement is a practical framework for what comes next: saying your mission clearly, finding the right people, and turning intentions into milestones.',
  ],
  primaryCta: 'Start Articulating Your Mission',
  secondaryCta: 'Explore the Framework',
};

export const audience = {
  title: 'Who is this for?',
  lead: 'You do not need an organisation, a team, funding or a finished plan. You only need an idea, an aspiration or a problem you genuinely care about.',
  people: [
    ['Aspiring social entrepreneurs', 'who want purpose and a working model in the same plan'],
    ['Community change makers', 'who are tired of saying “someone should do something”'],
    ['Startup founders', 'who need the team and the story to match the product'],
    ['Aspiring entrepreneurs', 'who have an idea and no obvious first step'],
    ['Educators and learning innovators', 'who see a better way for people to learn'],
    ['Youth and student leaders', 'who have energy, friends and a cause'],
    ['Non-profit and NGO founders', 'who want clarity before registration and fundraising'],
    ['Professionals with a purpose', 'who want their skills to count for more'],
    ['Community organisers', 'who bring people together and want it to last'],
    ['People with ideas for a better future', 'who have not found the right words yet'],
  ],
} as const;

export type Foundation = {
  id: string;
  name: string;
  ask: string;
  lead: string;
  questions: string[];
  social: string;
  business: string;
};

/** Two invented examples run through every foundation, and through the Starter Kit. */
export const foundations = {
  title: 'Seven foundations, one connected path',
  lead: 'Choose a foundation to see the questions it asks. They connect, so an answer in one often changes another.',
  exampleNote:
    'The lake group and the tiffin service are invented examples, used here and in the Starter Kit.',
  items: [
    {
      id: 'mission',
      name: 'Mission',
      ask: 'Why?',
      lead: 'What do you ultimately want to create, improve or change?',
      questions: [
        'What is your purpose?',
        'What future do you want to create?',
        'Who will benefit?',
      ],
      social: 'Our lake is clean enough for children to play beside again.',
      business: 'Nobody on a night shift has to choose between an empty stomach and bad food.',
    },
    {
      id: 'problem',
      name: 'Problem or possibility',
      ask: 'What?',
      lead: 'Understand the current situation and identify the opportunity.',
      questions: [
        'What problem are you addressing?',
        'Who experiences this problem?',
        'Why does it matter?',
        'What possibilities do you see?',
      ],
      social:
        'Three drains empty into the lake. Residents blame the city; the city blames residents.',
      business: 'Canteens close at nine. Four hundred workers start at ten.',
    },
    {
      id: 'story',
      name: 'Story and narrative',
      ask: 'Why should others care?',
      lead: 'A mission needs a compelling story.',
      questions: [
        'What inspired this idea?',
        'Why is this important now?',
        'What future are you trying to create?',
        'Why should others join?',
      ],
      social: '“My grandmother learned to swim here. My daughter has never touched the water.”',
      business: '“My father worked nights for twenty years and ate biscuits for dinner.”',
    },
    {
      id: 'people',
      name: 'People and team',
      ask: 'Who?',
      lead: 'Identify the people who can help make the mission happen.',
      questions: [
        'Who should participate?',
        'What capabilities are required?',
        'Who could become a co-founder, volunteer, mentor, expert or partner?',
        'What roles are needed?',
      ],
      social: 'A retired engineer, two teachers, the tea-stall owner and the ward office.',
      business: 'A cook, someone who can plan deliveries, and one factory supervisor who says yes.',
    },
    {
      id: 'strategy',
      name: 'Strategy and approach',
      ask: 'How?',
      lead: 'Translate the mission into an actionable approach.',
      questions: [
        'What is your proposed approach?',
        'What alternatives exist?',
        'What should be tested first?',
        'What is the smallest meaningful action?',
      ],
      social: 'Map one drain on one Sunday before proposing anything for the whole lake.',
      business: 'Serve thirty dinners at one gate for two weeks before renting a kitchen.',
    },
    {
      id: 'milestones',
      name: 'Milestones and outcomes',
      ask: 'When, and what progress?',
      lead: 'Define short-term and long-term outcomes.',
      questions: [
        'What can be achieved in 30 days?',
        'What should happen in 90 days?',
        'What would success look like in one year?',
        'How will progress be measured?',
      ],
      social:
        '30 days: one drain mapped. 90 days: one drain diverted. One year: cleaner water tests.',
      business:
        '30 days: thirty regulars. 90 days: costs covered at one gate. One year: five gates.',
    },
    {
      id: 'resources',
      name: 'Resources and sustainability',
      ask: 'With what?',
      lead: 'Think about what is required to sustain the mission.',
      questions: [
        'What skills and resources are needed?',
        'What funding is required?',
        'Which partnerships could help?',
        'What is the long-term sustainability model?',
      ],
      social: 'A monthly household contribution, a college lab for testing, a caretaker rota.',
      business: 'Meal subscriptions, a shared kitchen, and factories paying for part of each meal.',
    },
  ] satisfies Foundation[],
};

export const stages = {
  title: 'How an idea gathers people',
  lead: 'Four stages, each with more people in it than the last. Going back a stage when you learn something new is part of the journey.',
  items: [
    {
      name: 'Explore',
      body: 'Understand the problem, the opportunity, the people and the context.',
      example: 'You talk to ten neighbours about the lake and find out what has been tried.',
      counts: [1],
    },
    {
      name: 'Shape',
      body: 'Articulate the mission, narrative, team, strategy and milestones.',
      example: 'Four of you write one page you all agree with.',
      counts: [1, 2, 1],
    },
    {
      name: 'Experiment',
      body: 'Start small, test assumptions, gather feedback and learn.',
      example: 'You map one drain on a Sunday. Half of what you assumed turns out wrong.',
      counts: [1, 2, 3, 2, 1],
    },
    {
      name: 'Build',
      body: 'Strengthen the team, partnerships, resources and systems to expand the initiative.',
      example: 'Other streets take a drain each, and the work no longer depends on you.',
      counts: [2, 3, 4, 5, 4, 3, 2],
    },
  ],
};

export const challenges = {
  title: 'Why a mission needs more than an idea',
  lead: 'Most good ideas do not fail. They fade. These are the usual reasons, and the foundation that helps with each.',
  items: [
    [
      'The idea never moves beyond conversations.',
      'Strategy',
      'Name the smallest meaningful action and do it this month.',
    ],
    [
      'People start implementing before they understand the problem.',
      'Problem',
      'Listen to those who live with it first.',
    ],
    [
      'The team forms without a shared mission.',
      'Mission',
      'Agree on one sentence before agreeing on tasks.',
    ],
    [
      'Founders struggle to communicate their vision.',
      'Story',
      'Tell what happened to you, then what could be different.',
    ],
    [
      'Activities happen without measurable milestones.',
      'Milestones',
      'Decide what 30 days, 90 days and a year should show.',
    ],
    ['Everything depends on one individual.', 'People', 'Map the roles, then share them out.'],
    [
      'Funding is pursued before the purpose and approach are clear.',
      'Resources',
      'Work out what you need, and what you already have.',
    ],
  ],
  close:
    'The framework puts clarity before execution. It does not ask for a perfect plan, only enough shared clarity for people to begin.',
} as const;

export const kit = {
  title: 'The Mission-to-Movement Starter Kit',
  lead: 'A practical workbook, not an e-book to read and forget. Each part gives you a short explanation, questions to think with, space to write, and two worked examples: one social initiative and one startup.',
  parts: [
    'Introduction to Mission to Movement',
    'Understanding your WHY',
    'Articulating the problem or possibility',
    'Writing your mission statement',
    'Developing your founding story',
    'Identifying your stakeholders and founding team',
    'Mapping required capabilities and roles',
    'Defining your strategy and approach',
    'Setting 30-day, 90-day and one-year milestones',
    'Identifying resources and sustainability requirements',
    'Creating your first Mission-to-Movement Blueprint',
    'A practical first 90-day action plan',
  ],
  facts: [
    'Downloadable PDF',
    'Type into it on a computer, or print it and write by hand',
    'One-time payment. No subscription.',
  ],
  cta: 'Get Your Starter Kit – ₹99',
  how: 'Tell us about your mission first, then pay. It takes about five minutes.',
  closedNote:
    'Online payment is not open yet. You can share your mission now and come back for the kit.',
};

export const form = {
  title: 'Tell us about your mission',
  lead: [
    'We would love to understand what you are thinking about creating. A fully developed initiative or an early-stage idea: share what is on your mind.',
    'Your responses will help us understand your mission and explore opportunities for learning, collaboration and collective action.',
  ],
};

export const faqs: { q: string; a: string }[] = [
  {
    q: 'What is Mission to Movement?',
    a: 'It is a practical framework from SevaPremi for turning an idea into a clear mission that other people can join. It has seven foundations (mission, problem, story, people, strategy, milestones and resources) and four stages: Explore, Shape, Experiment and Build.',
  },
  {
    q: 'Is this only for social initiatives?',
    a: 'No. It works for community projects, NGOs, educational initiatives, businesses and startups. The questions are the same. The answers differ.',
  },
  {
    q: 'Can I use this framework for a startup?',
    a: 'Yes. A startup also needs a purpose, a real problem, a story, a team, an approach, milestones and a way to sustain itself. The Starter Kit follows a startup example through every part.',
  },
  {
    q: 'Do I need an existing team?',
    a: 'No. You can begin alone. The People foundation helps you work out who you need and how to invite them.',
  },
  {
    q: 'Do I need to have a registered organisation?',
    a: 'No. Registration is a later decision, and some missions never need it. Begin with clarity about what you want to do and with whom.',
  },
  {
    q: 'What if I only have an early-stage idea?',
    a: 'Then you are at the right place to start. Choose “Just an idea” in the form and leave blank anything you do not know yet.',
  },
  {
    q: 'What does the ₹99 Starter Kit contain?',
    a: 'A PDF workbook in twelve parts, from understanding your WHY to a first 90-day action plan. It has worksheets, reflection questions, spaces to write in, and examples from a social initiative and a startup.',
  },
  {
    q: 'How will I receive the PDF?',
    a: 'A download button appears as soon as your payment is confirmed. We also email a download link to the address you give in the form.',
  },
  {
    q: 'Can multiple people work on the same mission?',
    a: 'Yes, and we encourage it. Fill in the form once for the mission, then work through the questions together.',
  },
  {
    q: 'What happens after I submit my mission?',
    a: 'We save your answers and read them to understand what people want to create. If you agreed to hear from us, we may write to you about your mission or opportunities to collaborate. We cannot promise mentorship, funding or a match with collaborators.',
  },
];
