import type { PersonaKey, SmartHumanRole } from '@sevapremi/validators';
import { CONTACT_EMAIL, WHATSAPP_COMMUNITY_URL, WHATSAPP_CONTACT_DISPLAY } from '@/lib/constants';

/**
 * Typed, editable copy for the Smart Human campaign landing
 * (`/kids-zero-mobile-phone`).
 *
 * i18n is postponed (CLAUDE.md / docs/i18n-postponed.md), so every string on
 * the page lives here rather than in a next-intl catalog or in JSX — a Marathi
 * twin can later be added the P4.21 way without touching page.tsx.
 *
 * Tone rules this file must keep (pinned by content.test.ts):
 *   - nobody is shamed: not children, not parents, not anyone's past choices
 *   - phones are never called harmful; the subject is the life around the phone
 *   - no statistics, no percentages, no studies, no clinical vocabulary
 *   - rural communities appear as places of strength, never of lack
 *
 * `icon` fields are lucide-react names resolved by the ICONS map in page.tsx.
 */

export type Labelled = { title: string; body: string; icon: string };
export type Step = { label: string; icon: string };
export type FaqItem = { q: string; a: string };
export type NamedLink = { label: string; href: string };
export type PullItem = Labelled & { link?: NamedLink };
/** What a phone can quietly take, and what comes back when it steps aside (P4.25). */
export type TakeItem = { title: string; takes: string; back: string; icon: string };
/** A link whose label is written in another language, so it carries its own `lang`. */
export type LangLink = NamedLink & { lang: string };

/** The 18+ Smart Human guide in each language it exists in (P4.23). */
export const ADULT_GUIDE = {
  lead: 'Over 18? The adult guide —',
  links: [
    { label: 'English', href: '/smart-human', lang: 'en' },
    { label: 'हिंदी', href: '/smart-manav', lang: 'hi' },
    { label: 'मराठी', href: '/smart-manoos', lang: 'mr' },
    { label: 'ગુજરાતી', href: '/smart-manas', lang: 'gu' },
  ] as LangLink[],
};

/** Per-role swaps: CTA labels, coaching copy, and the line in every prefill. */
export type RoleCopy = {
  key: SmartHumanRole;
  chip: string;
  /** How the visitor describes themselves inside the WhatsApp message. */
  messageRole: string;
  primaryCta: string;
  stickyCta: string;
  coach: string;
};

export const SMART_HUMAN_PATH = '/kids-zero-mobile-phone';

export const ROLE_COPY: RoleCopy[] = [
  {
    key: 'parent',
    chip: 'Parent',
    messageRole: 'Parent',
    primaryCta: 'Join the co-creation workshop',
    stickyCta: 'Join the workshop',
    coach:
      'You know your own home better than any programme does. Tell us what a day looks like there and what you have already tried — that is where the blueprint starts.',
  },
  {
    key: 'teacher',
    chip: 'Teacher',
    messageRole: 'Teacher',
    primaryCta: 'Bring the workshop to my school',
    stickyCta: 'Bring it to my school',
    coach:
      'Teachers see thirty childhoods at once. Tell us what you notice across a classroom, and what a school can carry without it becoming extra work.',
  },
  {
    key: 'community_leader',
    chip: 'Community leader',
    messageRole: 'Community leader',
    primaryCta: 'Host a workshop in my village',
    stickyCta: 'Host it in my village',
    coach:
      'Nothing holds without the people who already hold your village together. Tell us who the families listen to, and which spaces children can use.',
  },
  {
    key: 'youth_mentor',
    chip: 'Youth mentor',
    messageRole: 'Youth mentor',
    primaryCta: 'Run a session with my youth group',
    stickyCta: 'Run a youth session',
    coach:
      'Young people will tell you things they will not tell us. Tell us what actually holds their interest where you work, and what falls flat.',
  },
  {
    key: 'ngo',
    chip: 'NGO',
    messageRole: 'NGO team',
    primaryCta: 'Partner on the pilot',
    stickyCta: 'Partner on the pilot',
    coach:
      'You have run programmes in real conditions. Tell us what makes families stay past week two, and what we should not repeat.',
  },
];

