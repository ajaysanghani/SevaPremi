import type { FeaturePageContent } from './types';

const IDEA_TEMPLATE =
  'My idea for SevaPremi:\nThe problem it fixes:\nThe idea, in two or three lines:\nWhere it could start (area and city):\nWhat it would need (people, money, permission):';

export const content: FeaturePageContent = {
  path: '/ideas',
  name: 'Share an Idea',
  seo: {
    title: 'Share an Idea: send a fix for a local problem',
    description:
      'Have an idea that could fix something near you? What makes a good idea, how SevaPremi turns ideas into Solution Blueprints, and how to send yours on WhatsApp or by email.',
  },
  indexed: true,
  h1: 'Have an idea that could fix something near you?',
  promise:
    'The best fixes often come from the people who live with the problem. Send us your idea in a few lines. Good ideas get tested, written up and shared with every locality facing the same thing.',
  ctas: [
    { kind: 'whatsapp', label: 'Send an idea on WhatsApp', message: IDEA_TEMPLATE },
    {
      kind: 'email',
      label: 'Email an idea',
      subject: 'An idea for SevaPremi',
      body: IDEA_TEMPLATE,
    },
  ],
  problem: {
    title: 'Good ideas die in group chats',
    body: [
      'Someone in your building knows how to stop the basement flooding. A retired teacher has a way to get children reading again. A shopkeeper has a cheaper way to collect wet waste. These ideas get shared once, nodded at and lost.',
      'SevaPremi gives an idea somewhere to go. It is linked to the problem it solves, tested by people who want to try it, and if it works, written up so others can reuse it.',
    ],
  },
  steps: {
    title: 'How an idea becomes a blueprint',
    items: [
      {
        title: 'You send it',
        body: 'A few lines on WhatsApp or email: the problem, the idea and where it could start. The template asks for nothing personal.',
      },
      {
        title: 'We link it to a problem',
        body: 'The idea is matched to the problem it solves, and to anyone else who has suggested something similar.',
      },
      {
        title: 'Someone tries it',
        body: 'A neighbour, an RWA or an Action Circle runs a small trial. What happened, good or bad, is written down.',
      },
      {
        title: 'It becomes a blueprint',
        body: 'If the trial works, the idea is written up as a Solution Blueprint, reviewed by an expert and shared for reuse.',
      },
    ],
  },
  sections: [
    {
      id: 'good-idea',
      title: 'What makes a good idea',
      body: [
        'You do not need a business plan. The ideas that travel furthest tend to share a few things.',
      ],
      bullets: [
        'It names one problem clearly, in one place.',
        'It can be tried small: one street, one school, one month.',
        'It uses what is already there: people, buildings, schemes and habits.',
        'It says what it needs, whether that is volunteers, a little money or a permission.',
        'It is honest about what could go wrong.',
      ],
    },
    {
      id: 'what-to-leave-out',
      title: 'What to leave out',
      body: [
        'Do not send names, phone numbers or addresses of other people, and do not send photographs of private individuals. Describe places and systems, not people.',
        'You do not need to include your own details either. If we want to follow up, we will reply to the message you sent.',
      ],
    },
    {
      id: 'after-you-send',
      title: 'What happens after you send it',
      body: [
        'Every idea is read by a person. We cannot promise to try every one, and we will not pretend we have. If your idea matches a problem people are already working on, we will put you in touch with them, with your permission.',
        'Ideas that are tested and work are written up as Solution Blueprints and credited to the person who first suggested them, if they want the credit.',
      ],
      links: [{ label: 'What a blueprint looks like', href: '/solution-blueprints' }],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'send the fix you have seen work on your street.' },
    { key: 'expert', role: 'turn a professional insight into something neighbours can try.' },
    { key: 'innovator', role: 'propose a tool or method, without the sales pitch.' },
    { key: 'leader', role: 'bring the ideas your community already has.' },
  ],
  today: {
    answer: [
      'Yes, by message. There is no ideas board on the site yet, but you can send an idea on WhatsApp or by email right now and a person will read it.',
      'Ideas sent today are kept and linked to problems as the Problem Directory comes online.',
    ],
    links: [
      {
        label: 'Problem Directory',
        href: '/problems',
        body: 'Report the problem your idea fixes, if it is not already known.',
      },
      {
        label: 'Start a CoCreation Hub',
        href: '/cocreation-hub',
        body: 'A place where students, employees and experts work on ideas together.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Try your idea out loud with neighbours first.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I keep credit for my idea?',
      a: 'Yes, if you want it. Blueprints that grow from an idea credit the person who suggested it. You can also stay anonymous.',
    },
    {
      q: 'Can I send an idea for a problem far from where I live?',
      a: 'Yes. Many good fixes travel. Say where you have seen it work and where you think it could help.',
    },
    {
      q: 'Will you share my idea publicly?',
      a: 'Only once it has been tried and written up as a blueprint, and only with your agreement on credit. We do not publish raw messages.',
    },
  ],
  siblings: [
    {
      label: 'Problem Directory',
      href: '/problems',
      body: 'Where the problems your ideas solve will be tracked.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'What an idea becomes once it has been tested.',
    },
    {
      label: 'Solution Innovators',
      href: '/solution-innovators',
      body: 'For ventures and tools, rather than one-off ideas.',
    },
  ],
};
