import type { StakeholderPage } from './_schema';

const leader = {
  slug: 'leader',
  personas: ['leader'],
  eyebrow: 'For Changemakers & SevaLeaders',
  icon: 'Flag',
  accent: 'terracotta',
  headline: { pre: 'Lead the fix — with a ', accent: 'head start', post: ', not a blank page.' },
  lede: 'Clone an expert-verified solution blueprint into an Action Circle, recruit up to two co-leaders and a team, and take it all the way to a public impact story.',
  seo: {
    title: 'SevaPremi for Changemakers — lead an Action Circle from a template',
    description:
      'SevaLeaders on SevaPremi clone expert-verified templates into Action Circles, recruit co-leaders, invite stakeholders, and build a public track record toward Mentor status.',
  },
  problem: {
    title: 'You want to fix something big. Starting alone is daunting.',
    body: 'The will is there — but designing the plan, finding the team and keeping momentum from zero is where most good intentions stall.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Adopt a solution blueprint',
        body: 'Start from an expert-verified playbook instead of a blank page.',
        icon: 'FileCheck2',
      },
      {
        title: 'Form your Action Circle',
        body: 'Recruit up to two co-leaders and spin up subprojects.',
        icon: 'Users',
      },
      {
        title: 'Invite stakeholders',
        body: 'Pull in NGOs, experts, donors and officials around one goal.',
        icon: 'Handshake',
      },
      {
        title: 'Track to impact',
        body: 'Move through milestones and publish the story when it lands.',
        icon: 'TrendingUp',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A real head start',
        body: "Proven methods to clone, so you're executing on day one.",
        icon: 'Rocket',
      },
      {
        title: 'A structured team',
        body: 'Up to three leaders plus subprojects, with clear roles.',
        icon: 'Users',
      },
      {
        title: 'An AI copilot',
        body: 'Drafting and planning help — with every agent write human-approved.',
        icon: 'Sparkles',
      },
      {
        title: 'A public track record',
        body: 'Build reputation on a ledger anyone can verify — toward Mentor status.',
        icon: 'Award',
      },
    ],
  },
  flowNode: 'circle',
  proof: {
    title: "You don't invent the method.",
    body: 'You clone a verified one and execute. Solution Blueprints are AI-screened and expert-verified before you ever build an Action Circle on top of them.',
  },
  units: [
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Samaj Vikas', href: '/samaj-vikas' },
    { label: 'Solution Blueprints', href: '/coming-soon/solution-blueprints' },
  ],
  whatsappMessage: 'Hi SevaPremi — I want to lead a local mission. Help me start an Action Circle.',
  primaryCta: { label: 'Start an Action Circle', href: '/coming-soon/action-circles' },
  related: ['volunteer', 'expert', 'ngo', 'saathi'],
} satisfies StakeholderPage;

export default leader;
