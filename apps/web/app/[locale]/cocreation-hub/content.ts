import type {
  PersonaKey,
  HubOrgType as HubOrgTypeValue,
  HubExpectedMembers as HubExpectedMembersValue,
} from '@sevapremi/validators';

/**
 * Typed, editable content for the SevaPremi CoCreation Hub landing page.
 *
 * i18n is postponed (see CLAUDE.md / docs/i18n-postponed.md), so copy lives in
 * this local module rather than a next-intl catalog. Mirrors the shape of the
 * SevaMentor landing (apps/web/app/[locale]/be-a-seva-mentor/content.ts).
 * Icon fields are lucide-react names resolved by the ICONS map in page.tsx.
 *
 * Positioning guardrails (founder spec, 12 Jul 2026): SevaPremi is a
 * Community Innovation Platform — never donation- or charity-flavoured copy.
 * The ask is long-term capability building, not occasional volunteering.
 */

export type OrgTypeCard = {
  title: string;
  icon: string;
  description: string;
  participants: string;
  /** Deep-dive one-pager, when one exists (/stakeholders/<kind>). */
  href?: string;
};

export type JourneyStep = { title: string; body: string; icon: string; href?: string };

export type CircleCard = {
  name: string;
  icon: string;
  purpose: string;
  activities: string[];
  /** Live route this circle plugs into, when one exists. */
  link?: { label: string; href: string };
};

export type CadenceColumn = { cadence: string; icon: string; items: string[] };

export type BenefitGroup = { audience: string; icon: string; items: string[] };

export type EcosystemNode = { label: string; icon: string; href?: string };

export type FaqItem = { id: string; question: string; answer: string };

export type HubLandingContent = {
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
    secondaryCta: string;
    orientationWhatsappMessage: string;
  };
  whatIs: { title: string; paragraphs: string[] };
  who: { title: string; lead: string; cards: OrgTypeCard[] };
  howItWorks: { title: string; lead: string; steps: JourneyStep[]; repeatNote: string };
  circles: { title: string; lead: string; note: string; cards: CircleCard[] };
  structure: {
    title: string;
    lead: string;
    ladder: { title: string; body: string; icon: string }[];
    rolesTitle: string;
    roles: { label: string; href?: string }[];
  };
  activities: { title: string; lead: string; columns: CadenceColumn[] };
  example: {
    title: string;
    chip: string;
    lead: string;
    stats: { label: string; value: string }[];
    impact: string;
  };
  benefits: { title: string; lead: string; groups: BenefitGroup[] };
  ecosystem: {
    title: string;
    lead: string;
    center: string;
    nodes: EcosystemNode[];
    connectorsTitle: string;
    connectors: string[];
  };
  faq: { title: string; lead: string; items: FaqItem[] };
  apply: {
    eyebrow: string;
    title: string;
    lead: string;
    whatsappLabel: string;
    whatsappMessage: string;
    emailLabel: string;
    emailSubject: string;
    emailBody: string;
    orientationLabel: string;
    reassurance: string;
    altLead: string;
  };
  form: HubFormCopy;
  closing: { title: string; body: string; primaryCta: string; secondaryCta: string };
};

export type HubFormCopy = {
  fields: {
    orgType: string;
    orgName: string;
    orgNamePlaceholder: string;
    contactName: string;
    contactNamePlaceholder: string;
    roleInOrg: string;
    roleInOrgPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    locality: string;
    localityPlaceholder: string;
    expectedMembers: string;
    circles: string;
    circlesHint: string;
    why: string;
    whyPlaceholder: string;
    consent: string;
  };
  orgTypeOptions: { value: HubOrgTypeValue; label: string }[];
  expectedMembersOptions: { value: HubExpectedMembersValue; label: string }[];
  submit: string;
  submitting: string;
  success: { title: string; body: string };
};

