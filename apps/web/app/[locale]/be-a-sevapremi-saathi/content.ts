/**
 * Typed, editable content for the SevaPremi Saathi Fellowship landing page.
 *
 * i18n is postponed (see CLAUDE.md / docs/i18n-postponed.md), so copy lives in
 * this local module rather than the next-intl catalog — same pattern as
 * /be-a-seva-mentor and the stakeholder one-pagers. Icon fields are
 * lucide-react names resolved by the ICONS map in page.tsx.
 *
 * Founder spec of 10 Jul 2026: ₹1,200/month fee, no stipend, 500 hours,
 * hybrid, cohorts of up to 15 Fellows, assigned SevaMentor.
 */

export type IconCard = { title: string; body: string; icon: string };
export type IconItem = { title: string; icon: string };
export type FactTile = { label: string; value: string; icon: string; href?: string };
export type FaqItem = { id: string; question: string; answer: string };
export type SelectionStage = { title: string; body: string };

export type FellowshipFormCopy = {
  title: string;
  lead: string;
  fields: {
    name: string;
    namePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    locality: string;
    localityPlaceholder: string;
    age: string;
    languages: string;
    languagesPlaceholder: string;
    why: string;
    whyPlaceholder: string;
    past: string;
    pastPlaceholder: string;
    time: string;
    noPolitical: string;
    charterRead: string;
  };
  charterLink: string;
  submit: string;
  submitting: string;
  success: { title: string; body: string };
  error: { generic: string; validation: string };
  stickyCta: string;
};

// Rolling admissions (founder decision, 12 Jul 2026): no fixed cohort dates.
// Applications stay open year-round; selected Fellows are invited to join as
// seats open, and each cohort forms around its accepted Fellows.
const admissionsValue = 'Rolling — apply anytime, join on selection';

