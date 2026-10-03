// Learn and Grow — coming-soon taxonomy.
//
// 10 editorial categories × ~20 topics each ≈ 200 lifelong-learning tracks
// that the platform will host as tutorials, skill-shares, and mentor-led
// modules. Source of truth for the /coming-soon/learn-and-grow surface
// until the real CMS/DB ships. English only at this stage — translations
// land when the tracks themselves do.
//
// Pattern mirrors `apps/web/lib/tag-content.ts`: editorial copy lives in a
// typed TS module rather than the i18n catalog so the catalog stays small
// and translatable while editorial keeps full control of the wording.

export type LearnTopic = {
  /** kebab-case stable id; never displayed. */
  slug: string;
  /** Short label shown as a chip. */
  label_en: string;
};

export type LearnCategory = {
  /** kebab-case stable id; URL fragment when we deep-link in P3. */
  slug: string;
  /** Headline shown above the topic grid. */
  label_en: string;
  /** 1-sentence framing under the headline. */
  blurb_en: string;
  /** ~20 topic chips. */
  topics: readonly LearnTopic[];
};

export const LEARN_AND_GROW_CATEGORIES: readonly LearnCategory[] = [
  {
    slug: 'health-and-wellbeing',
    label_en: 'Health & Wellbeing',
    blurb_en:
      'Whole-person health — body, mind, relationships, community — across every life stage.',
    topics: [
      {
        slug: 'mental-health-emotional-wellbeing',
        label_en: 'Mental health & emotional wellbeing',
      },
      { slug: 'stress-and-burnout-recovery', label_en: 'Stress & burnout recovery' },
      { slug: 'nutrition-and-balanced-eating', label_en: 'Nutrition & balanced eating' },
      { slug: 'ayurveda-and-traditional-wellness', label_en: 'Ayurveda & traditional wellness' },
      { slug: 'yoga-and-breathwork', label_en: 'Yoga & breathwork practices' },
      { slug: 'mindfulness-and-meditation', label_en: 'Mindfulness & meditation' },
      { slug: 'sleep-hygiene-and-restoration', label_en: 'Sleep hygiene & restoration' },
      { slug: 'movement-and-functional-fitness', label_en: 'Movement & functional fitness' },
      { slug: 'maternal-and-infant-care', label_en: 'Maternal & infant care' },
      { slug: 'adolescent-health', label_en: 'Adolescent health' },
      { slug: 'elder-care-and-dignified-ageing', label_en: 'Elder care & dignified ageing' },
      { slug: 'reproductive-health', label_en: 'Reproductive health' },
      { slug: 'sexual-and-gender-health', label_en: 'Sexual & gender health' },
      { slug: 'preventive-screening', label_en: 'Preventive screening' },
      { slug: 'chronic-disease-management', label_en: 'Chronic disease management' },
      { slug: 'public-health-basics', label_en: 'Public health basics' },
      { slug: 'first-aid-and-cpr', label_en: 'Community first-aid & CPR' },
      { slug: 'disability-and-accessibility', label_en: 'Disability & accessibility' },
      { slug: 'addiction-and-harm-reduction', label_en: 'Addiction & harm reduction' },
      { slug: 'integrative-medicine', label_en: 'Holistic & integrative medicine' },
    ],
  },
  {
    slug: 'sustainability-and-circular-economy',
    label_en: 'Sustainability & Circular Economy',
    blurb_en:
      'Households and businesses that produce less waste, reuse more, and circulate materials longer.',
    topics: [
      { slug: 'zero-waste-household-basics', label_en: 'Zero-waste household basics' },
      { slug: 'composting-at-home', label_en: 'Composting at home' },
      { slug: 'repair-cafe-skills', label_en: 'Repair café skills' },
      { slug: 'upcycling-and-creative-reuse', label_en: 'Upcycling & creative reuse' },
      { slug: 'sustainable-fashion-and-textiles', label_en: 'Sustainable fashion & textiles' },
      { slug: 'plastic-free-swaps', label_en: 'Plastic-free swaps' },
      { slug: 'sustainable-packaging', label_en: 'Sustainable packaging' },
      { slug: 'refill-and-bulk-shopping', label_en: 'Refill & bulk shopping' },
      { slug: 'sharing-economy', label_en: 'Sharing economy & libraries of things' },
      { slug: 'product-life-extension', label_en: 'Product-life extension' },
      { slug: 'material-flows', label_en: 'Material flows & supply chains' },
      { slug: 'carbon-footprint-basics', label_en: 'Carbon footprint basics' },
      { slug: 'personal-climate-budget', label_en: 'Personal climate budget' },
      { slug: 'ethical-purchasing', label_en: 'Ethical purchasing' },
      { slug: 'slow-consumption-habits', label_en: 'Slow consumption habits' },
      { slug: 'waste-segregation-at-source', label_en: 'Waste segregation at source' },
      { slug: 'community-recycling-systems', label_en: 'Community recycling systems' },
      { slug: 'reverse-logistics-and-take-back', label_en: 'Reverse-logistics & take-back' },
      { slug: 'industrial-symbiosis', label_en: 'Industrial symbiosis primers' },
      { slug: 'circular-business-models', label_en: 'Circular business models' },
    ],
  },
  {
    slug: 'nature-and-environment',
    label_en: 'Nature & Environment',
    blurb_en: 'Knowing the living world you live in — birds, trees, water, air, climate.',
    topics: [
      { slug: 'biodiversity-basics', label_en: 'Biodiversity basics' },
      { slug: 'urban-birding', label_en: 'Urban birding' },
      { slug: 'tree-identification-and-care', label_en: 'Tree identification & care' },
      { slug: 'native-plant-gardening', label_en: 'Native plant gardening' },
      { slug: 'bee-friendly-habitats', label_en: 'Bee-friendly habitats' },
      { slug: 'pollinator-pathways', label_en: 'Pollinator pathways' },
      { slug: 'soil-ecology', label_en: 'Soil ecology' },
      { slug: 'watershed-literacy', label_en: 'Watershed literacy' },
      { slug: 'river-and-lake-stewardship', label_en: 'River & lake stewardship' },
      { slug: 'mangrove-and-wetland-care', label_en: 'Mangrove & wetland care' },
      { slug: 'forest-restoration', label_en: 'Forest restoration' },
      { slug: 'wildlife-corridors', label_en: 'Wildlife corridors' },
      { slug: 'citizen-science-monitoring', label_en: 'Citizen-science monitoring' },
      { slug: 'air-quality-literacy', label_en: 'Air-quality literacy' },
      { slug: 'light-and-noise-pollution', label_en: 'Light & noise pollution' },
      { slug: 'climate-adaptation-at-home', label_en: 'Climate adaptation at home' },
      { slug: 'heat-resilience', label_en: 'Heat resilience' },
      { slug: 'rainwater-harvesting', label_en: 'Rainwater harvesting' },
      { slug: 'coastline-and-ocean-awareness', label_en: 'Coastline & ocean awareness' },
      { slug: 'low-impact-travel', label_en: 'Eco-tourism & low-impact travel' },
    ],
  },
  {
    slug: 'sustainable-living-and-infrastructure',
    label_en: 'Sustainable Living & Infrastructure',
    blurb_en:
      'Homes, neighbourhoods and mobility systems designed for the climate you actually live in.',
    topics: [
      { slug: 'passive-cooling-and-ventilation', label_en: 'Passive cooling & ventilation' },
      { slug: 'solar-at-home', label_en: 'Solar at home' },
      { slug: 'energy-audits', label_en: 'Energy audits' },
      { slug: 'efficient-appliances', label_en: 'Efficient appliances' },
      { slug: 'led-and-lighting-design', label_en: 'LED & lighting design' },
      { slug: 'greywater-systems', label_en: 'Greywater systems' },
      { slug: 'rainwater-storage', label_en: 'Rainwater storage' },
      { slug: 'eco-sanitation', label_en: 'Eco-sanitation' },
      { slug: 'natural-building', label_en: 'Natural building (cob, bamboo, mud)' },
      { slug: 'lime-plasters', label_en: 'Lime & lime plasters' },
      { slug: 'retrofitting-old-homes', label_en: 'Retrofitting old homes' },
      { slug: 'urban-balcony-farms', label_en: 'Urban gardens & balcony farms' },
      { slug: 'community-gardens', label_en: 'Community gardens' },
      { slug: 'bicycle-first-neighbourhoods', label_en: 'Bicycle-first neighbourhoods' },
      { slug: 'walkability-and-15-minute-cities', label_en: 'Walkability & 15-minute cities' },
      { slug: 'public-transit-literacy', label_en: 'Public transit literacy' },
      { slug: 'ev-adoption-basics', label_en: 'EV adoption basics' },
      { slug: 'off-grid-essentials', label_en: 'Off-grid living essentials' },
      { slug: 'permaculture-homestead', label_en: 'Permaculture homestead design' },
      { slug: 'sustainable-interiors', label_en: 'Sustainable interiors' },
    ],
  },
  {
    slug: 'farming-and-rural-development',
    label_en: 'Farming & Rural Development',
    blurb_en: 'Soil-first agriculture, farmer livelihoods, and the village economy.',
    topics: [
      { slug: 'natural-farming-primer', label_en: 'Natural farming primer' },
      { slug: 'zero-budget-natural-farming', label_en: 'Zero-budget natural farming (ZBNF)' },
      { slug: 'organic-certification', label_en: 'Organic certification' },
      { slug: 'seed-saving-and-seed-banks', label_en: 'Seed saving & seed banks' },
      { slug: 'indigenous-crop-varieties', label_en: 'Indigenous crop varieties' },
      {
        slug: 'crop-rotation-and-companion-planting',
        label_en: 'Crop rotation & companion planting',
      },
      { slug: 'composting-and-vermicompost', label_en: 'Composting & vermicompost' },
      { slug: 'soil-health-and-biochar', label_en: 'Soil health & biochar' },
      { slug: 'drip-and-micro-irrigation', label_en: 'Drip & micro-irrigation' },
      { slug: 'watershed-based-farming', label_en: 'Watershed-based farming' },
      { slug: 'agroforestry-and-food-forests', label_en: 'Agroforestry & food forests' },
      { slug: 'beekeeping-and-honey', label_en: 'Beekeeping & honey' },
      { slug: 'backyard-poultry-and-dairy', label_en: 'Backyard poultry & dairy' },
      { slug: 'farm-to-fork-chains', label_en: 'Farm-to-fork chains' },
      { slug: 'farmer-producer-organisations', label_en: 'Farmer producer organisations (FPOs)' },
      { slug: 'rural-enterprise-basics', label_en: 'Rural enterprise basics' },
      { slug: 'rural-credit-and-cooperatives', label_en: 'Rural credit & cooperatives' },
      { slug: 'millet-revival', label_en: 'Millet revival' },
      { slug: 'climate-resilient-cropping', label_en: 'Climate-resilient cropping' },
      { slug: 'post-harvest-storage', label_en: 'Post-harvest storage' },
    ],
  },
  {
    slug: 'education-and-human-potential',
    label_en: 'Education & Human Potential',
    blurb_en:
      'Lifelong learning beyond the classroom — for children, parents, mentors, and adults reskilling.',
    topics: [
      { slug: 'early-childhood-development', label_en: 'Early-childhood development' },
      { slug: 'mother-tongue-learning', label_en: 'Mother-tongue learning' },
      { slug: 'project-based-learning', label_en: 'Project-based learning' },
      { slug: 'self-directed-learning', label_en: 'Self-directed learning' },
      { slug: 'homeschooling-and-unschooling', label_en: 'Homeschooling & unschooling' },
      { slug: 'critical-thinking', label_en: 'Critical-thinking foundations' },
      { slug: 'media-literacy', label_en: 'Media literacy' },
      { slug: 'financial-literacy', label_en: 'Financial literacy' },
      { slug: 'civic-literacy', label_en: 'Civic literacy' },
      { slug: 'climate-literacy', label_en: 'Climate literacy' },
      { slug: 'digital-literacy', label_en: 'Digital literacy' },
      { slug: 'coding-for-everyone', label_en: 'Coding for everyone' },
      { slug: 'ai-literacy-basics', label_en: 'AI literacy basics' },
      { slug: 'mentorship-and-coaching', label_en: 'Mentorship & coaching' },
      { slug: 'vocational-pathways', label_en: 'Vocational pathways' },
      { slug: 'lifelong-learning-habits', label_en: 'Lifelong learning habits' },
      { slug: 'reading-and-library-culture', label_en: 'Reading & library culture' },
      { slug: 'storytelling-as-pedagogy', label_en: 'Storytelling as pedagogy' },
      { slug: 'inclusive-classrooms', label_en: 'Inclusive classrooms' },
      { slug: 'special-needs-education', label_en: 'Special-needs education' },
    ],
  },
  {
    slug: 'community-and-society',
    label_en: 'Community & Society',
    blurb_en: 'The skills of belonging — gathering well, repairing well, governing well.',
    topics: [
      { slug: 'neighbourhood-circles-101', label_en: 'Neighbourhood circles 101' },
      { slug: 'hosting-a-seva-milan', label_en: 'Hosting a Sneh Milan' },
      { slug: 'conflict-resolution', label_en: 'Conflict resolution' },
      { slug: 'non-violent-communication', label_en: 'Non-violent communication' },
      { slug: 'restorative-justice-basics', label_en: 'Restorative justice basics' },
      { slug: 'allyship-and-equity', label_en: 'Allyship & equity' },
      { slug: 'gender-equity-practices', label_en: 'Gender-equity practices' },
      { slug: 'caste-aware-civic-life', label_en: 'Caste-aware civic life' },
      { slug: 'inter-faith-dialogue', label_en: 'Inter-faith dialogue' },
      { slug: 'lgbtqia-inclusion', label_en: 'Inclusion of LGBTQIA+' },
      { slug: 'anti-bullying-frameworks', label_en: 'Anti-bullying frameworks' },
      { slug: 'civic-etiquette', label_en: 'Civic etiquette' },
      { slug: 'public-spaces-and-commons', label_en: 'Public spaces & commons' },
      { slug: 'volunteer-coordination', label_en: 'Volunteer coordination' },
      { slug: 'donor-stewardship', label_en: 'Donor stewardship' },
      { slug: 'local-elections-literacy', label_en: 'Local elections literacy' },
      { slug: 'rwa-and-residents-associations', label_en: 'RWA & residents’ associations' },
      { slug: 'panchayat-engagement', label_en: 'Panchayat engagement' },
      { slug: 'activism-without-burnout', label_en: 'Activism without burnout' },
      { slug: 'grief-and-community-care', label_en: 'Grief & community care' },
    ],
  },
  {
    slug: 'livelihoods-and-ethical-entrepreneurship',
    label_en: 'Livelihoods & Ethical Entrepreneurship',
    blurb_en: 'Earning a dignified livelihood while building something that adds to the commons.',
    topics: [
      { slug: 'cooperatives-and-worker-owned', label_en: 'Cooperatives & worker-owned models' },
      { slug: 'social-enterprise-primer', label_en: 'Social enterprise primer' },
      { slug: 'bcorp-and-esg-basics', label_en: 'B-Corp & ESG basics' },
      { slug: 'impact-measurement', label_en: 'Impact measurement' },
      { slug: 'fair-trade-supply-chains', label_en: 'Fair-trade supply chains' },
      { slug: 'local-craft-economies', label_en: 'Local craft economies' },
      { slug: 'artisan-branding', label_en: 'Artisan branding' },
      { slug: 'd2c-for-makers', label_en: 'Direct-to-consumer for makers' },
      { slug: 'microfinance-and-shgs', label_en: 'Microfinance & SHGs' },
      {
        slug: 'patient-capital-and-blended-finance',
        label_en: 'Patient capital & blended finance',
      },
      { slug: 'crowdfunding-for-causes', label_en: 'Crowdfunding for causes' },
      { slug: 'pricing-for-dignity', label_en: 'Pricing for dignity' },
      { slug: 'sliding-scale-pricing', label_en: 'Sliding-scale & solidarity pricing' },
      { slug: 'inventory-and-cash-flow-basics', label_en: 'Inventory & cash-flow basics' },
      { slug: 'tax-basics-for-small-founders', label_en: 'Tax basics for small founders' },
      { slug: 'gst-for-service-providers', label_en: 'GST for service providers' },
      { slug: 'legal-forms', label_en: 'Legal forms (Section 8, Trust, Sole-prop, LLP)' },
      { slug: 'ip-for-social-founders', label_en: 'IP for social founders' },
      { slug: 'negotiation-for-nonprofits', label_en: 'Negotiation for non-profits' },
      { slug: 'burnout-proof-founder-habits', label_en: 'Burnout-proof founder habits' },
    ],
  },
  {
    slug: 'technology-for-good',
    label_en: 'Technology for Good',
    blurb_en: 'Code, design and data that move the needle for public-interest work.',
    topics: [
      { slug: 'open-source-primer', label_en: 'Open-source primer' },
      { slug: 'civic-tech-case-studies', label_en: 'Civic tech case-studies' },
      { slug: 'open-data-and-rti', label_en: 'Open data & RTI' },
      { slug: 'privacy-and-digital-rights', label_en: 'Privacy & digital rights' },
      { slug: 'cybersecurity-for-activists', label_en: 'Cybersecurity for activists' },
      { slug: 'secure-communications', label_en: 'Secure communications' },
      { slug: 'accessibility-first-design', label_en: 'Accessibility-first design' },
      { slug: 'inclusive-product-research', label_en: 'Inclusive product research' },
      { slug: 'low-bandwidth-ux', label_en: 'Low-bandwidth UX' },
      { slug: 'multilingual-and-vernacular-tech', label_en: 'Multilingual & vernacular tech' },
      { slug: 'ai-for-public-good', label_en: 'AI for public good' },
      { slug: 'ai-safety-and-bias', label_en: 'AI safety & bias literacy' },
      { slug: 'voice-and-ivr-last-mile', label_en: 'Voice & IVR for last-mile' },
      { slug: 'sms-and-ussd-reach', label_en: 'SMS & USSD reach' },
      { slug: 'open-hardware-projects', label_en: 'Open-hardware projects' },
      { slug: 'maker-labs-and-fablabs', label_en: 'Maker labs & FabLabs' },
      { slug: 'data-visualisation-basics', label_en: 'Data visualisation basics' },
      { slug: 'volunteer-software-contributions', label_en: 'Volunteer software contributions' },
      { slug: 'mapping-and-osm', label_en: 'Mapping & OpenStreetMap' },
      { slug: 'tech-for-disasters', label_en: 'Tech for disasters' },
    ],
  },
  {
    slug: 'arts-culture-and-conscious-media',
    label_en: 'Arts, Culture & Conscious Media',
    blurb_en: 'Storytelling, performance and journalism that hold the civic imagination together.',
    topics: [
      { slug: 'folk-arts-revival', label_en: 'Folk arts revival' },
      { slug: 'oral-histories', label_en: 'Oral histories' },
      { slug: 'indigenous-knowledge-systems', label_en: 'Indigenous knowledge systems' },
      { slug: 'documentary-photography', label_en: 'Documentary photography' },
      { slug: 'documentary-film-basics', label_en: 'Documentary film basics' },
      { slug: 'podcasting-for-change', label_en: 'Podcasting for change' },
      { slug: 'civic-storytelling', label_en: 'Civic storytelling' },
      { slug: 'public-interest-journalism', label_en: 'Public-interest journalism' },
      { slug: 'solutions-journalism', label_en: 'Solutions journalism' },
      { slug: 'constructive-narrative-writing', label_en: 'Constructive narrative writing' },
      { slug: 'spoken-word-and-poetry-slams', label_en: 'Spoken word & poetry slams' },
      { slug: 'theatre-of-the-oppressed', label_en: 'Theatre of the oppressed' },
      { slug: 'street-art-for-change', label_en: 'Street art for social change' },
      { slug: 'music-as-movement-building', label_en: 'Music as movement-building' },
      { slug: 'mindful-media-consumption', label_en: 'Mindful consumption of media' },
      { slug: 'algorithmic-awareness', label_en: 'Algorithmic awareness' },
      { slug: 'counter-disinformation', label_en: 'Counter-disinformation skills' },
      { slug: 'cultural-heritage-walks', label_en: 'Cultural heritage walks' },
      { slug: 'festivals-as-community-glue', label_en: 'Festivals as community glue' },
      { slug: 'publishing-and-zine-culture', label_en: 'Publishing & zine culture' },
    ],
  },
];

/**
 * Flat list of all topic slugs — handy for unique-slug tests and (later)
 * for sitemap entries when topics get their own pages.
 */
export function allLearnTopicSlugs(): string[] {
  return LEARN_AND_GROW_CATEGORIES.flatMap((c) => c.topics.map((t) => `${c.slug}/${t.slug}`));
}

/** Total topic count — surfaced in the page header. */
export function learnTopicCount(): number {
  return LEARN_AND_GROW_CATEGORIES.reduce((acc, c) => acc + c.topics.length, 0);
}
