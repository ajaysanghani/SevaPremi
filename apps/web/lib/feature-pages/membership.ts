import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/membership',
  name: 'Membership',
  seo: {
    title: 'Membership: a rupee a day for a better neighbourhood',
    description:
      'The planned SevaPremi membership: ₹365 a year for member events, priority help, a certificate badge and digest preferences. Not open for payment yet; message us to be first in line.',
  },
  indexed: true,
  h1: 'A rupee a day for a better neighbourhood.',
  promise:
    'SevaPremi will always be free to take part in. Membership is for people who want to do a little more: ₹365 a year, a rupee a day, for member events, priority help and a few extras that make taking part easier.',
  ctas: [
    {
      kind: 'whatsapp',
      label: 'Be first in line',
      message: 'Please tell me when SevaPremi Membership opens.',
    },
    { kind: 'internal', label: 'Join for free today', href: '/join' },
  ],
  problem: {
    title: 'Why a paid plan at all',
    body: [
      'Running gatherings, checking blueprints, vetting sellers and keeping helplines up to date takes steady work. A small, predictable contribution from people who value SevaPremi lets that work continue without depending on advertising or a few large donors.',
      'Membership is a way to support SevaPremi, not a price for taking part. Nothing important will be locked behind it.',
    ],
  },
  sections: [
    {
      id: 'includes',
      title: 'What membership will include',
      items: [
        {
          title: 'Member events',
          body: 'Member-only gatherings, talks and visits, alongside the open Sneh Milans everyone can attend.',
        },
        {
          title: 'Priority help',
          body: 'Faster replies from the team when you need help with a problem, a circle or the site.',
        },
        {
          title: 'Certificate badge',
          body: 'A badge on your member profile that shows you support SevaPremi.',
        },
        {
          title: 'Digest preferences',
          body: 'Choose exactly what your weekly Locality Digest covers, and for which localities.',
        },
      ],
    },
    {
      id: 'price',
      title: 'The price',
      body: [
        '₹365 a year. That is the planned price for an individual membership. We will publish any change, and the terms, before payments open.',
        'The money will fund the work that keeps SevaPremi running, and how it is spent will be reported publicly.',
      ],
    },
    {
      id: 'free',
      title: 'What stays free',
      bullets: [
        'Reporting and confirming problems.',
        'Joining or starting Action Circles and Local Circles.',
        'Attending open Sneh Milans.',
        'Reading every blueprint, story and help page.',
        'The Smart Human talk, Zero Mobile Phone for Kids and the 10-Person Pledge.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'support SevaPremi and get a few extras for it.' },
    { key: 'donor', role: 'give a small, steady amount rather than a one-off gift.' },
    { key: 'leader', role: 'use priority help to keep your circle moving.' },
  ],
  today: {
    answer: [
      'No. Membership is not open, there is no way to pay on the site, and nothing is collected. Please do not send money to anyone claiming to sell SevaPremi membership.',
      'Message us to be first in line, and we will tell you when it opens. In the meantime, everything that works today is free.',
    ],
    links: [
      {
        label: 'Join SevaPremi',
        href: '/join',
        body: 'Three free steps you can take today.',
      },
      {
        label: 'Host a Sneh Milan',
        href: '/sneh-milan',
        body: 'Open gatherings, free for everyone.',
      },
      {
        label: 'Take the 10-Person Pledge',
        href: '/pledge',
        body: 'Free, by WhatsApp, with nine people you know.',
      },
    ],
  },
  faqs: [
    {
      q: 'Do I need membership to be a member?',
      a: 'No. Anyone who takes part is a SevaPremi member, for free. Membership is the optional paid plan.',
    },
    {
      q: 'Will there be plans for organisations or families?',
      a: 'Possibly, later. The first plan will be for individuals at ₹365 a year.',
    },
    {
      q: 'Why ₹365?',
      a: 'A rupee a day is small enough for most people to afford and easy to remember. It is meant to be a habit, not a sacrifice.',
    },
    {
      q: 'What if I cannot afford it?',
      a: 'Then do not pay. Everything that matters on SevaPremi is free, and members who give their time are valued exactly as much as those who pay.',
    },
    {
      q: 'Can I cancel?',
      a: 'Yes. The terms, including cancellation and refunds, will be published before payments open.',
    },
  ],
  siblings: [
    {
      label: 'Join SevaPremi',
      href: '/join',
      body: 'Become a member for free, today.',
    },
    {
      label: 'Members',
      href: '/members',
      body: 'Who members are and what profiles will show.',
    },
    {
      label: 'Localities',
      href: '/localities',
      body: 'About the Locality Digest.',
    },
  ],
  waitlist: {
    topic: 'membership',
    label: 'Membership',
    title: 'Be first when Membership opens',
    body: 'Send us a message and we will tell you when payments open. Nothing is collected until then.',
  },
};