export const fellowship = {
  slug: 'be-a-sevapremi-saathi',
  programName: 'SevaPremi Saathi Fellowship',
  fellowTitle: 'SevaPremi Saathi Fellow',
  contactEmail: 'saathi-fellowship@sevapremi.org',
  applyHref: '/saathi/apply',
  mentorHref: '/be-a-seva-mentor',
  helpHref: '/help/saathi',

  meta: {
    title: 'SevaPremi Saathi Fellowship — Experiential Learning for Changemakers',
    description:
      'A 500-hour experiential learning and community leadership fellowship. Hybrid, up to 15 Fellows per cohort, guided by an assigned SevaMentor. ₹1,200/month. Certificate of Completion + Community Impact Portfolio.',
    ogTitle: 'SevaPremi Saathi Fellowship',
    ogDescription: '500 hours · Hybrid · Up to 15 Fellows · Assigned SevaMentor',
  },

  hero: {
    eyebrow: 'SevaPremi Saathi Fellowship',
    title: 'Become a SevaPremi Saathi Fellow.',
    body: 'SevaPremi is pleased to offer interested learners the opportunity to join the SevaPremi Saathi Fellowship — an experiential learning and community leadership program designed to develop future changemakers committed to creating positive social impact.',
    body2:
      'As a Fellow, you will engage in real-world projects focused on community development, research, technology, communication, leadership, and civic innovation.',
    primaryCta: 'Express interest',
    applyCta: 'Apply for the Fellowship',
    secondaryCta: 'Email the team',
    tertiaryCta: 'Read about the Saathi role',
  },

  details: {
    title: 'The fellowship at a glance',
    facts: [
      { label: 'Fellowship title', value: 'SevaPremi Saathi Fellow', icon: 'BadgeCheck' },
      { label: 'Organization', value: 'SevaPremi', icon: 'HeartHandshake' },
      { label: 'Admissions', value: admissionsValue, icon: 'CalendarCheck' },
      { label: 'Commitment', value: '500 learning and contribution hours', icon: 'Clock' },
      { label: 'Mode', value: 'Hybrid — online and offline', icon: 'Globe' },
      { label: 'Cohort size', value: 'Up to 15 Fellows', icon: 'Users' },
      { label: 'Fellowship fee', value: '₹1,200 per month', icon: 'IndianRupee' },
      {
        label: 'Reporting to',
        value: 'Your assigned SevaMentor',
        icon: 'GraduationCap',
        href: '/be-a-seva-mentor',
      },
    ] as FactTile[],
  },

  role: {
    title: 'The role you grow into',
    lead: 'The fellowship trains you toward the Saathi role — the official, verified ground-leader for one defined area. Vertical-agnostic: Saathis shepherd any problem in their area, not just one cause.',
    items: [
      {
        title: 'Verify problems on the ground',
        body: 'Turn community signals into trustworthy public records.',
        icon: 'CheckCircle2',
      },
      {
        title: 'Recruit Changeleaders',
        body: 'Find and onboard the people who will lead Mission Circles in your area.',
        icon: 'Users',
      },
      {
        title: 'Connect stakeholders',
        body: 'RWAs, panchayat, local government, NGOs, schools, hospitals — bring them to the table.',
        icon: 'Handshake',
      },
      {
        title: 'Train new volunteers',
        body: 'Apprentice the next cohort of Saathis. Saathis multiply Saathis.',
        icon: 'GraduationCap',
      },
      {
        title: 'Surface inspirations',
        body: 'Capture what already works in your area so other localities can learn.',
        icon: 'Sparkles',
      },
      {
        title: 'Anchor a monthly area review',
        body: 'Convene the Local Leaders Forum to keep work honest and accountable.',
        icon: 'CalendarCheck',
      },
      {
        title: 'Be the human face of SevaPremi',
        body: 'When someone in your area needs SevaPremi, they look for you.',
        icon: 'Heart',
      },
    ] as IconCard[],
  },

  weekly: {
    title: 'Your week as a Fellow',
    lead: 'The fellowship includes three weekly sessions:',
    sessions: [
      {
        title: 'Planning and Accountability Session',
        body: 'Set goals and plan activities for the upcoming week.',
        icon: 'CalendarCheck',
      },
      {
        title: 'Peer Learning Circle',
        body: 'Learn collaboratively through discussions, workshops, and case studies.',
        icon: 'MessagesSquare',
      },
      {
        title: 'Progress Showcase Session',
        body: 'Present completed work, share insights, and receive feedback.',
        icon: 'Presentation',
      },
    ] as IconCard[],
  },

  missions: {
    title: 'Mission areas',
    lead: 'During the fellowship, you will contribute to one or more of the following areas:',
    items: [
      { title: 'Community Research and Documentation', icon: 'FileSearch' },
      { title: 'Communication and Content Creation', icon: 'Megaphone' },
      { title: 'AI and Technology Applications', icon: 'Sparkles' },
      { title: 'Community Building and Volunteer Management', icon: 'Users' },
      { title: 'Project and Process Management', icon: 'ClipboardList' },
      { title: 'Data Analytics and Impact Assessment', icon: 'BarChart3' },
      { title: 'Revenue and Sustainability Initiatives', icon: 'TrendingUp' },
    ] as IconItem[],
  },

  expectations: {
    title: 'Fellowship expectations',
    lead: 'As a SevaPremi Saathi Fellow, you are expected to:',
    items: [
      'Complete assigned tasks and deliverables responsibly.',
      'Maintain accurate records of your learning and contribution hours.',
      'Participate actively in weekly sessions.',
      'Collaborate respectfully with fellow participants, mentors, and community stakeholders.',
      'Uphold the values of service, integrity, inclusion, and collective prosperity.',
    ],
  },

  completion: {
    title: 'What you take away',
    lead: 'Upon successful completion of the 500-hour fellowship and fulfilment of program requirements:',
    outcomes: [
      {
        title: 'Certificate of Completion',
        body: 'Issued by SevaPremi and verifiable on your public SevaPremi profile.',
        icon: 'Award',
      },
      {
        title: 'Community Impact Portfolio',
        body: 'A documented record of your learnings, contributions and achievements — evidence you carry into work, study, and community leadership.',
        icon: 'BookOpenCheck',
      },
    ] as IconCard[],
    growthNote:
      'We believe your participation will contribute meaningfully to your personal and professional growth while creating positive impact within communities.',
    ladder: {
      title: 'Where this can lead',
      lead: 'Saathi is rung 1 of a public, merit-earned ladder. Every promotion needs evidence — missions led, outcomes verified, cohort feedback, Local Leaders Forum endorsement. No founder appointments, ever.',
      rungs: [
        'Saathi — locality-embedded, cohort-trained.',
        'Senior Saathi — mentors, runs a sub-locality. ≥6 months active + verified impact.',
        'Anchor — multi-locality coordinator. ≥12 months + ≥3 missions led + cohort co-trainer.',
        'Regional Anchor — state-level. ≥24 months + ≥2 emergent sites blooming under your work.',
        'Locality Steward / Solution Steward — 2-year terms, renewable, revocable by Saathi vote at the relevant scope.',
      ],
    },
  },

  care: {
    title: 'Saathi Care',
    body: 'Every cohort has a Saathi Care pod — an editorial-mandated monthly check-in, a quarterly retreat budget, and a sabbatical right after 12 months sustained. A Fellow declaring burnout pauses without any platform-status loss; the network covers their area through a peer buddy. We mean this.',
  },

  forNotFor: {
    title: 'Who this is for',
    forTitle: 'This fellowship is for you if…',
    forItems: [
      "You're 18-30, or older and youthful in spirit.",
      'You can commit to 500 hours of learning and contribution.',
      'You know a community in India well — your own neighbourhood, village, or ward.',
      "You're comfortable in your local language and one of English or Hindi.",
      'You believe community trust is built person to person, not by posting.',
      "You're prepared to do hard, slow, public work.",
    ],
    notForTitle: 'This fellowship is not for you if…',
    notForItems: [
      "You're looking for a salaried job or a paid internship.",
      'You only want a credential to add to your resume.',
      'You hold an active electoral or political-party role (or have in the last 5 years).',
      "You can't protect regular weekly time for sessions and project work.",
      'You think showing up online is the same as showing up for people.',
    ],
  },

  selection: {
    title: 'How we select',
    lead: 'Cohorts are capped at 15 Fellows, so selection is real. Six weighted factors — public, not discretionary. We are inviting you to do meaningful work, not selling you a course.',
    factors: [
      'Time commitment — consistent weekly hours, sustained through 500 hours.',
      'Charter alignment — interview plus scenario test.',
      "Community embeddedness — you know the area you'll serve, from living or working in it.",
      'Communication — your local language, plus one of English or Hindi.',
      'Conflict-resolution disposition — assessed via case studies.',
      'No active electoral or political-party role in the last 5 years.',
    ],
    processTitle: 'Selection process',
    stages: [
      {
        title: 'Written application',
        body: "Tell us your community, your time, and why you're applying.",
      },
      {
        title: '1:1 conversation',
        body: 'A SevaPremi mentor or steward speaks with you for 45 minutes.',
      },
      {
        title: 'Community conversation',
        body: 'We meet you on your ground — or do a video walkthrough for distance candidates.',
      },
      {
        title: 'Cohort orientation',
        body: 'If selected, you are invited to join and your fellowship begins — no fixed start date to wait for.',
      },
    ] as SelectionStage[],
    pilotTitle: "Pilot localities (you don't have to be in one)",
    pilotBody:
      "We don't pre-allocate areas. Fellows bring their own ground. The list below is context for where cohort conversations are starting first.",
    pilotLocalities: [
      'Auroville',
      'Tiruvannamalai',
      'Dharamshala',
      'Bir',
      'Guwahati',
      'Meghalaya',
      'Nagaland',
      'Patdi Block (Gujarat)',
      'Selected wards in Bengaluru, Pune, Mumbai',
      'One tier-2 city',
    ],
  },

  faq: {
    title: 'Frequently asked',
    items: [
      {
        id: 'fees',
        question: 'What does the fellowship cost?',
        answer:
          'The fellowship fee is ₹1,200 per month. Expressing interest and applying are free.',
      },
      {
        id: 'feeCovers',
        question: 'What does the fee cover?',
        answer:
          'Mentorship by your assigned SevaMentor, the three weekly sessions, and the program structure behind your Community Impact Portfolio and Certificate of Completion. It keeps the program sustainable.',
      },
      {
        id: 'paid',
        question: 'Do I get paid or receive a stipend?',
        answer:
          'No. This is a learning fellowship, not a job or a paid internship. You invest time and a monthly fee; you receive mentorship, structure, a verified track record, a Certificate of Completion, and a Community Impact Portfolio.',
      },
      {
        id: 'employed',
        question: 'Can I do this while studying or working?',
        answer:
          'The mode is hybrid and sessions are scheduled, but 500 hours is a serious commitment. It works best if you can protect consistent weekly time — tell us your situation in the first conversation and we will be honest about fit.',
      },
      {
        id: 'degree',
        question: 'Do I need a degree?',
        answer: 'No. Lived experience of your community weighs more.',
      },
      {
        id: 'mentor',
        question: 'Who guides me through the fellowship?',
        answer:
          'Every Fellow reports to an assigned SevaMentor — an experienced professional who reviews your weekly plans, helps unblock your projects, and gives feedback in the Progress Showcase.',
      },
      {
        id: 'hours',
        question: 'How are the 500 hours counted?',
        answer:
          'They are learning and contribution hours — weekly sessions, structured learning, and real project work across your mission areas. You maintain accurate records of your hours; your SevaMentor reviews them as part of program requirements.',
      },
      {
        id: 'where',
        question: 'Do I need to be in one of the pilot localities?',
        answer: 'No. Bring your own ground. The pilot list is context, not a filter.',
      },
      {
        id: 'language',
        question: 'What languages do I need?',
        answer:
          'Your local language, plus one of English or Hindi. Bilingual is enough; trilingual is a strength.',
      },
      {
        id: 'age',
        question: 'Are there age limits?',
        answer: 'Mostly 18-30. Open to anyone youthful in spirit.',
      },
      {
        id: 'political',
        question: "Can I apply if I'm in a political party?",
        answer:
          'No. We require no active electoral or party role in the last 5 years. The Saathi role must be trusted across political lines.',
      },
      {
        id: 'drop',
        question: 'What if I drop out mid-fellowship?',
        answer:
          'No penalty. No status loss. See Saathi Care above — pause is a real option, and fees stop when you pause.',
      },
      {
        id: 'certificate',
        question: 'Will I get a certificate?',
        answer:
          'Yes — a Certificate of Completion once you finish the 500 hours and program requirements, plus a Community Impact Portfolio documenting your learnings, contributions and achievements. Completion is verifiable on your public SevaPremi profile.',
      },
      {
        id: 'cohort1',
        question: 'When does the next cohort start?',
        answer:
          'Admissions are rolling — there is no fixed start date to wait for. Apply anytime; we review applications as they arrive and invite selected Fellows to join as seats open in a cohort of up to 15.',
      },
      {
        id: 'diaspora',
        question: "I'm Indian but live abroad — can I apply?",
        answer:
          'The current cohort is India-resident only. Diaspora cohorts will follow with a virtual-only option.',
      },
    ] as FaqItem[],
  },

  form: {
    title: 'Express interest',
    lead: 'This is not the application. It tells us you would like to be considered for the next cohort. We will reach out within 7 days for a first conversation.',
    fields: {
      name: 'Your name',
      namePlaceholder: 'Full name',
      phone: 'Phone',
      phonePlaceholder: '+91 98xxxxxxxx',
      email: 'Email (optional but useful)',
      emailPlaceholder: 'you@example.com',
      locality: 'The community you would serve',
      localityPlaceholder: 'Village, ward, neighbourhood — be specific',
      age: 'Age (optional)',
      languages: 'Languages you speak',
      languagesPlaceholder: 'Tamil, English, Hindi',
      why: 'Why you want to do this (max 500 chars, optional)',
      whyPlaceholder: 'What pulled you to this?',
      past: 'Past community work (max 500 chars, optional)',
      pastPlaceholder: "Anything you've already done in your community or elsewhere",
      time: 'I can commit to the full fellowship — 500 learning and contribution hours, including the three weekly sessions.',
      noPolitical:
        'I have no active electoral or political-party role and have not in the last 5 years.',
      charterRead: 'I have read the SevaPremi Charter and accept its principles.',
    },
    charterLink: 'Read the Charter',
    submit: 'Send my interest',
    submitting: 'Sending…',
    success: {
      title: "Thanks — we'll be in touch.",
      body: 'We read every signal. A member of the SevaPremi team will reach out within 7 days for a first conversation.',
    },
    error: {
      generic:
        'Something went wrong. Please try again, or email saathi-fellowship@sevapremi.org directly.',
      validation: 'Please check the fields highlighted in red.',
    },
    stickyCta: 'Express interest',
  } as FellowshipFormCopy,

  applyBridge: {
    eyebrow: 'Already convinced?',
    title: 'Skip the EOI — apply formally now.',
    body: 'If you have read the Fellowship details and the Charter, and you are ready to commit, you can apply directly. The full application takes ~10 minutes and asks for Aadhaar, a photo, a 60-90 second video intro link, and your proposed duration and skills. A SevaPremi mentor reviews each application personally.',
    cta: 'Apply for the Fellowship',
  },
};
