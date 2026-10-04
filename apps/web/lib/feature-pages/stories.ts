import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/stories',
  name: 'Impact Stories',
  seo: {
    title: 'Impact Stories: what worked, what stalled and what to learn',
    description:
      'How SevaPremi tells the story of local change: before, who, what changed, cost and what stalled. Proven examples from elsewhere, and how to share your own story.',
  },
  indexed: true,
  h1: 'What worked, what stalled, and what the next locality should know.',
  promise:
    'Impact Stories are short, honest accounts of local change. Each one follows the same format so the next locality can learn from it, including the parts that did not go to plan.',
  ctas: [
    {
      kind: 'email',
      label: 'Share a story',
      subject: 'An Impact Story',
      body: 'Where (area and city):\nBefore: what was wrong\nWho took part (roles, not names):\nWhat changed:\nWhat it cost:\nWhat stalled or went wrong:',
    },
    { kind: 'internal', label: 'How impact is measured', href: '/impact' },
  ],
  problem: {
    title: 'Success stories leave out the useful parts',
    body: [
      'Most stories about civic change are written to inspire. They show the clean park, not the three months of permissions, the volunteer who burned out or the first plan that failed. Readers feel good and learn little.',
      'SevaPremi stories are written to be reused. They are less polished and more useful.',
    ],
  },
  sections: [
    {
      id: 'format',
      title: 'The story format',
      body: ['Every story answers the same five questions.'],
      items: [
        { title: 'Before', body: 'What was wrong, for whom, and for how long.' },
        { title: 'Who', body: 'The people and groups who took part, by role, and who led.' },
        {
          title: 'What changed',
          body: 'What is different now, and how we know: photos, records or neighbours’ confirmation.',
        },
        { title: 'Cost', body: 'Money, materials and hours, roughly, and where they came from.' },
        {
          title: 'What stalled',
          body: 'What went wrong, what nearly stopped it, and what they would do differently.',
        },
      ],
    },
    {
      id: 'stalled-stories',
      title: 'Stories of what stalled',
      body: [
        'Not every story has a happy ending. A circle that could not get a permission, or a fix that worked for a month and then failed, is still worth telling. These stories save the next team from the same mistake.',
        'Stalled stories are published the same way as successes, and they are never used to blame anyone. They describe what happened, not who was at fault.',
      ],
    },
    {
      id: 'proven-elsewhere',
      title: 'Proven examples from elsewhere',
      body: [
        'Some of the most useful stories come from outside SevaPremi: a ward in another state that solved its waterlogging, a school abroad that went phone-free, a village that revived its pond. These proven examples are collected in the same format and clearly marked as from elsewhere.',
        'Where an example is strong enough, it is turned into a Solution Blueprint so any locality can apply it.',
      ],
      links: [{ label: 'Solution Blueprints', href: '/solution-blueprints' }],
    },
    {
      id: 'checking',
      title: 'How stories are checked',
      bullets: [
        'Every claim of change is backed by a photo, a record or confirmation from people affected.',
        'Private individuals are not named or pictured without their consent.',
        'Children are never identified.',
        'Numbers are given only where someone actually counted.',
      ],
    },
  ],
  personas: [
    { key: 'sevapremi', role: 'learn what worked on a street like yours.' },
    { key: 'influencer', role: 'find honest stories to share, failures included.' },
    { key: 'leader', role: 'read what stalled before you start.' },
    { key: 'donor', role: 'see what your support actually changed.' },
  ],
  today: {
    answer: [
      'Not yet. No stories are published on the site today; the format and checking process come first.',
      'You can share a story by email now, whether it worked or stalled. It will be checked and published when stories go live.',
    ],
    links: [
      {
        label: 'Zero Mobile Phone for Kids',
        href: '/kids-zero-mobile-phone',
        body: 'The live campaign whose stories will be among the first.',
      },
      {
        label: 'Share an idea',
        href: '/ideas',
        body: 'Not a story yet? Send the idea behind it.',
      },
      {
        label: 'SevaPremi for media',
        href: '/stakeholders/media',
        body: 'How journalists take part.',
      },
    ],
  },
  faqs: [
    {
      q: 'Can I share a story from before SevaPremi existed?',
      a: 'Yes. Good local fixes from any time are worth recording, as long as you can say how you know it happened.',
    },
    {
      q: 'Will my name be published?',
      a: 'Only if you want it to be. You can be credited by name, by role or not at all.',
    },
    {
      q: 'What happened to Inspirations?',
      a: 'Inspirations are now part of Impact Stories, under “Proven examples from elsewhere”, so all stories follow one format.',
    },
  ],
  siblings: [
    {
      label: 'Impact',
      href: '/impact',
      body: 'How SevaPremi will measure change, across all stories.',
    },
    {
      label: 'Solution Blueprints',
      href: '/solution-blueprints',
      body: 'What a strong story becomes.',
    },
    {
      label: 'Action Circles',
      href: '/action-circles',
      body: 'The teams whose work stories describe.',
    },
  ],
  waitlist: { topic: 'stories', label: 'Impact Stories' },
};
