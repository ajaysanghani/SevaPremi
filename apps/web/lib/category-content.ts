// Editorial source for category hub pages at /[locale]/categories/<slug>.
// Matches the 14 top-level category slugs seeded in packages/db/src/seed/problem-categories.ts.
// Long-tail or sub-category slugs return null — the hub shell omits the editorial section.
//
// Copy voice: grounded, civic, India-specific. No marketing language.
// Flagged "editorial copy — founder review" in the PR body.

export type CategoryContent = {
  slug: string;
  label_en: string;
  one_liner_en: string;
  description_en: string;
  challenges_en: readonly [string, string, string];
  icon: string;
};

export const CATEGORY_CONTENT: Readonly<Record<string, CategoryContent>> = {
  infrastructure: {
    slug: 'infrastructure',
    label_en: 'Infrastructure & Transport',
    one_liner_en: 'Roads, footpaths, public transit, and the built fabric that carries daily life.',
    description_en:
      "India's civic infrastructure carries 1.4 billion people, yet the last mile — the pothole-strewn road to the clinic, the footpath that vanishes at a busy junction, the bus that doesn't come — remains unresolved for most. Urban growth and rural demand are both outpacing maintenance budgets, leaving citizens to document what falls through the cracks.",
    challenges_en: [
      'Pothole-ridden roads and absent footpaths in rapidly growing tier-2 and tier-3 cities',
      'Overcrowded and unreliable public transport, especially in semi-urban corridors',
      'Bridges, flyovers, and public structures with deferred maintenance posing structural risk',
    ],
    icon: 'construction',
  },

  'water-sanitation': {
    slug: 'water-sanitation',
    label_en: 'Water & Sanitation',
    one_liner_en: 'Drinking water supply, drainage, sewage, and water-body health.',
    description_en:
      'NITI Aayog flagged 21 Indian cities approaching Day Zero. Jal Jeevan Mission has extended piped water to millions of villages — yet contamination, tanker dependence, and choked drains persist across urban wards and rural blocks. Waterlogging during monsoon and dry taps in summer are two faces of the same infrastructure gap.',
    challenges_en: [
      'Contaminated or intermittent piped supply pushing households to private tankers and borewells',
      'Drainage failure during monsoon — choked nallahs causing seasonal flooding in urban wards',
      'Absence of functioning public toilets and open-defecation-free maintenance in dense localities',
    ],
    icon: 'droplets',
  },

  'electricity-power': {
    slug: 'electricity-power',
    label_en: 'Electricity & Power',
    one_liner_en:
      'Power outages, streetlights, and electrical infrastructure in homes and public spaces.',
    description_en:
      'India achieved near-universal electrification on paper, but quality of supply — stable voltage, reliable hours, safe wiring — remains uneven. Rural feeder lines overload at peak agricultural season. Urban streetlights lie dark for months after maintenance requests. Transformer failures shut down entire streets or villages for days at a time.',
    challenges_en: [
      'Prolonged and unscheduled power cuts in rural blocks, especially during crop seasons',
      'Non-functional streetlights creating unsafe public spaces after dark',
      'Overloaded or unsafe transformers and aerial bunched cables in dense urban colonies',
    ],
    icon: 'zap',
  },

  'waste-environment': {
    slug: 'waste-environment',
    label_en: 'Waste & Environment',
    one_liner_en: 'Garbage collection, air quality, water-body health, parks, and stray animals.',
    description_en:
      'India generates around 62 million tonnes of municipal solid waste per year; less than 25% is scientifically processed. Plastic and e-waste clog urban drains. Air quality exceeds WHO limits across nearly every major city. Citizen documentation — photos, GPS coordinates, timestamped reports — remains the fastest way to trigger local government action.',
    challenges_en: [
      'Irregular garbage collection and open dumping in lower-income wards and peri-urban fringes',
      'Plastic and construction debris blocking storm drains and water bodies',
      'Air pollution from biomass burning, vehicular exhaust, and dust exceeding safe limits year-round',
    ],
    icon: 'leaf',
  },

  'health-safety': {
    slug: 'health-safety',
    label_en: 'Health & Safety',
    one_liner_en:
      'Public health facilities, road safety, epidemic response, and mental health access.',
    description_en:
      "India's public health spend is around 1.3% of GDP — among the world's lowest. Primary Care Health Centres (PHCs), ANMs, and ASHA workers carry enormous load with thin resources. Road crashes kill over 1.5 lakh people annually. Mental health support is effectively absent below the district hospital. Problems in this category surface gaps between government schemes and what citizens actually receive.",
    challenges_en: [
      'Doctor and medicine shortage at rural PHCs and CHCs, with patients travelling 20+ km for basic care',
      'Road crash blackspots without safety infrastructure — no signage, poor road marking, absent medians',
      'Mental health referral pathways absent at the primary-care level; no counselling at Anganwadis or schools',
    ],
    icon: 'heart-pulse',
  },

  'women-safety': {
    slug: 'women-safety',
    label_en: "Women's Safety",
    one_liner_en: 'Street harassment, unsafe public spaces, helpline access, and domestic safety.',
    description_en:
      "India's female labour-force participation is around 25% — one of the world's lowest, often constrained by unsafe commutes and public spaces. Street lighting, non-functional helplines, and the absence of women's restrooms are measurable civic failures. SevaPremi treats safety infrastructure as a civic right, not a social welfare programme.",
    challenges_en: [
      'Poorly lit streets and bus stops making night travel unsafe for women in most towns',
      'Non-functional or unanswered women helplines (181, 1091) at district and block levels',
      "Absence of functioning women's restrooms and safe spaces in markets, transit hubs, and public parks",
    ],
    icon: 'shield',
  },

  'child-welfare': {
    slug: 'child-welfare',
    label_en: 'Child Welfare',
    one_liner_en:
      'Child nutrition, safety, education access, and protection from labour and abuse.',
    description_en:
      'Around 440 million Indians are under 18. NFHS data shows roughly 35% stunting. Mid-day meal quality, Anganwadi nutrition, POCSO enforcement, and child-protection helpline reach are the pressure points SevaPremi surfaces most often. Problems in this category often intersect with governance and health gaps.',
    challenges_en: [
      'Anganwadi centres with inadequate nutrition supplies, absent AWWs, or dysfunctional facilities',
      'Child labour persisting in brick kilns, domestic work, and informal markets despite legal prohibition',
      'POCSO and child-protection helplines (1098) underreported and slow to respond in rural blocks',
    ],
    icon: 'baby',
  },

  education: {
    slug: 'education',
    label_en: 'Education',
    one_liner_en:
      'Government schools, teacher attendance, digital access, and scholarship delivery.',
    description_en:
      'India has 1.5 million schools and 250 million enrolled students. ASER consistently finds that half of Class 5 children cannot read a Class 2 text. NEP 2020 promises foundational reform; ground execution depends on teacher presence, functional classrooms, and administrative accountability — exactly what citizen reports can accelerate.',
    challenges_en: [
      'Persistent foundational literacy and numeracy gaps in government primary schools, worsened by teacher vacancies',
      'School buildings lacking toilets, boundary walls, electricity, or drinking water — barriers to girl retention',
      'Scholarship and post-matric scheme amounts delayed or diverted, leaving SC/ST students without promised support',
    ],
    icon: 'graduation-cap',
  },

  livelihood: {
    slug: 'livelihood',
    label_en: 'Livelihood & Economy',
    one_liner_en: 'Farmer distress, unemployment, MSME support, and labour rights gaps.',
    description_en:
      "Half of India's workforce is still in agriculture, where input costs, MSP access, irrigation, and credit are chronic pressure points. Urban informal workers and MSME owners face licence delays, insurance exclusion, and absent skilling pipelines. Labour rights — minimum wage enforcement, Employees' State Insurance reach — are poorly implemented in the unorganised sector.",
    challenges_en: [
      'Farmer distress from crop failure, debt, and MSP procurement delays — concentrated in rain-fed districts',
      'Unemployed youth lacking access to formal skilling, apprenticeship, or government employment scheme enrolment',
      'MSME owners blocked by licence delays, GST complexity, and absent access to credit guarantee schemes',
    ],
    icon: 'sprout',
  },

  governance: {
    slug: 'governance',
    label_en: 'Governance & Public Services',
    one_liner_en: 'Corruption, scheme access, documentation, and grievance redress gaps.',
    description_en:
      "India has an impressive architecture of welfare schemes — PM-KISAN, Ayushman Bharat, PMAY, PDS — but last-mile delivery breaks down at documentation hurdles, awareness gaps, and slow grievance redress. SevaPremi's governance category tracks the distance between what a scheme promises and what a citizen receives.",
    challenges_en: [
      'Eligible beneficiaries excluded from schemes due to Aadhaar mismatch, ration-card linkage failures, or unawareness',
      'RTI requests delayed beyond the mandated 30 days; PG-portal complaints unanswered for months',
      'Bribe demands at registration offices, land revenue counters, and development scheme disbursement points',
    ],
    icon: 'landmark',
  },

  'social-justice': {
    slug: 'social-justice',
    label_en: 'Social Justice',
    one_liner_en: 'Caste, gender, disability, minority, and tribal rights in civic life.',
    description_en:
      'Constitutional guarantees of equality reach unevenly into daily civic experience. Dalits are denied access to public water sources in some villages. Disability-accessible infrastructure is the exception, not the rule. Tribal communities fight displacement without legal aid. SevaPremi surfaces these civic-justice gaps alongside infrastructure failures — because exclusion is a problem that can be documented and escalated.',
    challenges_en: [
      'Caste-based exclusion from public water, common land, and gram sabha voice in certain blocks',
      'Disability-inaccessible public buildings, buses, and government offices across every tier of city',
      'Tribal forest-rights claimants without legal aid, facing eviction while cases remain pending for years',
    ],
    icon: 'scale',
  },

  'housing-land': {
    slug: 'housing-land',
    label_en: 'Housing & Land',
    one_liner_en: 'Land rights, slum conditions, encroachment, and forced eviction.',
    description_en:
      "India's urban housing shortage is estimated at 10 million units, concentrated among low-income households. Rural land records are digitising under DILRMP but remain disputed. Slum demolitions without rehabilitation and encroachment on common land are recurring civic conflicts. PMAY and urban housing schemes reach far fewer households than needed.",
    challenges_en: [
      'Informal settlements demolished without alternative housing or due process — families losing homes overnight',
      'Rural land-record disputes unresolved for years due to patwari delays and digitisation gaps',
      'Encroachment on public land, parks, and drains going unchecked while individual construction is penalised',
    ],
    icon: 'home',
  },

  'disaster-emergency': {
    slug: 'disaster-emergency',
    label_en: 'Disaster & Emergency',
    one_liner_en: 'Flood damage, drought, structural collapse risk, and relief access.',
    description_en:
      'India loses more lives to disasters than almost any country — over 1,500 in floods in a typical year. The National Disaster Management Authority has a strong framework, but relief reaches slowly and unevenly to remote and low-income communities. Drought and crop-loss compensation under PMFBY takes 12–24 months.',
    challenges_en: [
      'Flood-affected households receiving delayed or partial relief — compensation months after the damage event',
      'Structurally unsafe buildings in dense urban areas and coastal zones with no inspection or enforcement regime',
      'Drought-affected farmers unable to claim PMFBY insurance due to paperwork, bank linkage, or enrolment failures',
    ],
    icon: 'siren',
  },

  community: {
    slug: 'community',
    label_en: 'Community & Civic Life',
    one_liner_en:
      'Heritage conservation, communal harmony, migration pressures, and neighbourhood commons.',
    description_en:
      'Public parks, heritage structures, libraries, and civic commons are the invisible infrastructure of community life. Migration — rural-to-urban and seasonal — strains both sending and receiving localities. Communal tensions around public space and resources surface as civic problems with civic solutions: dialogue, shared planning, accountable local government.',
    challenges_en: [
      'Heritage structures and public commons encroached or left unmaintained by municipal bodies',
      'Migrant workers and seasonal labourers without access to government services in destination cities',
      'Neighbourhood parks, playgrounds, and community halls taken over by parking or private encroachment',
    ],
    icon: 'users',
  },
};

export const CURATED_CATEGORY_SLUGS: readonly string[] = Object.keys(CATEGORY_CONTENT);

export function getCategoryContent(slug: string): CategoryContent | null {
  return (CATEGORY_CONTENT as Record<string, CategoryContent | undefined>)[slug] ?? null;
}