export const hubLanding: HubLandingContent = {
  slug: 'cocreation-hub',
  personas: ['leader', 'connector', 'expert'],

  seo: {
    title: 'Start a SevaPremi CoCreation Hub | Community Innovation Platform',
    description:
      'Bring together students, employees, experts and communities to research local problems, design solutions and act — as one Hub in a nationwide co-creation ecosystem.',
    keywords: [
      'cocreation hub',
      'co-creation hub',
      'community innovation platform',
      'social innovation',
      'employee engagement',
      'CSR programs',
      'campus community program',
      'experiential learning',
      'community problem solving',
      'collective prosperity',
      'SevaPremi',
    ],
  },

  hero: {
    eyebrow: 'For institutions, corporates & communities',
    headline: 'Build a SevaPremi CoCreation Hub',
    subheadline:
      'Bring together students, employees, experts, volunteers, and communities to solve local challenges through research, collaboration, technology, and collective action.',
    supporting:
      'Every organization has talented people. Every community has important problems. A CoCreation Hub connects the two — a standing team inside your organization that researches real local challenges, designs solutions, mobilizes stakeholders, implements projects, and measures what actually changes.',
    highlights: [
      'Part of a nationwide ecosystem',
      'Shared playbooks, mentors & technology',
      'Starts with 10–15 people and one Circle',
      'Impact measured, not assumed',
      'Free during the pilot',
    ],
    primaryCta: 'Start a CoCreation Hub',
    secondaryCta: 'Book an Orientation Session',
    orientationWhatsappMessage:
      "Namaste! I'd like to book an orientation session about starting a SevaPremi CoCreation Hub. Organization: ___ | City: ___ | Preferred day & time: ___",
  },

  whatIs: {
    title: 'What is a SevaPremi CoCreation Hub?',
    paragraphs: [
      'A CoCreation Hub is a local community of people working together to improve society. Instead of working individually, members collaborate in small teams, share knowledge, build partnerships, and implement solutions.',
      'Every Hub becomes part of the larger SevaPremi ecosystem, where ideas, playbooks, mentors, technologies, and experiences are shared across India — so your Hub never starts from zero.',
    ],
  },

  who: {
    title: 'Who can start a Hub?',
    lead: 'Any organization with people who want to build — a Hub adapts to your context.',
    cards: [
      {
        title: 'Academic Institution',
        icon: 'GraduationCap',
        description:
          'Schools, colleges and universities turn coursework into live community research and projects.',
        participants: 'Students · Faculty · Alumni · Research cells',
        href: '/stakeholders/college',
      },
      {
        title: 'Corporate',
        icon: 'Building2',
        description:
          'Companies build leadership and purpose by solving problems near their offices and plants.',
        participants: 'Employees · CSR teams · HR & L&D · Innovation teams',
        href: '/stakeholders/business',
      },
      {
        title: 'NGO',
        icon: 'HeartHandshake',
        description:
          'NGOs multiply their reach with structured volunteer teams, playbooks and shared tooling.',
        participants: 'Program staff · Field teams · Volunteers',
        href: '/stakeholders/ngo',
      },
      {
        title: 'Community',
        icon: 'Users',
        description:
          'Neighbourhoods, villages and informal groups organize around the problems they live with.',
        participants: 'Residents · Youth groups · SHGs · Local leaders',
      },
      {
        title: 'Government Department',
        icon: 'Landmark',
        description:
          'Departments co-create with citizens — grounded research in, tested solutions out.',
        participants: 'Officials · Ward officers · Program cells',
        href: '/stakeholders/government',
      },
      {
        title: 'Startup',
        icon: 'Rocket',
        description:
          'Startups apply product thinking to public problems and grow civic-minded teams.',
        participants: 'Founders · Product & engineering · Design',
      },
      {
        title: 'Incubator & Coworking',
        icon: 'Warehouse',
        description:
          'Innovation spaces host cross-company Hubs their member community runs together.',
        participants: 'Member startups · Mentors · Community managers',
      },
      {
        title: 'Professional Association',
        icon: 'BriefcaseBusiness',
        description:
          'Doctors, engineers, lawyers, CAs — domain expertise pointed at local challenges.',
        participants: 'Members · Chapter leads · Student wings',
      },
      {
        title: 'Resident Welfare Association',
        icon: 'Home',
        description: 'RWAs and housing societies move from complaint groups to solution teams.',
        participants: 'Residents · Committee members · Facility teams',
        href: '/stakeholders/rwa',
      },
      {
        title: 'Village Panchayat',
        icon: 'Trees',
        description:
          'Panchayats anchor village-scale Hubs that plan, implement and track local development.',
        participants: 'Panchayat members · Anganwadi & ASHA workers · Youth',
      },
      {
        title: 'Self Help Group',
        icon: 'Handshake',
        description:
          'SHG networks add collective problem-solving and livelihoods to their savings discipline.',
        participants: 'SHG members · Federation leaders · Bank sakhis',
      },
      {
        title: 'Religious or Spiritual Organization',
        icon: 'Sparkles',
        description:
          'Congregations channel their spirit of seva into organized, measurable community work.',
        participants: 'Volunteers · Youth wings · Trustees',
      },
      {
        title: 'Youth Organization',
        icon: 'Flame',
        description:
          'Youth clubs and networks get a real portfolio: research, projects and leadership roles.',
        participants: 'Young leaders · Student bodies · Sports clubs',
      },
    ],
  },

  howItWorks: {
    title: 'How it works',
    lead: 'A Hub runs a simple, repeatable loop — every cycle makes the next one stronger.',
    steps: [
      {
        title: 'Form a Hub',
        body: 'Name a coordinator, get leadership blessing, and register your Hub with SevaPremi.',
        icon: 'Flag',
      },
      {
        title: 'Recruit members',
        body: 'Invite 10–15 committed people to start — students, employees, residents, well-wishers.',
        icon: 'UserPlus',
      },
      {
        title: 'Choose local challenges',
        body: 'Pick 1–3 problems that matter within walking distance of your organization.',
        icon: 'MapPin',
        href: '/problems',
      },
      {
        title: 'Form Working Circles',
        body: 'Small teams with clear capabilities — start with one Circle, add more as you grow.',
        icon: 'CircleDot',
      },
      {
        title: 'Design solutions',
        body: 'Research root causes and shape Solution Blueprints, with AI screening and expert review.',
        icon: 'PenTool',
        href: '/solution-blueprints',
      },
      {
        title: 'Implement projects',
        body: 'Run pilots and projects as Action Circles with named owners and subprojects.',
        icon: 'Hammer',
        href: '/action-circles',
      },
      {
        title: 'Measure impact',
        body: 'Track progress on the platform — outputs, outcomes, and what the community says changed.',
        icon: 'Gauge',
      },
      {
        title: 'Share learnings',
        body: 'Publish success and failure stories so every Hub in India learns from your cycle.',
        icon: 'BookOpen',
        href: '/stories',
      },
      {
        title: 'Repeat',
        body: 'Adopt the next challenge with a stronger team, better playbooks and real credibility.',
        icon: 'RefreshCw',
      },
    ],
    repeatNote: 'Most Hubs run this loop once a semester or quarter.',
  },

  circles: {
    title: 'Working Circles',
    lead: 'Every Hub is made of Circles — small teams, each focused on one capability. Start with one; add Circles as members find their strengths.',
    note: 'Circle names are a starting menu, not a rulebook — rename and combine them to fit your Hub.',
    cards: [
      {
        name: 'Solution Design Circle',
        icon: 'Lightbulb',
        purpose:
          'Research local challenges, understand root causes, and design Solution Blueprints.',
        activities: [
          'Research',
          'Interviews',
          'Surveys',
          'Stakeholder mapping',
          'Solution design',
          'Playbooks',
        ],
        link: { label: 'See Solution Blueprints', href: '/solution-blueprints' },
      },
      {
        name: 'Action Circle',
        icon: 'Target',
        purpose: 'Implement and improve community solutions on the ground.',
        activities: [
          'Community projects',
          'Pilots',
          'Events',
          'Awareness campaigns',
          'Volunteering',
        ],
        link: { label: 'Browse Action Circles', href: '/action-circles' },
      },
      {
        name: 'Platform & AI Circle',
        icon: 'Cpu',
        purpose: 'Build the technology and AI systems your Hub and the wider network run on.',
        activities: [
          'Product design',
          'AI & automation',
          'UX',
          'Software testing',
          'Knowledge systems',
        ],
      },
      {
        name: 'People & Learning Circle',
        icon: 'GraduationCap',
        purpose: 'Develop volunteers into leaders through mentoring and structured learning.',
        activities: ['Mentoring', 'Fellowships', 'Volunteer management', 'Learning circles'],
        link: { label: 'Meet SevaMentors', href: '/be-a-seva-mentor' },
      },
      {
        name: 'Media & Storytelling Circle',
        icon: 'Clapperboard',
        purpose: 'Document the work and inspire the next hundred members.',
        activities: ['Graphic design', 'Video', 'Photography', 'Social media', 'Content'],
        link: { label: 'Read community stories', href: '/stories' },
      },
      {
        name: 'Knowledge Circle',
        icon: 'Library',
        purpose: 'Build the community knowledge repository your locality deserves.',
        activities: [
          'Problem library',
          'Solution Blueprints',
          'Locality profiles',
          'Documentation',
          'Website content',
        ],
        link: { label: 'Explore the problem library', href: '/problems' },
      },
      {
        name: 'Community Outreach Circle',
        icon: 'Megaphone',
        purpose: 'Invite more people into the movement, on campus and beyond.',
        activities: [
          'Campus outreach',
          'Events promotion',
          'Community campaigns',
          'Digital outreach',
        ],
        link: { label: 'Why people join SevaPremi', href: '/be-a-sevapremi' },
      },
      {
        name: 'Partnership & Ecosystem Circle',
        icon: 'Network',
        purpose: 'Build the collaborations that make solutions stick.',
        activities: ['NGOs', 'Government', 'Experts', 'Corporate partners', 'Influencers'],
        link: { label: 'See the solver network', href: '/solvers' },
      },
      {
        name: 'Impact & Insights Circle',
        icon: 'LineChart',
        purpose: 'Measure outcomes honestly and help every Circle improve continuously.',
        activities: [
          'Dashboards',
          'Analytics',
          'Impact reports',
          'Case studies',
          'Learning reviews',
        ],
      },
      {
        name: 'Sustainable Marketplace Circle',
        icon: 'ShoppingBag',
        purpose: 'Support eco-friendly local livelihoods through the Sahayog Bazaar marketplace.',
        activities: ['Vendor onboarding', 'SHGs', 'Artisans', 'FPOs', 'Catalog management'],
        link: { label: 'Visit Sahayog Bazaar', href: '/sahayog-bazaar' },
      },
    ],
  },

  structure: {
    title: 'How a Hub is structured',
    lead: 'Light structure, clear ownership — enough to keep projects moving without committees.',
    ladder: [
      {
        title: 'Hub Coordinator',
        body: 'Owns the Hub relationship, cadence and health. One person, named on day one.',
        icon: 'UserRound',
      },
      {
        title: 'Circle Leads',
        body: 'One lead per Working Circle — sets goals, runs the weekly rhythm, grows members.',
        icon: 'UsersRound',
      },
      {
        title: 'Members',
        body: 'Students, employees, residents and experts contributing a few hours a week.',
        icon: 'Users',
      },
      {
        title: 'Projects',
        body: 'Every Circle ships real projects with owners, timelines and published outcomes.',
        icon: 'FolderKanban',
      },
    ],
    rolesTitle: 'Roles a Hub can draw on',
    roles: [
      { label: 'Faculty Coordinators' },
      { label: 'Corporate Champions' },
      { label: 'Community Leaders', href: '/members' },
      { label: 'SevaMentors', href: '/be-a-seva-mentor' },
      { label: 'Subject Experts', href: '/solution-experts' },
      { label: 'Volunteers' },
    ],
  },

  activities: {
    title: 'The rhythm of a Hub',
    lead: 'A predictable cadence keeps momentum without burning anyone out.',
    columns: [
      {
        cadence: 'Weekly',
        icon: 'CalendarDays',
        items: ['Planning meeting', 'Learning circle', 'Project review'],
      },
      {
        cadence: 'Monthly',
        icon: 'CalendarCheck',
        items: ['Community event', 'Knowledge sharing', 'Volunteer drive'],
      },
      {
        cadence: 'Quarterly',
        icon: 'CalendarRange',
        items: ['Solution showcase', 'Impact review', 'Community dialogue'],
      },
      {
        cadence: 'Annual',
        icon: 'Trophy',
        items: ['SevaPremi Summit', 'Awards', 'Innovation showcase'],
      },
    ],
  },

  example: {
    title: 'What a campus Hub can look like',
    chip: 'Illustrative example',
    lead: 'A college CoCreation Hub after its first full year — indicative numbers for a well-run campus Hub, not a report from a specific institution.',
    stats: [
      { label: 'Student members', value: '120' },
      { label: 'Faculty involved', value: '8' },
      { label: 'Projects delivered', value: '12' },
      { label: 'Working Circles', value: '5' },
      { label: 'Community partners', value: '18' },
      { label: 'NGO collaborations', value: '7' },
    ],
    impact: '15,000 citizens reached through projects, campaigns and events.',
  },

  benefits: {
    title: 'What everyone gains',
    lead: 'A Hub is not charity overhead — it compounds value for every group involved.',
    groups: [
      {
        audience: 'Students',
        icon: 'GraduationCap',
        items: [
          'Leadership experience with real stakes',
          'A portfolio of shipped projects',
          'Research and field skills',
          'Hands-on AI and product skills',
          'Community standing before graduation',
        ],
      },
      {
        audience: 'Employees',
        icon: 'BriefcaseBusiness',
        items: [
          'Leadership beyond the org chart',
          'Purpose that survives Mondays',
          'Cross-functional networking',
          'Innovation practice on hard problems',
          'Meaningful CSR participation',
        ],
      },
      {
        audience: 'Organizations',
        icon: 'Building2',
        items: [
          'Employee engagement that lasts',
          'Experiential learning built in',
          'An innovation muscle, exercised monthly',
          'Deep community relationships',
          'Credible, measured social impact',
        ],
      },
      {
        audience: 'Communities',
        icon: 'Users',
        items: [
          'More skilled hands on local problems',
          'Better-designed, tested solutions',
          'Knowledge that stays after projects end',
          'Long-term institutional partnerships',
        ],
      },
    ],
  },

  ecosystem: {
    title: 'The SevaPremi ecosystem',
    lead: 'Your Hub is local. Its leverage is national — every Hub draws on and contributes to the same shared network.',
    center: 'SevaPremi',
    nodes: [
      { label: 'Academic Hubs', icon: 'GraduationCap' },
      { label: 'Corporate Hubs', icon: 'Building2' },
      { label: 'Community Hubs', icon: 'Home' },
      { label: 'NGO Hubs', icon: 'HeartHandshake' },
      { label: 'Government Hubs', icon: 'Landmark' },
      { label: 'SevaLeader Network', icon: 'Award', href: '/solvers' },
      { label: 'Donor Network', icon: 'HandCoins', href: '/funding' },
    ],
    connectorsTitle: 'All connected through',
    connectors: [
      'Knowledge',
      'Technology',
      'Mentors',
      'Solution Blueprints',
      'Partnerships',
      'Shared learning',
      'Impact measurement',
    ],
  },

  faq: {
    title: 'Frequently asked questions',
    lead: 'The practical details, straight.',
    items: [
      {
        id: 'who-can-start',
        question: 'Who can start a Hub?',
        answer:
          'Any organization or community group with a named coordinator and leadership support — colleges, companies, NGOs, RWAs, panchayats, SHGs, associations, youth groups. Individuals who want to champion a Hub inside their organization are exactly who we run orientation sessions for.',
      },
      {
        id: 'how-many-people',
        question: 'How many people are needed?',
        answer:
          '10–15 committed members is a healthy start. Small and consistent beats large and occasional — many strong Hubs begin with a single team meeting weekly and grow from their first visible project.',
      },
      {
        id: 'one-circle',
        question: 'Can we start with one Circle?',
        answer:
          'Yes — most Hubs should. Pick the Circle that matches your people (a Solution Design Circle for research-minded teams, an Action Circle for hands-on ones) and add more as members discover their strengths.',
      },
      {
        id: 'membership-fee',
        question: 'Is there any membership fee?',
        answer:
          'No. Starting and running a CoCreation Hub is free during the pilot. If that ever changes, existing Hubs will hear it from us first, with plenty of notice.',
      },
      {
        id: 'multiple-colleges',
        question: 'Can multiple colleges collaborate?',
        answer:
          'Yes. Each campus runs its own Hub so ownership stays local, and Hubs collaborate freely — joint projects, shared showcases, inter-Hub learning reviews. The ecosystem is designed for exactly this.',
      },
      {
        id: 'sponsor-projects',
        question: 'Can companies sponsor projects?',
        answer:
          'Yes. Companies can fund specific projects or pledge support to problems they care about. SevaPremi never holds donated funds — support flows directly from sponsor to the implementing organization, recorded transparently on the platform.',
      },
      {
        id: 'ngos-join',
        question: 'Can NGOs join?',
        answer:
          'Absolutely — as Hub founders, as implementation partners to institutional Hubs, or both. NGOs bring field depth that student and employee teams need; Hubs bring NGOs structured, skilled volunteer capacity.',
      },
      {
        id: 'experts-mentor',
        question: 'Can experts mentor multiple Hubs?',
        answer:
          'Yes. SevaMentors and subject experts serve across Hubs — that cross-pollination is one of the main benefits of being part of a national network rather than an isolated program.',
      },
      {
        id: 'impact-measured',
        question: 'How is impact measured?',
        answer:
          'On the platform, per project: problems adopted, Action Circle progress, outputs delivered, and outcomes reported in quarterly impact reviews. Results — including honest failures — are published as stories, so claims stay verifiable.',
      },
    ],
  },

  apply: {
    eyebrow: 'Start your Hub',
    title: 'Apply to start a CoCreation Hub',
    lead: 'Tell us about your organization — we respond within two working days with next steps and an orientation slot.',
    whatsappLabel: 'Apply on WhatsApp',
    whatsappMessage:
      'Namaste! I want to start a SevaPremi CoCreation Hub. Organization: ___ | Type (college / company / NGO / community / government / other): ___ | City: ___ | My role: ___ | Approx. members to start: ___',
    emailLabel: 'Apply by email',
    emailSubject: 'CoCreation Hub — application to start',
    emailBody:
      'Namaste SevaPremi team,\n\nWe would like to start a SevaPremi CoCreation Hub.\n\nOrganization:\nOrganization type (college / company / NGO / community / government / other):\nCity / locality:\nMy name and role:\nApproximate members to start:\nAnything else you should know:\n\nThank you!',
    orientationLabel: 'Book an Orientation Session',
    reassurance:
      'No commitment yet — applying starts a conversation. An orientation session is the easiest first step for most organizations.',
    altLead: 'Prefer to talk first? Reach us directly:',
  },

  form: {
    fields: {
      orgType: 'Organization type',
      orgName: 'Organization name',
      orgNamePlaceholder: 'e.g. Sunrise College of Engineering',
      contactName: 'Your name',
      contactNamePlaceholder: 'Full name',
      roleInOrg: 'Your role (optional)',
      roleInOrgPlaceholder: 'e.g. Professor, HR Head, Secretary',
      phone: 'Phone / WhatsApp',
      phonePlaceholder: '+91 …',
      email: 'Email (optional)',
      emailPlaceholder: 'you@organization.org',
      locality: 'City / locality',
      localityPlaceholder: 'e.g. Aundh, Pune',
      expectedMembers: 'Members to start with (optional)',
      circles: 'Working Circles you are drawn to (optional)',
      circlesHint: 'Pick any — this only helps us tailor your orientation.',
      why: 'Why a Hub at your organization? (optional)',
      whyPlaceholder: 'A line or two about the problems or people you have in mind…',
      consent: 'You may contact me on WhatsApp or email about starting this Hub.',
    },
    orgTypeOptions: [
      { value: 'academic', label: 'Academic institution' },
      { value: 'corporate', label: 'Corporate' },
      { value: 'ngo', label: 'NGO' },
      { value: 'community', label: 'Community group' },
      { value: 'government', label: 'Government department' },
      { value: 'startup', label: 'Startup' },
      { value: 'incubator_coworking', label: 'Incubator / coworking' },
      { value: 'professional_association', label: 'Professional association' },
      { value: 'rwa', label: 'RWA / housing society' },
      { value: 'village_panchayat', label: 'Village panchayat' },
      { value: 'shg', label: 'Self help group' },
      { value: 'religious_spiritual', label: 'Religious / spiritual organization' },
      { value: 'youth', label: 'Youth organization' },
    ],
    expectedMembersOptions: [
      { value: 'under_10', label: 'Under 10' },
      { value: '10_15', label: '10–15' },
      { value: '15_30', label: '15–30' },
      { value: '30_plus', label: '30+' },
    ],
    submit: 'Apply to start a Hub',
    submitting: 'Submitting…',
    success: {
      title: 'Application received — welcome aboard!',
      body: 'Our team will reach out on WhatsApp or email within two working days to set up your orientation session. Nothing is committed yet — this starts the conversation.',
    },
  },

  closing: {
    title: 'Start your SevaPremi CoCreation Hub',
    body: 'Every organization has people who want to contribute. Every community has problems waiting to be solved. Create a CoCreation Hub and become part of a nationwide movement for Collective Prosperity.',
    primaryCta: 'Apply to start a Hub',
    secondaryCta: 'Schedule an orientation',
  },
};
