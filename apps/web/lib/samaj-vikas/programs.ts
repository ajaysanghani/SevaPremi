// Samaj Vikas — coming-soon catalog of life-skills learning programs.
//
// 7 editorial categories × 3–4 sample programs each ≈ ~25 programs that
// SevaPremi will host or co-host with learning partners. Source of truth
// for the /samaj-vikas surface until the real CMS/DB ships.
// English only at this stage — translations land when the programs do.
//
// Pattern mirrors apps/web/lib/sahayog-bazaar/sample-catalog.ts and
// apps/web/lib/seva-yatra/taxonomy.ts: editorial copy in a typed TS
// module rather than the i18n catalog so the catalog stays small and
// translatable while editorial keeps wording control.

export type SamajVikasProgram = {
  /** kebab-case stable id; URL fragment when we deep-link in P3. */
  slug: string;
  /** Program title. */
  label_en: string;
  /** Optional learning partner. SevaPremi is not the author — it's the
   *  hosting platform. Partners are illustrative until real partners
   *  onboard. */
  partner_en: string;
  /** ~5 bullet points showing what the program covers. Rendered as
   *  chips/list items under the program card. */
  modules: ReadonlyArray<string>;
};

export type SamajVikasCategory = {
  /** kebab-case stable id; URL fragment when we deep-link in P3. */
  slug: string;
  /** Headline shown above the program grid. */
  label_en: string;
  /** 1-sentence framing under the headline. */
  blurb_en: string;
  /** Tailwind tint pair — same colour vocabulary as the Sahayog Bazaar
   *  catalog so the two coming-soon pages feel like siblings. */
  tint: string;
  /** 3–4 sample programs. */
  programs: ReadonlyArray<SamajVikasProgram>;
};

