import { TAG_VOCABULARY, type TagVocabulary } from '@sevapremi/validators';

export type TagContent = {
  slug: TagVocabulary;
  label_en: string;
  description_en: string;
  challenges_en: readonly [string, string, string];
};

export const TAG_CONTENT: Readonly<Record<TagVocabulary, TagContent>> = {
  urban: {
    slug: 'urban',
    label_en: 'Urban',
    description_en:
      'About 36% of Indians (≈500 million) live in cities and statutory towns. Civic infrastructure — roads, drainage, water, transit, housing — is straining under migration and unplanned growth, especially in tier-2 cities and metro peripheries.',
    challenges_en: [
      'Last-mile failures (potholes, broken streetlights, uncollected garbage) where municipal accountability is diffuse',
      'Migration outpacing housing, water, and sewage capacity',
      'Air pollution exceeding WHO limits across nearly every metro',
    ],
  },
  rural: {
    slug: 'rural',
    label_en: 'Rural',
    description_en:
      'About 64% of Indians (≈900 million) across 6.6 lakh villages. Civic delivery flows through Gram Panchayats and Block offices, often capacity-constrained, distant, or politicised. SevaPremi pilots include Patdi Block (Gujarat), Bir (HP), and Auroville’s TN edge.',
    challenges_en: [
      'Anganwadi, ICDS, and mid-day-meal delivery gaps in remote villages',
      'Drinking-water and sanitation depending on Jal Jeevan and Swachh Bharat coverage',
      'Nearest PHC often 5–10 km away in many talukas',
    ],
  },
  health: {
    slug: 'health',
    label_en: 'Health',
    description_en:
      'India’s public-health spend (~1.3% of GDP) is among the world’s lowest. Primary care leans on PHCs, CHCs, Mohalla Clinics, and Anganwadis; gaps fill with high-cost private care. Mental-health and non-communicable-disease burdens are rising fast.',
    challenges_en: [
      'Doctor and ASHA shortages in rural CHCs and PHCs',
      'High out-of-pocket costs pushing households below the poverty line',
      'Mental-health support absent below the district hospital',
    ],
  },
  water: {
    slug: 'water',
    label_en: 'Water',
    description_en:
      'India’s most-stressed civic resource. NITI Aayog flagged 21 cities approaching Day Zero. Drinking-water depends on borewells, tankers, and Jal Jeevan piped supply; storm drainage and waste-water treatment lag behind urban expansion.',
    challenges_en: [
      'Borewell depletion and contamination in peri-urban pilots',
      'Choked storm drains causing seasonal flooding in Bengaluru, Chennai, and Mumbai',
      'Lake encroachment and rejuvenation backlog',
    ],
  },
  waste: {
    slug: 'waste',
    label_en: 'Waste',
    description_en:
      'India generates around 62 million tonnes of municipal solid waste a year; only about 25% is scientifically processed. Source-segregation, plastic management, and ULB collection coverage are inconsistent across pilots.',
    challenges_en: [
      'Collection bypassing low-income wards and informal settlements',
      'Plastic and e-waste leaking into drains and water bodies',
      'Dump-site fires and no scientific landfill in most tier-2 cities',
    ],
  },
  education: {
    slug: 'education',
    label_en: 'Education',
    description_en:
      'India has 1.5 million schools and 250 million enrolled students. ASER reports flag persistent foundational gaps — Class 5 children struggling with Class 2 text. NEP 2020 promises structural reform; ground execution is uneven.',
    challenges_en: [
      'Foundational literacy and numeracy gaps in government-school primary classrooms',
      'Teacher absenteeism and vacancy in rural blocks',
      'Hostel, scholarship, and infrastructure access for SC/ST and girl students',
    ],
  },
  women: {
    slug: 'women',
    label_en: 'Women',
    description_en:
      'Indian women face overlapping constraints: workforce participation around 25% (among the world’s lowest), unsafe public spaces, an unpaid care burden, and low political representation below panchayat level. Schemes exist; delivery is uneven.',
    challenges_en: [
      'Public-space safety — lighting, harassment, and night transit',
      'Reproductive health and Anganwadi maternal-nutrition delivery',
      'Workforce re-entry after marriage or childbirth, especially in tier-2/3 cities',
    ],
  },
  children: {
    slug: 'children',
    label_en: 'Children',
    description_en:
      'About 440 million Indians are under 18. Civic infra for children spans Anganwadis, schools, child-protection (POCSO, CWC), and recreational space. NFHS data shows around 35% stunting; child-protection gaps remain persistent.',
    challenges_en: [
      'Child malnutrition and stunting despite ICDS and mid-day-meal coverage',
      'POCSO and child-abuse helpline reach weak in rural blocks',
      'Lack of safe play and learning spaces in dense urban wards',
    ],
  },
  infra: {
    slug: 'infra',
    label_en: 'Infrastructure',
    description_en:
      'Roads, drainage, streetlights, transit, power, internet — the most visible category of citizen complaint. Capex is high; operations and maintenance and last-mile delivery are weak. Devolution to ULBs and panchayats is incomplete.',
    challenges_en: [
      'Pothole-ridden roads and absent footpaths in fast-growing tier-2 cities',
      'Drainage failure during monsoon; chronic urban flooding',
      'Electricity and broadband gaps in tribal and hill blocks',
    ],
  },
  'gov-gap': {
    slug: 'gov-gap',
    label_en: 'Government Gap',
    description_en:
      'Many civic schemes exist on paper but fail at last-mile delivery — unclear eligibility, burdensome paperwork, absent frontline staff, or non-functional grievance redress. SevaPremi tracks specific gaps between the scheme and the citizen.',
    challenges_en: [
      'Awareness gap — eligible citizens don’t know a scheme applies',
      'Documentation hurdles — Aadhaar mismatch, ration-card linkage, bank-seeding',
      'Grievance redress weak — RTI delays and unreplied PG-portal complaints',
    ],
  },
  tourism: {
    slug: 'tourism',
    label_en: 'Tourism',
    description_en:
      'Tourism in India spans pilgrimage (Tiruvannamalai, Bir, Dharamshala), beaches (Goa, Auroville), heritage (Jaipur, Madurai), and nature (Northeast). Civic strain — waste, water, traffic — often spikes around peak season; benefit-sharing with locals is uneven.',
    challenges_en: [
      'Waste and water stress in fragile hill, coastal, and spiritual towns',
      'Local-livelihood capture by external homestay and taxi operators',
      'Pilgrimage and festival crowding overwhelming small-town civic capacity',
    ],
  },
  air: {
    slug: 'air',
    label_en: 'Air Quality',
    description_en:
      'India hosts most of the world’s most-polluted cities. PM2.5 and PM10 routinely exceed WHO limits across the Indo-Gangetic belt and during winter elsewhere. CAQM and CPCB monitor; enforcement at the locality level is weak.',
    challenges_en: [
      'Winter PM2.5 spikes from stubble, biomass, vehicular, and dust sources',
      'Indoor air quality in homes using solid fuel (Ujjwala gap)',
      'AQI monitoring sparse below district level — citizens can’t act on what they can’t see',
    ],
  },
};

export function getTagContent(slug: string): TagContent | null {
  return (TAG_CONTENT as Record<string, TagContent | undefined>)[slug] ?? null;
}

export const CURATED_TAG_SLUGS: readonly TagVocabulary[] = TAG_VOCABULARY;