export const kidsZeroMobilePhone = {
  slug: 'kids-zero-mobile-phone',
  path: SMART_HUMAN_PATH,
  personas: ['leader', 'expert', 'connector', 'sevapremi'] as PersonaKey[],

  seo: {
    title: 'Kids Zero Mobile Phone — Help Build a Phone-Free Childhood | SevaPremi',
    description:
      'Help build a practical phone-free home programme for children below 18. Join the Smart Human co-creation workshop and receive the blueprint when it launches.',
    keywords: [
      'phone free childhood',
      'children and smartphones',
      'parenting workshop India',
      'rural Maharashtra',
      'Smart Human',
      'screen free activities for children',
      'parent community',
      'SevaPremi',
    ],
    ogAlt: 'Smart Human — what if your child did not need a smartphone?',
  },

  roleChooser: {
    legend: 'I am a…',
    hint: 'This shapes what you see. It stays on your device.',
  },

  // ── 1. Hero ──────────────────────────────────────────────────────────
  hero: {
    eyebrow: 'Smart Human · An invitation to co-create',
    headline: 'What if your child didn’t need a smartphone?',
    subheadline:
      'Let us build a childhood where children play, learn, create, connect and explore the real world, without needing a personal entertainment screen.',
    promise: 'Your child does not need a smartphone to have a rich life.',
    secondaryCta: 'Join the WhatsApp community',
    support: 'For children below 18 · Parents · Educators · Community leaders',
    strips: {
      tagline: 'Less scrolling. More living.',
      full: {
        title: 'A day that fills up',
        steps: [
          { label: 'Wake up', icon: 'Sunrise' },
          { label: 'School', icon: 'School' },
          { label: 'Phone', icon: 'Smartphone' },
          { label: 'Short videos', icon: 'Clapperboard' },
          { label: 'Games', icon: 'Gamepad2' },
          { label: 'Chat', icon: 'MessagesSquare' },
          { label: 'Bed', icon: 'Moon' },
        ] as Step[],
      },
      open: {
        title: 'A day that opens up',
        steps: [
          { label: 'Wake up', icon: 'Sunrise' },
          { label: 'School', icon: 'School' },
          { label: 'Play', icon: 'Bike' },
          { label: 'Friends', icon: 'Users' },
          { label: 'Book', icon: 'BookOpen' },
          { label: 'Making', icon: 'Hammer' },
          { label: 'Family', icon: 'HeartHandshake' },
          { label: 'Sleep', icon: 'Moon' },
        ] as Step[],
      },
      note: 'Both days are real, and most homes move between them. We are interested in one question: what does the second day need in order to be possible?',
    },
  },

  // ── 2. The question ──────────────────────────────────────────────────
  question: {
    title: 'Are we giving children a tool, or a world they can disappear into?',
    lead: 'Phones arrived in our homes faster than any of us could plan for, and every family is working it out as they go. Nobody here is being judged. These are simply the questions parents keep raising with us — and the ones we ask about our own homes.',
    items: [
      'How long can your child stay with one thing before reaching for a screen?',
      'What did your child love doing a year ago that they do less of today?',
      'How much of the week happens outdoors?',
      'Of the time spent on a screen, how much is making something and how much is watching?',
      'When did your family last talk for an hour with nothing else running?',
      'Which practical skills is your child picking up — cooking, repairing, growing, building?',
      'What was the last book your child finished because they wanted to?',
      'What happens in your home when a child says “I am bored”?',
      'If nobody handed them anything to watch, what would your child choose to do?',
    ],
    close: 'Children don’t need more rules. They need a richer life.',
  },

  // ── 3. The life around the phone ─────────────────────────────────────
  areas: {
    title: 'The phone may be the symptom. What about the life around it?',
    lead: 'Take the phone out of the picture for a moment and look at what is left. These six are what we actually care about — and they are where a programme can help.',
    items: [
      {
        title: 'Attention',
        body: 'Staying with one thing long enough to get good at it.',
        icon: 'Target',
      },
      {
        title: 'Physical activity',
        body: 'Running, climbing, cycling, playing — a body that gets used every day.',
        icon: 'Bike',
      },
      {
        title: 'Learning',
        body: 'Curiosity that follows a question further than a feed would take it.',
        icon: 'BookOpen',
      },
      {
        title: 'Creativity',
        body: 'Making something that did not exist in the morning.',
        icon: 'Palette',
      },
      {
        title: 'Relationships',
        body: 'Friends, siblings, parents, grandparents, neighbours — people in the room.',
        icon: 'Users',
      },
      {
        title: 'Real-world skills',
        body: 'Cooking, repairing, growing, building, organising, earning trust.',
        icon: 'Hammer',
      },
    ] as Labelled[],
    hypothesis: {
      eyebrow: 'Our working hypothesis',
      title: 'Zero personal smartphone at home for children below 18.',
      body: 'Everything else stays. Books, outdoor play, sports, family conversation, music, art, television, a shared tablet where it makes sense, hobbies, nature, practical work and community activity — all of it continues.',
      keeps: [
        'Books',
        'Outdoor play',
        'Sports',
        'Family conversation',
        'Music',
        'Art',
        'Television',
        'A shared tablet, where it makes sense',
        'Hobbies',
        'Nature',
        'Practical work',
        'Community activity',
      ],
      closing: 'Technology remains a tool. It does not become the centre of childhood.',
      caveat:
        'This is a hypothesis, not a verdict. It is what we want to test alongside you, and to change where you show us it is wrong.',
    },
    pullQuote:
      'Don’t just tell children to put the phone down. Help build a life they want to look up for.',
  },

  // ── 3b. What's pulling at them (P4.23) ───────────────────────────────
  // Checked Sep 2026: game titles as popular with Indian children and teens;
  // BGMI's under-18 parental-consent + daily play limit (Krafton, Dec 2021).
  pulls: {
    title: 'What’s pulling at them',
    lead: 'None of this is any child’s fault, and none of it is any parent’s. A phone arrives with a lot already built into it. These six pulls are the ones parents name most often.',
    items: [
      {
        title: 'Games with no ending',
        body: 'Popular games like BGMI, Free Fire MAX, Roblox and Subway Surfers are built with streaks, daily rewards and in-game purchases, so there is always one more round. A child’s evening deserves an ending.',
        icon: 'Gamepad2',
      },
      {
        title: 'Night-time',
        body: 'Growing children need a full night’s sleep. A phone in the bedroom quietly takes it.',
        icon: 'Moon',
      },
      {
        title: 'Scams reach children too',
        body: 'Fake gaming top-ups, “free diamonds” and “free UC” links, strangers in game chats. Without a personal phone, a child is simply out of reach.',
        icon: 'ShieldAlert',
      },
      {
        title: 'Ads made for them',
        body: 'Phone makers, networks and apps spend crores on cricket and film-star campaigns. Children see them long before they can weigh them.',
        icon: 'Megaphone',
      },
      {
        title: '“Everyone in class has one”',
        body: 'The pressure is real, and no single family should have to stand against it alone. That is exactly why families decide together.',
        icon: 'Users',
        link: { label: 'How families decide together', href: '#cocreate' },
      },
      {
        title: 'The money',
        body: 'A phone, data and top-ups for a child add up every year. That is money a family could put into a cycle, a sport, lessons or books instead.',
        icon: 'PiggyBank',
      },
    ] as PullItem[],
    note: 'Even the makers of BGMI ask for a parent’s consent before anyone under 18 can play, and limit how long they can play each day.',
  },

  // ── 3c. What a phone can quietly take (P4.25) ────────────────────────
  // Seven, not the adult page's eight: children have no income to lose, and
  // "opportunities" here means learning, hobbies, sport and making things.
  takes: {
    title: '7 things a phone can quietly take, and what children get back',
    lead: 'Screen time is only the number a phone shows. These are the things it doesn’t show, and every one of them comes back when the phone steps aside.',
    takesLabel: 'Can take:',
    backLabel: 'Gives back:',
    items: [
      {
        title: 'Time',
        icon: 'Clock',
        takes: 'Evenings that vanish into “one more video”.',
        back: 'Afternoons with room for play, hobbies and doing nothing much.',
      },
      {
        title: 'Mind',
        icon: 'Lightbulb',
        takes: 'The patience to stay with one thing for long.',
        back: 'Attention that grows, the way it does with a puzzle, an instrument or a good book.',
      },
      {
        title: 'Health',
        icon: 'HeartPulse',
        takes: 'Sleep, outdoor play, a body that moves.',
        back: 'Deep sleep, strong legs, and an appetite at dinner.',
      },
      {
        title: 'Friends & family',
        icon: 'Heart',
        takes: 'Dinner-table talk, cousins, the friend next door.',
        back: 'People in the room, and the confidence to talk to them.',
      },
      {
        title: 'Money',
        icon: 'Wallet',
        takes: 'A phone, data and in-game top-ups, every single year.',
        back: 'A cycle, a sport, music lessons or books instead.',
      },
      {
        title: 'Opportunities',
        icon: 'Compass',
        takes: 'The class, team, club or competition they never tried.',
        back: 'Learning, hobbies, sport and making things, found by trying, not scrolling.',
      },
      {
        title: 'Life',
        icon: 'Sprout',
        takes: 'Nature, reading, quiet time, finding out what they love.',
        back: 'A childhood they remember, not a feed they forget.',
      },
    ] as TakeItem[],
    note: 'Two hours a day adds up to 730 hours in a year. That’s enough to learn an instrument, read a shelf of books, or get properly good at a sport.',
  },

  // ── 4. How it works ──────────────────────────────────────────────────
  levels: {
    title: 'How the programme works',
    lead: 'Remove the distraction. Replace it with possibility. Three levels, in order, each one earning the next.',
    tagline: 'Wake → Build → Serve',
    items: [
      {
        n: 'Level 1',
        name: 'Wake up',
        promise: 'Understand my attention',
        body: 'Children notice, in their own words, where their attention goes and what it costs them. Nobody is told they are doing it wrong.',
        icon: 'Sunrise',
      },
      {
        n: 'Level 2',
        name: 'Build up',
        promise: 'Discover what I can create',
        body: 'Reading, making, playing, repairing, growing, performing — children find the things they are good at and want more of.',
        icon: 'Hammer',
      },
      {
        n: 'Level 3',
        name: 'Rise up',
        promise: 'Use my abilities to improve my community',
        body: 'Children take one real problem in their own village or neighbourhood and do something about it, with adults alongside them.',
        icon: 'Sprout',
      },
    ],
    levelThreeLead: 'Level 3 does not stay on paper. It runs on what SevaPremi already has:',
    levelThreeLinks: [
      { label: 'Problems people have raised', href: '/problems' },
      { label: 'How Action Circles work', href: '/action-circles' },
    ] as NamedLink[],
    paper: {
      title: 'Paper and people, not an app',
      lead: 'There is nothing to install, and nothing you need a screen to take part in.',
      points: [
        'A facilitator-led workshop — a real person in a real room.',
        'A printed coursebook children can write in and keep.',
        'No app, no login, no account to create.',
        'Works where the electricity is uncertain and the network is worse.',
      ],
    },
    crossLinks: [
      { label: 'Watch the talk this grew from', href: '/smart-human' },
      { label: 'The 10-Person Pledge', href: '/pledge' },
    ] as NamedLink[],
  },

  // ── 5. Co-creation ───────────────────────────────────────────────────
  cocreate: {
    title: 'We don’t have the perfect answer yet.',
    trust: [
      'We are not experts handing down a finished solution. We are parents, teachers and community workers trying to get this right.',
      'Everything on this page is a draft. What the programme becomes depends on what you tell us over the next few months.',
    ],
    questionsTitle: 'What we are trying to learn',
    questions: [
      'What does your child’s day actually look like, hour by hour?',
      'What have you already tried at home, and what happened?',
      'Where does a no-phone agreement break down first?',
      'What would your child miss most, and what could take its place?',
      'What do schools need so this does not become extra work?',
      'Which activities hold children’s interest where you live?',
      'Who in your village or neighbourhood do families listen to?',
      'What makes a family say yes to something like this?',
      'What would make you drop out in week two?',
    ],
    workshop: {
      eyebrow: 'The offer',
      title: 'Smart Human Co-Creation Workshop',
      meta: [
        { label: 'Length', value: '90 to 120 minutes' },
        { label: 'Who is in the room', value: 'Parents, educators, youth and community leaders' },
        { label: 'Where', value: 'Your school, village or neighbourhood — or online' },
        { label: 'Cost', value: 'Free through the pilot' },
      ],
      outcomesTitle: 'What you walk out with',
      outcomes: [
        'A shared picture of what children’s days look like in your area.',
        'The real obstacles, named out loud by the people who face them.',
        'A first draft of home agreements a family can actually keep.',
        'A list of activities that already work where you live.',
        'The adults who will hold this up — who does what, and when.',
        'A simple way to tell whether it is working, without paperwork.',
        'A date for the next session, and who brings whom.',
      ],
    },
  },

  // ── Compose blocks (two of them, same machinery) ──────────────────────
  compose: {
    workshop: {
      id: 'join',
      title: 'Help us build the solution',
      lead: 'Fill this in and it opens WhatsApp with your message ready to send. Nothing is saved on this page.',
      submitLabel: 'Send on WhatsApp',
      messageHeading: 'Smart Human — co-creation workshop',
      noteLabel: 'Anything you want to add',
      notePlaceholder: 'One line: what you want to build, ask or offer.',
      emailSubject: 'Smart Human — co-creation workshop',
    },
    suggestion: {
      id: 'suggest',
      title: 'Send your suggestion',
      lead: 'Same thing, shorter. Tell us the one change you would make.',
      submitLabel: 'Send on WhatsApp',
      messageHeading: 'Smart Human — a suggestion',
      noteLabel: 'Your suggestion',
      notePlaceholder: 'Your suggestion in one or two lines.',
      emailSubject: 'Smart Human — a suggestion',
    },
    fields: {
      name: 'Your name',
      namePlaceholder: 'How should we address you?',
      role: 'You are a',
      place: 'Village or city',
      placePlaceholder: 'Where you are writing from',
      pilot: 'Would you be interested in piloting this where you live?',
      pilotYes: 'Yes, count me in',
      pilotNo: 'Not yet — just following',
    },
    copyLabel: 'Copy message',
    copiedLabel: 'Message copied',
    emailLabel: 'Send by email',
    consent:
      'For adults only. You will be messaging us on WhatsApp — we reply from the same number. Nothing is stored on this site.',
    whatsappNumberLine: `Our WhatsApp number: ${WHATSAPP_CONTACT_DISPLAY}`,
  },

  // ── 6. What you get + community ──────────────────────────────────────
  getInvolved: {
    title: 'What you get for taking part',
    lead: 'Nothing is being sold here. Everything below is shared with the people who help build it.',
    items: [
      'Early access to the Smart Human programme when it opens.',
      'The Phone-Free Home Blueprint — a practical guide for families.',
      'A parent conversation guide for the talk that starts it all.',
      'The 7-Day Phone-Free Home Challenge.',
      'Activity ideas sorted by age, season and what your area already has.',
      'Updates as Levels 1 to 3 take shape.',
      'Invitations to pilot in your village, school or neighbourhood.',
      'Open learning sessions with other parents and teachers.',
      'A say in the drafts before anything goes to print.',
    ],
    note: 'The final blueprint evolves through the pilot — what you tell us changes what gets printed.',
    community: {
      title: 'The parents’ group is already talking',
      body: 'Questions, activity ideas, what worked last weekend and what did not. Join, read for a while, then say what you think.',
      cta: 'Join the WhatsApp community',
      /** Campaign-specific group later? Swap this one line (see lib/constants.ts). */
      href: WHATSAPP_COMMUNITY_URL,
    },
  },

  // ── 7. Starting with our villages ────────────────────────────────────
  villages: {
    title: 'Starting with our villages',
    lead: 'The first pilots are in rural Maharashtra, because much of what this programme needs is already there: open ground, daylight, relatives close by, work that is learned by doing, and elders who hold skills worth passing on.',
    items: [
      'Marathi-first resources, written for the families who will use them.',
      'Low cost by design — paper, people, and the village’s own spaces.',
      'No equipment to buy, install or maintain.',
      'Projects that improve the village the children live in.',
      'Learning that happens outdoors as a matter of course.',
      'Traditional games that already hold a group of children for hours.',
      'Local skills — farming, craft, repair, cooking, music — taught by the people who have them.',
      'Grandparents and elders as teachers, not spectators.',
      'Whole-village participation: the school, the gram panchayat, the ground, the field.',
    ],
    close: 'It takes a village to raise a child. Not a phone pretending to be one.',
    ambition: 'Rural Maharashtra first. Then every village and household in India that wants it.',
  },

  // ── 8. Parent promise + final call ───────────────────────────────────
  promise: {
    title: 'What we want for our children',
    lead: 'Ask any parent what they actually want, and the answers sound like this.',
    prefix: 'I want my child to know how to…',
    lines: [
      '…hold a conversation with a friend and with an adult.',
      '…sit with a problem long enough to solve it.',
      '…make something with their hands.',
      '…be outside until the light goes.',
      '…be bored without being rescued from it.',
      '…ask for help, and give it.',
    ],
    close: 'That’s the childhood we want to help build.',
  },

  finalCall: {
    line1: 'Don’t just take the phone away.',
    line2: 'Help build something better to put in its place.',
  },

  // ── Share ────────────────────────────────────────────────────────────
  share: {
    title: 'Share with a parent',
    lead: 'This grows the way anything does in a neighbourhood — one conversation at a time.',
    whatsappLabel: 'Share on WhatsApp',
    nativeLabel: 'Share',
    copyLabel: 'Copy link',
    copiedLabel: 'Link copied',
    qrTitle: 'Scan to open on another phone',
    qrLead: 'Useful in a meeting, on a noticeboard, or at the back of a classroom.',
    qrAlt: 'QR code that opens sevapremi.com/kids-zero-mobile-phone',
    /** Written to a parent, not about a campaign. */
    message:
      'Something I thought you would want to see: a phone-free childhood programme being built with parents, teachers and villages. No app, nothing being sold — they are asking parents what should be in it.',
  },

  // ── 9. Suggestions + FAQ + footer strip ──────────────────────────────
  suggest: {
    title: 'What should we add?',
    lead: 'Anything on this list is worth a message. So is anything that is not on it.',
    prompts: [
      'An activity that works with children in your area.',
      'A question we should be asking and are not.',
      'Something that did not work when you tried it at home.',
      'A person or organisation we should be talking to.',
      'A part of this page you would write differently.',
    ],
  },

  faq: {
    title: 'Straight answers',
    items: [
      {
        q: 'Is television allowed?',
        a: 'Yes. Shared screens stay — television, a shared tablet where it makes sense, a computer for school work. What we are testing is the personal entertainment screen that travels in a pocket everywhere the child goes.',
      },
      {
        q: 'What about a teenager who needs a phone for school?',
        a: 'School work is a real need. A shared computer, a school device, or a parent’s phone for a set task covers most of it. Where it does not, that is exactly the kind of case we want to work through with you in the pilot rather than settle in advance.',
      },
      {
        q: 'What about emergencies?',
        a: 'Parents raise this first, and it deserves a real answer rather than a slogan. Families in the pilot will try what fits them — a call through a neighbour, the school office, a basic phone for travel — and we will write up what actually works.',
      },
      {
        q: 'Is this anti-technology?',
        a: 'No. Technology remains a tool, and children will grow up using plenty of it. The question is whether it sits at the centre of childhood or alongside everything else.',
      },
      {
        q: 'What does the workshop cost?',
        a: 'Nothing on this page is for sale, and pilot workshops are free. Printing coursebooks does cost something, and how that is covered — a school, a donor, a village fund, a small contribution — is one of the things we will decide together in the pilot.',
      },
    ] as FaqItem[],
    adultGuide: ADULT_GUIDE,
  },

  footer: {
    line: 'Smart Human is an initiative being developed with the SevaPremi community. People. Possibilities. Participation.',
    adultGuide: ADULT_GUIDE,
    links: [
      { label: 'Smart Human', href: '/smart-human' },
      { label: 'About SevaPremi', href: '/about' },
      { label: 'Suggest an idea', href: '#suggest' },
      { label: 'Join WhatsApp', href: WHATSAPP_COMMUNITY_URL },
      { label: 'Contact', href: `mailto:${CONTACT_EMAIL}` },
    ] as NamedLink[],
  },

  printLabel: 'Print as a handout',
};

export type KidsZeroMobilePhoneContent = typeof kidsZeroMobilePhone;