export const SWAVIKAS_CATEGORIES: ReadonlyArray<SamajVikasCategory> = [
  // ── 1. Civic Leadership & Volunteering (lead category) ──────────────
  // Pole-position by editorial intent: Samaj Vikas is SevaPremi's learning
  // shelf, and the platform's first ask of every learner is "show up for
  // your neighbourhood." Volunteering is the on-ramp to every other
  // category — so it leads.
  {
    slug: 'civic-leadership-and-volunteering',
    label_en: 'Volunteering & Civic Leadership',
    blurb_en:
      'From your first volunteer hour to leading a neighbourhood mission — the full ladder.',
    tint: 'bg-indigo-50 text-indigo-800',
    programs: [
      {
        slug: 'introduction-to-volunteering',
        label_en: 'Introduction to Volunteering',
        partner_en: 'iVolunteer',
        modules: [
          'Why volunteering matters',
          'Types of volunteering',
          'Finding local opportunities',
          'Responsible volunteering',
        ],
      },
      {
        slug: 'neighborhood-change-leadership',
        label_en: 'Neighbourhood Change Leadership',
        partner_en: 'Janaagraha Centre for Citizenship',
        modules: [
          'Mapping local issues',
          'Community engagement',
          'Citizen participation',
          'Problem-solving frameworks',
        ],
      },
      {
        slug: 'community-builder-fellowship',
        label_en: 'SevaPremi Community Builder Fellowship',
        partner_en: 'SevaPremi',
        modules: [
          'Local leadership',
          'Volunteer coordination',
          'Event organisation',
          'Communication skills',
          'Social impact measurement',
        ],
      },
      {
        slug: 'youth-leadership-for-social-change',
        label_en: 'Youth Leadership for Social Change',
        partner_en: 'Pravah · ComMutiny Youth Collective',
        modules: [
          'Public speaking',
          'Campaign building',
          'Team collaboration',
          'Civic participation',
        ],
      },
    ],
  },

  // ── 2. Healthy Food & Nutrition ─────────────────────────────────────
  {
    slug: 'healthy-food-and-nutrition',
    label_en: 'Healthy Food & Nutrition',
    blurb_en:
      'Eat better, cook locally, feed your family well — without breaking the bank or the planet.',
    tint: 'bg-amber-50 text-amber-800',
    programs: [
      {
        slug: 'everyday-healthy-indian-cooking',
        label_en: 'Everyday Healthy Indian Cooking',
        partner_en: 'Bharatiya Poshan Sangam',
        modules: [
          'Traditional Indian nutrition',
          'Millet-based recipes',
          'Seasonal eating',
          'Low-cost healthy cooking',
          'Cooking without excessive processed ingredients',
          'Lunchbox planning',
          'Community kitchen volunteering',
        ],
      },
      {
        slug: 'vegan-and-plant-based-lifestyle',
        label_en: 'Vegan & Plant-Based Lifestyle',
        partner_en: 'Sharan India',
        modules: [
          'Introduction to plant-based diets',
          'Protein myths and facts',
          'Local vegan recipes',
          'Sustainable food systems',
          'Vegan entrepreneurship',
        ],
      },
      {
        slug: 'community-nutrition-ambassador',
        label_en: 'Community Nutrition Ambassador Program',
        partner_en: 'Akshaya Patra Foundation',
        modules: [
          'Nutrition basics',
          'Malnutrition awareness',
          'School nutrition initiatives',
          'Nutrition for senior citizens',
          'Community awareness campaigns',
        ],
      },
      {
        slug: 'urban-farming-and-kitchen-gardens',
        label_en: 'Urban Farming & Kitchen Gardens',
        partner_en: 'Garden City Farmers',
        modules: [
          'Terrace gardening',
          'Composting',
          'Growing herbs and vegetables',
          'Seed saving',
          'Community farming projects',
        ],
      },
    ],
  },

  // ── 3. Kid's Education ──────────────────────────────────────────────
  {
    slug: 'kids-education',
    label_en: "Kid's Education",
    blurb_en:
      'Beyond textbooks — curiosity, critical thinking, character, and a love of learning that lasts.',
    tint: 'bg-purple-50 text-purple-800',
    programs: [
      {
        slug: 'learning-beyond-the-classroom',
        label_en: 'Learning Beyond the Classroom',
        partner_en: 'Pratham Education Foundation',
        modules: [
          'Project-based learning at home',
          'Reading with your child',
          'Maths through play',
          'Local-history field trips',
          'Curiosity journals',
        ],
      },
      {
        slug: 'value-education-for-children',
        label_en: 'Value Education for Children',
        partner_en: 'Heartfulness Education Trust',
        modules: [
          'Honesty and integrity',
          'Empathy and kindness',
          'Conflict resolution',
          'Storytelling for values',
          'Family-circle discussions',
        ],
      },
      {
        slug: 'screen-time-and-digital-citizenship',
        label_en: 'Screen Time & Digital Citizenship',
        partner_en: 'CyberPeace Foundation',
        modules: [
          'Age-appropriate screen rules',
          'Online safety basics',
          'Spotting misinformation',
          'Healthy digital habits',
          'Family media plans',
        ],
      },
    ],
  },

  // ── 4. Parenting Education ──────────────────────────────────────────
  {
    slug: 'parenting-education',
    label_en: 'Parenting Education',
    blurb_en:
      'Practical tools for raising children across the toddler, school and teenage years — without the noise.',
    tint: 'bg-rose-50 text-rose-800',
    programs: [
      {
        slug: 'conscious-parenting-fundamentals',
        label_en: 'Conscious Parenting Fundamentals',
        partner_en: 'Parenting Matters',
        modules: [
          'Understanding child development',
          'Connection over correction',
          'Setting healthy boundaries',
          'Co-regulating big emotions',
          'Sibling dynamics',
        ],
      },
      {
        slug: 'parenting-teenagers',
        label_en: 'Parenting Teenagers',
        partner_en: 'iCall (TISS)',
        modules: [
          'The teenage brain',
          'Communication that lands',
          'Academic pressure and mental health',
          'Talking about relationships and consent',
          'Helping teens find purpose',
        ],
      },
      {
        slug: 'fathers-engaged-parenting',
        label_en: "Father's Engaged Parenting Circle",
        partner_en: 'Equal Community Foundation',
        modules: [
          'The father role in early years',
          'Sharing the mental load at home',
          'Modelling respect',
          'Father-child rituals',
          'Peer-support circles',
        ],
      },
    ],
  },

  // ── 5. Mental Well-being ────────────────────────────────────────────
  {
    slug: 'mental-wellbeing',
    label_en: 'Mental Well-being',
    blurb_en:
      'Tools and language for everyday mental health — for yourself, your family, and your community.',
    tint: 'bg-teal-50 text-teal-800',
    programs: [
      {
        slug: 'mental-health-first-aid',
        label_en: 'Mental Health First Aid',
        partner_en: 'The Live Love Laugh Foundation',
        modules: [
          'Recognising distress in friends and family',
          'Listening without fixing',
          'When to refer to a professional',
          'Crisis-line literacy',
          'Stigma-busting in your circle',
        ],
      },
      {
        slug: 'stress-burnout-and-recovery',
        label_en: 'Stress, Burnout & Recovery',
        partner_en: 'Manas Foundation',
        modules: [
          'Body-budget basics',
          'Daily decompression rituals',
          'Workplace boundaries',
          'Sleep hygiene',
          'Returning from burnout',
        ],
      },
      {
        slug: 'mindfulness-for-daily-life',
        label_en: 'Mindfulness for Daily Life',
        partner_en: 'Vipassana Research Institute',
        modules: [
          'Breath as anchor',
          'Mindful walking and eating',
          'Working with difficult emotions',
          'Compassion practices',
          'Building a 10-minute daily habit',
        ],
      },
      {
        slug: 'community-grief-circles',
        label_en: 'Community Grief Circles',
        partner_en: 'Project Mumbai · Saath',
        modules: [
          'Holding space for loss',
          'Grief across cultures',
          'Rituals that help',
          'Supporting children through grief',
          'Facilitating a local circle',
        ],
      },
    ],
  },

  // ── 6. Sustainable Living & Environment ─────────────────────────────
  {
    slug: 'sustainable-living-and-environment',
    label_en: 'Sustainable Living & Environment',
    blurb_en: 'Lower-impact homes, lower-waste lives, and the climate literacy to make it stick.',
    tint: 'bg-emerald-50 text-emerald-800',
    programs: [
      {
        slug: 'zero-waste-lifestyle',
        label_en: 'Zero Waste Lifestyle',
        partner_en: 'SWaCH Cooperative',
        modules: [
          'Waste segregation',
          'Composting',
          'Circular economy practices',
          'Plastic reduction',
          'Community recycling drives',
        ],
      },
      {
        slug: 'eco-friendly-homes',
        label_en: 'Eco-Friendly Homes',
        partner_en: 'Hasiru Dala',
        modules: [
          'Natural cleaning products',
          'Energy saving',
          'Water conservation',
          'Sustainable interiors',
        ],
      },
      {
        slug: 'climate-action-for-citizens',
        label_en: 'Climate Action for Citizens',
        partner_en: 'Climate Reality India',
        modules: [
          'Climate literacy',
          'Community action projects',
          'Local environmental leadership',
          'Engaging with municipal climate plans',
        ],
      },
      {
        slug: 'sustainable-fashion',
        label_en: 'Sustainable Fashion',
        partner_en: 'Doodlage · The Anti-Fashion Movement',
        modules: ['Ethical clothing', 'Upcycling', 'Repair culture', 'Circular textile systems'],
      },
    ],
  },

  // ── 7. Money & Livelihoods ──────────────────────────────────────────
  {
    slug: 'money-and-livelihoods',
    label_en: 'Money & Livelihoods',
    blurb_en:
      'Financial confidence, fair work, and the entrepreneurial basics every household deserves.',
    tint: 'bg-lime-50 text-lime-800',
    programs: [
      {
        slug: 'household-financial-literacy',
        label_en: 'Household Financial Literacy',
        partner_en: 'Dvara Research',
        modules: [
          'Budgeting that survives the month',
          'Savings, EMIs and credit basics',
          'Banking and UPI safely',
          'Insurance fundamentals',
          'Avoiding common scams',
        ],
      },
      {
        slug: 'women-and-money',
        label_en: 'Women & Money',
        partner_en: 'SEWA Bharat',
        modules: [
          'Financial independence basics',
          'Self-help group leadership',
          'Micro-investing and saving',
          'Negotiating fair wages',
          'Family financial conversations',
        ],
      },
      {
        slug: 'side-hustle-and-microenterprise',
        label_en: 'Side Hustle & Micro-enterprise',
        partner_en: 'Udhyam Learning Foundation',
        modules: [
          'Spotting a small business opportunity',
          'Pricing your first product',
          'Selling on WhatsApp and ONDC',
          'Bookkeeping for the self-employed',
          'Growing without burning out',
        ],
      },
    ],
  },
];

export function programCount(): number {
  return SWAVIKAS_CATEGORIES.reduce((sum, c) => sum + c.programs.length, 0);
}
