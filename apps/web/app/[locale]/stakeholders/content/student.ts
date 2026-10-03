import type { StakeholderPage } from './_schema';

const student = {
  slug: 'student',
  personas: ['sevapremi'],
  eyebrow: 'For Students & Interns',
  icon: 'Sprout',
  accent: 'saffron',
  headline: { pre: 'Do something ', accent: 'real', post: ' — not just résumé lines.' },
  lede: 'Report problems near campus, join student-led Circles, finish Samaj Vikas tracks, and build a leadership portfolio from genuine work.',
  seo: {
    title: 'SevaPremi for Students & Interns — real civic work, real proof',
    description:
      'Students on SevaPremi report local problems, join student-led Action Circles, complete Samaj Vikas tracks, and build a verifiable leadership portfolio with tracked hours.',
  },
  problem: {
    title: 'You want impact, not busywork.',
    body: 'Internships and clubs often hand you tasks that lead nowhere — not real projects with real outcomes you can point to.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Report what you see',
        body: 'Log problems near campus or home in about a minute.',
        icon: 'Megaphone',
      },
      {
        title: 'Join a student Circle',
        body: 'Team up on a real local project with your peers.',
        icon: 'Users',
      },
      {
        title: 'Finish a Samaj Vikas track',
        body: 'Build skills with structured, certified learning.',
        icon: 'BookOpen',
      },
      {
        title: 'Show up at Sneh Milan',
        body: 'Attend meetups and webinars and meet your community.',
        icon: 'Calendar',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Certificates that count',
        body: 'Participation and course certificates tied to real work.',
        icon: 'Award',
      },
      {
        title: 'Tracked hours',
        body: 'Your contribution is logged — proof, not promises.',
        icon: 'Clock',
      },
      {
        title: 'A leadership portfolio',
        body: 'A public record you can show colleges and employers.',
        icon: 'Briefcase',
      },
      {
        title: 'A peer network',
        body: 'Find others your age who actually do things.',
        icon: 'UsersRound',
      },
    ],
  },
  flowNode: 'problem',
  proof: {
    title: 'Real projects, real outcomes.',
    body: 'Everything you do is anchored to a verified problem and a public result — so your portfolio is evidence, not a list of claims.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Samaj Vikas', href: '/samaj-vikas' },
    { label: 'Sneh Milan', href: '/sneh-milan' },
    { label: 'Missions', href: '/coming-soon/missions' },
  ],
  whatsappMessage: "Hi SevaPremi — I'm a student and want to volunteer and join a learning track.",
  primaryCta: { label: 'Explore Samaj Vikas', href: '/samaj-vikas' },
  related: ['college', 'volunteer', 'leader', 'mentor'],
} satisfies StakeholderPage;

export default student;
