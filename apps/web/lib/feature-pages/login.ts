import type { FeaturePageContent } from './types';

export const content: FeaturePageContent = {
  path: '/login',
  name: 'Sign in',
  seo: {
    title: 'Sign in',
    description: 'Member accounts aren’t open yet. Join SevaPremi on WhatsApp or by email instead.',
  },
  indexed: false,
  h1: 'Sign in',
  promise:
    'Member accounts aren’t open yet, so there is nothing to sign in to. You can still take part today without an account.',
  ctas: [
    { kind: 'internal', label: 'Join SevaPremi', href: '/join' },
    {
      kind: 'whatsapp',
      label: 'Message us on WhatsApp',
      message: 'Please tell me when SevaPremi member accounts open.',
    },
  ],
  sections: [],
  personas: [{ key: 'sevapremi', role: 'join today; accounts will follow.' }],
  today: {
    answer: [
      'No. Accounts from the earlier version of the SevaPremi site are not available here either. When accounts open, people who joined on WhatsApp or by email will be invited first.',
      'Until then, write to team@sevapremi.com or message us on WhatsApp with any question.',
    ],
    links: [
      { label: 'Join SevaPremi', href: '/join', body: 'Three steps that work today.' },
      { label: 'Take the pledge', href: '/pledge', body: 'Ten people, one promise.' },
      { label: 'Help Centre', href: '/help', body: 'How SevaPremi works.' },
    ],
  },
  faqs: [],
  siblings: [],
};
