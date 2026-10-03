import type { StakeholderPage } from './_schema';

const college = {
  slug: 'college',
  personas: ['leader', 'sevapremi'],
  eyebrow: 'For Schools & Colleges',
  icon: 'GraduationCap',
  accent: 'primary',
  headline: { pre: 'A leadership lab built on ', accent: 'real problems', post: '.' },
  lede: 'Run student-led Action Circles, enroll your students in Samaj Vikas tracks, and give your campus real-world impact you can actually measure.',
  seo: {
    title: 'SevaPremi for Schools & Colleges — student-led civic impact',
    description:
      'Schools and colleges on SevaPremi run student-led Action Circles, enroll students in Samaj Vikas tracks, provide mentors, and host campus Sneh Milan events with tracked outcomes.',
  },
  problem: {
    title: 'You want real-world impact for students — safely.',
    body: 'Civic learning too often means a one-off field trip or an unverifiable certificate, not structured, supervised work that actually changes something.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Host student Action Circles',
        body: 'Let students lead real local projects, with guardrails.',
        icon: 'Users',
      },
      {
        title: 'Enroll in Samaj Vikas',
        body: 'Put students through structured self-development tracks.',
        icon: 'BookOpen',
      },
      {
        title: 'Provide mentors',
        body: 'Pair faculty and alumni as mentors and verifiers.',
        icon: 'Compass',
      },
      {
        title: 'Run campus Sneh Milan',
        body: 'Host meetups that connect your campus to its community.',
        icon: 'Calendar',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'Learning by doing',
        body: 'Students grow on real, verified problems — not hypotheticals.',
        icon: 'Sprout',
      },
      {
        title: 'Tracked outcomes',
        body: 'Certificates and hours tied to genuine work and attendance.',
        icon: 'Award',
      },
      {
        title: 'Partnership visibility',
        body: "A public record of your institution's civic contribution.",
        icon: 'Building2',
      },
      {
        title: 'Host your courses',
        body: 'Run Samaj Vikas programs for members and the wider public.',
        icon: 'BookOpen',
      },
    ],
  },
  flowNode: 'circle',
  proof: {
    title: 'Real problems, real supervision.',
    body: 'Students learn by doing on verified local problems inside structured Action Circles — with mentors, milestones and a public record, not a black box.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Samaj Vikas', href: '/samaj-vikas' },
    { label: 'Missions', href: '/coming-soon/missions' },
    { label: 'Sneh Milan', href: '/sneh-milan' },
  ],
  whatsappMessage:
    'Hi SevaPremi — I am from a school / college and want to run student-led Circles and Samaj Vikas courses.',
  primaryCta: { label: 'Start a student Action Circle', href: '/coming-soon/action-circles' },
  related: ['student', 'leader', 'mentor', 'expert'],
} satisfies StakeholderPage;

export default college;
