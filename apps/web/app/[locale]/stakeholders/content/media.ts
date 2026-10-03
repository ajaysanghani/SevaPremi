import type { StakeholderPage } from './_schema';

const media = {
  slug: 'media',
  personas: ['influencer'],
  eyebrow: 'For Media & Journalists',
  icon: 'Newspaper',
  accent: 'indigo',
  headline: { pre: 'Local civic stories, ', accent: 'backed by evidence', post: '.' },
  lede: 'Browse real success and failure stories, search the problem corpus for leads, and cover outcomes with sourcing you can verify.',
  seo: {
    title: 'SevaPremi for Media & Journalists — verifiable local civic stories',
    description:
      'Journalists on SevaPremi browse success and failure stories, search a structured problem corpus for leads, and report outcomes backed by a verifiable public record.',
  },
  problem: {
    title: 'You need credible local stories — with receipts.',
    body: 'Civic stories are everywhere, but verifiable sourcing and honest outcomes are hard to find on deadline.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Browse the stories',
        body: 'Read success, failure and interim stories from real missions.',
        icon: 'BookOpen',
      },
      {
        title: 'Search the corpus',
        body: 'Mine a structured directory of local problems for leads.',
        icon: 'Search',
      },
      {
        title: 'Amplify what matters',
        body: 'Surface problems and missions to your audience.',
        icon: 'Megaphone',
      },
      {
        title: 'Cover the outcome',
        body: 'Report with a public record from problem to impact.',
        icon: 'FileCheck2',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A civic-problem corpus',
        body: 'A searchable, structured source of real local issues.',
        icon: 'ScrollText',
      },
      {
        title: 'Verifiable sourcing',
        body: 'Outcomes and evidence you can stand behind.',
        icon: 'ShieldCheck',
      },
      {
        title: 'Story leads',
        body: 'Find the threads worth pulling, faster.',
        icon: 'Lightbulb',
      },
      {
        title: 'Named attribution',
        body: 'Be credited on the stories you tell.',
        icon: 'Award',
      },
    ],
  },
  flowNode: 'story',
  proof: {
    title: 'Backed by a public record.',
    body: 'Every story sits on a verifiable trail — problem, action, evidence, impact. Your reporting rests on the record, not a press release.',
  },
  units: [
    { label: 'Stories', href: '/coming-soon/stories' },
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Media', href: '/media' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'm with the media and want access to local civic stories and data.",
  primaryCta: { label: 'Explore stories', href: '/coming-soon/stories' },
  related: ['government', 'ngo', 'leader', 'investor'],
} satisfies StakeholderPage;

export default media;
