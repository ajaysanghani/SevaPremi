import type { PersonaKey } from '@sevapremi/validators';

/**
 * Typed, editable content for the "Become a SevaMentor" landing page.
 *
 * i18n is postponed (see CLAUDE.md / docs/i18n-postponed.md), so copy lives in
 * this local module rather than a next-intl catalog. Mirrors the shape of the
 * stakeholder content modules (apps/web/app/[locale]/stakeholders/content/*).
 * Icon fields are lucide-react names resolved by the ICONS map in page.tsx.
 */

export type ContributionCard = { title: string; icon: string; points: string[] };
export type EngagementTier = {
  name: string;
  cadence: string;
  points: string[];
  featured?: boolean;
  icon: string;
};
export type Benefit = { title: string; body: string; icon: string };
export type RhythmSession = { title: string; body: string; icon: string };

export type MentorLandingContent = {
  slug: string;
  personas: PersonaKey[];
  seo: { title: string; description: string; keywords: string[] };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    supporting: string;
    highlights: string[];
    primaryCta: string;
    secondaryCta: { label: string; href: string };
  };
  whatIs: { title: string; body: string };
  contribute: { title: string; lead: string; cards: ContributionCard[] };
  areas: { title: string; lead: string; items: string[] };
  engagement: { title: string; lead: string; note: string; tiers: EngagementTier[] };
  why: { title: string; benefits: Benefit[] };
  fellowship: {
    title: string;
    lead: string;
    saathiHref: string;
    sessions: RhythmSession[];
    footnote: string;
  };
  stewardChallenge: {
    title: string;
    prompt: string;
    lead: string;
    helps: string[];
    saathiHref: string;
    saathiLinkLabel: string;
  };
  whoCanApply: { title: string; lead: string; roles: string[]; note: string };
  questions: { title: string; lead: string; items: string[] };
  expressInterest: {
    eyebrow: string;
    title: string;
    lead: string;
    whatsappMessage: string;
    whatsappLabel: string;
    emailSubject: string;
    emailBody: string;
    emailLabel: string;
    reassurance: string;
  };
  closing: { title: string; body: string; primaryCta: string };
  saathiHref: string;
};

