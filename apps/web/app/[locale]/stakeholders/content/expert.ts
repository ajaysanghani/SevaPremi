import type { StakeholderPage } from './_schema';

const expert = {
  slug: 'expert',
  personas: ['expert'],
  eyebrow: 'For Domain Experts',
  icon: 'BadgeCheck',
  accent: 'terracotta',
  headline: { pre: 'Put your expertise where it ', accent: 'scales', post: '.' },
  lede: 'Verify solutions, author the playbooks other localities clone, and lend weighted endorsements that actually move trust in your field.',
  seo: {
    title: 'SevaPremi for Domain Experts — verify, author, endorse at scale',
    description:
      'Experts on SevaPremi earn a domain-scoped authority badge, verify and author solution blueprints, guide Action Circles, and give evidence-weighted endorsements.',
  },
  problem: {
    title: 'Your knowledge could fix a hundred places at once.',
    body: "But there's rarely a trusted channel to apply it — so hard-won expertise stays locked in one clinic, one classroom, one project.",
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Get your authority badge',
        body: 'Submit your credentials once; editorial verification grants a domain-scoped badge.',
        icon: 'BadgeCheck',
      },
      {
        title: 'Verify solution blueprints',
        body: 'Work the queue: validate the playbooks that Action Circles will clone.',
        icon: 'FileCheck2',
      },
      {
        title: 'Author a template',
        body: 'Turn your method into a step-by-step solution others can reuse.',
        icon: 'ScrollText',
      },
      {
        title: 'Guide Action Circles',
        body: "Advise live teams in your field and endorse what's working.",
        icon: 'Compass',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Verified authority',
        body: 'A domain-scoped badge that signals you actually know this field.',
        icon: 'BadgeCheck',
      },
      {
        title: 'Weighted endorsements',
        body: 'Your backing carries real signal — evidence-weighted, not a like.',
        icon: 'TrendingUp',
      },
      {
        title: 'Scale your knowledge',
        body: 'One template you author can shape work across dozens of localities.',
        icon: 'Network',
      },
      {
        title: 'A path to SevaMentor',
        body: 'Grow from verifier to mentor and guide the next wave of changemakers.',
        icon: 'Compass',
      },
    ],
  },
  flowNode: 'template',
  proof: {
    title: 'Endorsements with weight.',
    body: 'Support on SevaPremi is weighted by verified, domain-scoped authority. An endorsement from you means something a reaction never could — trust earned with evidence, not bought.',
  },
  units: [
    { label: 'Solution Blueprints', href: '/coming-soon/solution-blueprints' },
    { label: 'Experts', href: '/coming-soon/experts' },
    { label: 'Missions', href: '/coming-soon/missions' },
  ],
  whatsappMessage:
    "Hi SevaPremi — I'm a domain expert and I'd like to verify solutions and guide Action Circles in my field.",
  primaryCta: { label: 'Verify a solution blueprint', href: '/coming-soon/solution-blueprints' },
  related: ['mentor', 'leader', 'ngo', 'college'],
} satisfies StakeholderPage;

export default expert;