export const mentorLanding = {
  slug: 'be-a-seva-mentor',
  personas: ['expert', 'leader', 'connector'],
  saathiHref: '/be-a-sevapremi-saathi',

  seo: {
    title: 'Become a SevaMentor | Guide Future Community Leaders | SevaPremi',
    description:
      'Support and guide SevaPremi Saathis through flexible mentoring. Share your experience, develop future community leaders, and contribute to collective prosperity.',
    keywords: [
      'mentor',
      'volunteering',
      'community leadership',
      'youth mentoring',
      'social impact',
      'SevaPremi',
      'civic leadership',
      'fellowship',
      'community development',
    ],
  },

  hero: {
    eyebrow: 'For Mentors',
    headline: 'Become a SevaMentor',
    subheadline: 'Guide future community builders. Share your experience. Create lasting impact.',
    supporting:
      'SevaMentors support SevaPremi Saathis through guidance, encouragement, feedback, and knowledge sharing. Whether you can contribute one hour a month or a few hours each week, your experience can help young changemakers grow faster and create meaningful impact in their communities.',
    highlights: [
      'Flexible engagement',
      'Mentor individuals or small groups',
      'Remote or in-person',
      'Support real community projects',
      'Join a network of purpose-driven leaders',
    ],
    primaryCta: 'Apply as a SevaMentor',
    secondaryCta: {
      label: 'Learn About SevaPremi Saathi Fellowship',
      href: '/be-a-sevapremi-saathi',
    },
  },

  whatIs: {
    title: 'What is a SevaMentor?',
    body: 'A SevaMentor is an experienced professional, entrepreneur, educator, researcher, creator, community leader, or practitioner who guides SevaPremi Saathis on their journey of learning, leadership, and community impact. SevaMentors help Fellows transform ideas into action, overcome challenges, develop practical skills, and build confidence. Mentors are not expected to have all the answers — their role is to ask thoughtful questions, share experiences, provide perspective, and encourage continuous learning.',
  },

  contribute: {
    title: 'How SevaMentors contribute',
    lead: 'Pick the shape of support that fits you. Most mentors mix and match over time.',
    cards: [
      {
        title: 'One-to-One Mentoring',
        icon: 'UserRound',
        points: [
          'Personalized guidance',
          'Goal setting & accountability',
          'Help Fellows navigate challenges',
        ],
      },
      {
        title: 'Group Mentoring',
        icon: 'Users',
        points: [
          'Facilitate peer learning circles',
          'Workshops & masterclasses',
          'Share tools, frameworks, case studies',
        ],
      },
      {
        title: 'Project Guidance',
        icon: 'ClipboardCheck',
        points: [
          'Review project plans',
          'Feedback on research & presentations',
          'Support community initiatives & events',
        ],
      },
      {
        title: 'Network Building',
        icon: 'Network',
        points: [
          'Introduce experts & organizations',
          'Connect Fellows with opportunities',
          'Encourage cross-sector collaboration',
        ],
      },
    ],
  },

  areas: {
    title: 'Areas of mentorship',
    lead: 'Whatever your expertise, there is a Fellow who needs it. A few of the areas mentors guide in:',
    items: [
      'Research & Problem Solving',
      'AI & Digital Tools',
      'Prompt Engineering',
      'UX Research',
      'Software Testing',
      'Data Analysis',
      'Documentation',
      'Communication & Presentations',
      'Content Creation',
      'Graphic Design',
      'Video Production',
      'Social Media Marketing',
      'Business Development',
      'Project Management',
      'Process Improvement',
      'Community Development',
      'Volunteer Management',
      'Leadership Development',
      'Revenue Generation',
      'Impact Analysis',
    ],
  },

  engagement: {
    title: 'Flexible engagement options',
    lead: 'Start where you are comfortable — you can adjust your involvement anytime.',
    note: 'Most SevaMentors give their time freely. A structured, optional paid track (₹500 per session) is also available for those who prefer it.',
    tiers: [
      {
        name: 'SevaGuide',
        cadence: '1–2 hrs / month',
        icon: 'Compass',
        points: ['Answer questions & share insights', 'Occasional group sessions'],
      },
      {
        name: 'SevaCoach',
        cadence: '2–4 hrs / month',
        icon: 'Handshake',
        featured: true,
        points: ['Mentor a small group of Fellows', 'Join planning & showcase sessions'],
      },
      {
        name: 'SevaAdvisor',
        cadence: '4+ hrs / month',
        icon: 'Rocket',
        points: [
          'Support mission projects',
          'Facilitate workshops',
          'Build strategic partnerships',
        ],
      },
    ],
  },

  why: {
    title: 'Why become a SevaMentor?',
    benefits: [
      {
        title: 'Create Meaningful Impact',
        icon: 'Sparkles',
        body: 'Your guidance ripples outward — into projects, communities, and the people a Fellow goes on to help.',
      },
      {
        title: 'Give Back Through Experience',
        icon: 'HeartHandshake',
        body: 'Turn the lessons you learned the hard way into a shortcut for someone just starting out.',
      },
      {
        title: 'Learn From Emerging Talent',
        icon: 'Lightbulb',
        body: 'Fresh perspectives, new tools, and ground-level insight flow back to you, too.',
      },
      {
        title: 'Expand Your Network',
        icon: 'Globe',
        body: 'Meet purpose-driven Fellows, mentors, and partner organisations across sectors.',
      },
      {
        title: 'Develop Your Leadership',
        icon: 'TrendingUp',
        body: 'Mentoring sharpens the coaching, listening, and feedback skills that define great leaders.',
      },
      {
        title: 'Contribute Flexibly',
        icon: 'Clock',
        body: 'An hour a month or a few hours a week — you set the pace, and adjust it anytime.',
      },
    ],
  },

  fellowship: {
    title: 'The SevaPremi Fellowship experience',
    lead: 'Each SevaPremi Saathi cohort includes up to 15 Fellows and meets three times every week. SevaMentors can join one or more of these based on interest and availability.',
    saathiHref: '/be-a-sevapremi-saathi',
    sessions: [
      {
        title: 'Weekly Planning Session',
        icon: 'CalendarCheck',
        body: 'Fellows set goals, identify priorities, and seek support.',
      },
      {
        title: 'Peer Learning Circle',
        icon: 'MessagesSquare',
        body: 'Discussions, workshops, and case studies.',
      },
      {
        title: 'Progress Showcase',
        icon: 'Presentation',
        body: 'Present work, receive feedback, and celebrate achievements.',
      },
    ],
    footnote: 'Curious about the Fellowship Fellows go through? Explore the Saathi Fellowship.',
  },

  stewardChallenge: {
    title: 'The Community Steward Challenge',
    prompt:
      'What would I do if I were responsible for improving the lives of 100,000 people in my locality?',
    lead: 'Every Fellow is invited to imagine this. Mentors help Fellows:',
    helps: [
      'Identify local challenges',
      'Understand stakeholder ecosystems',
      'Design mission projects',
      'Develop implementation plans',
      'Measure outcomes and impact',
    ],
    saathiHref: '/be-a-sevapremi-saathi',
    saathiLinkLabel: 'See how the Challenge shapes the Saathi Fellowship',
  },

  whoCanApply: {
    title: 'Who can apply?',
    lead: 'SevaMentors come from every corner of working life:',
    roles: [
      'Professionals',
      'Entrepreneurs',
      'Educators',
      'Researchers',
      'Designers',
      'Technologists',
      'Creators',
      'NGO Leaders',
      'Corporate Professionals',
      'Government Officials',
      'Community Leaders',
      'Retired Experts',
      'University Students with specialized expertise',
    ],
    note: 'No prior mentoring experience required.',
  },

  questions: {
    title: 'What the application will ask',
    lead: "A quick preview of the Express Interest questions — there's no need to prepare, just be yourself.",
    items: [
      'What motivates you to become a SevaMentor?',
      'Which areas would you like to mentor in?',
      'What relevant experience or expertise would you like to share?',
      'How much time can you contribute each month?',
      'Would you prefer one-to-one, group, workshops, or project guidance?',
      'What communities or causes are you most passionate about?',
    ],
  },

  expressInterest: {
    eyebrow: 'Express Interest',
    title: 'Tell us you’re in',
    lead: 'No long form yet — just send a message and our team will follow up to match you with Fellows who need your expertise.',
    whatsappMessage: "Hi SevaPremi — I'd like to become a SevaMentor and guide Saathis.",
    whatsappLabel: 'Message us on WhatsApp',
    emailSubject: 'Becoming a SevaMentor',
    emailBody:
      "Hi SevaPremi team,\n\nI'd like to become a SevaMentor and guide Saathis.\n\nAreas I could mentor in:\nTime I can contribute each month:\nPreferred format (one-to-one / group / workshops / projects):\nCommunities or causes I care about:\n\nThanks!",
    emailLabel: 'Email the team',
    reassurance: 'We typically reply within a couple of working days.',
  },

  closing: {
    title: 'Your experience can accelerate someone’s journey.',
    body: 'A single conversation, a thoughtful question, or a shared experience can create a ripple effect that benefits entire communities. Join SevaPremi as a mentor and help develop future community builders for collective prosperity.',
    primaryCta: 'Become a SevaMentor',
  },
} satisfies MentorLandingContent;
