/**
 * Seed 25 real-world editorial missions covering all 7 initiator_kind sectors.
 *
 * These are reference missions (government programmes, large NGOs, citizen
 * movements, faith-based service) that make the /missions directory immediately
 * useful on launch. They are INFORMATIONAL — no action_circles linked, no
 * solution_blueprints. Editors attach circles and templates after launch.
 *
 * Prerequisites (must run first):
 *   pnpm --filter @sevapremi/db seed:pilot-localities
 *   pnpm --filter @sevapremi/db seed:categories
 *
 * Idempotent: ON CONFLICT (slug) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:editorial-missions          (Test)
 *   pnpm --filter @sevapremi/db seed:editorial-missions:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'editorial-missions-v1';
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Category UUIDs — from problem-categories seed (pid helper: 20000000-0000-0000-0000-PP 12-padded)
const CAT = {
  infrastructure: '20000000-0000-0000-0000-000000000001',
  waterSanitation: '20000000-0000-0000-0000-000000000002',
  electricityPower: '20000000-0000-0000-0000-000000000003',
  wasteEnvironment: '20000000-0000-0000-0000-000000000004',
  healthSafety: '20000000-0000-0000-0000-000000000005',
  womenSafety: '20000000-0000-0000-0000-000000000006',
  childWelfare: '20000000-0000-0000-0000-000000000007',
  education: '20000000-0000-0000-0000-000000000008',
  livelihood: '20000000-0000-0000-0000-000000000009',
  governance: '20000000-0000-0000-0000-000000000010',
  socialJustice: '20000000-0000-0000-0000-000000000011',
  community: '20000000-0000-0000-0000-000000000014',
} as const;

// Pilot locality UUIDs — null where pilot set has no match (national / unrepresented states).
const LOC = {
  dharamshala: '10000000-0000-0000-0000-000000000003', // HP — exact match for HP missions
  bengaluruWard: '10000000-0000-0000-0000-000000000009',
} as const;

type InitiatorKind = 'govt_body' | 'ngo' | 'individual' | 'corporate' | 'school' | 'other';
type ScopeLayer = 'district' | 'state' | 'macro_region' | 'national';
type MissionStatus = 'draft' | 'active' | 'stalled' | 'completed' | 'archived';

interface MissionSeed {
  slug: string;
  name: string;
  description_md: string;
  goal_md: string;
  scope_layer: ScopeLayer;
  initiator_kind: InitiatorKind;
  locality_id: string | null;
  category_id: string;
  status: MissionStatus;
}

const MISSIONS: MissionSeed[] = [
  // ── 1. National Government Missions ───────────────────────────────────────

  {
    slug: 'swachh-bharat-mission',
    name: 'Swachh Bharat Mission',
    description_md:
      "India's largest sanitation campaign, running in two phases — rural (SBM-G) and urban (SBM-U). Covers open defecation free (ODF) certification, solid waste management, plastic ban enforcement, and community behavioural change. 10 crore+ toilets built since 2014.",
    goal_md:
      'A clean and ODF India. 100% scientific solid waste processing in all Urban Local Bodies. Zero plastic waste to landfill by 2026.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.wasteEnvironment,
    status: 'active',
  },
  {
    slug: 'jal-jeevan-mission',
    name: 'Jal Jeevan Mission',
    description_md:
      "Har Ghar Jal — India's drinking water mission to provide functional household tap connections (FHTCs) to every rural household. ₹3.60 lakh crore central investment. Partners with Gram Panchayats for village water supply infrastructure.",
    goal_md:
      'FHTC to all 19 crore rural households. Zero deaths from water-borne disease due to lack of safe drinking water.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.waterSanitation,
    status: 'active',
  },
  {
    slug: 'smart-cities-mission',
    name: 'Smart Cities Mission',
    description_md:
      '100 cities selected for smart infrastructure, technology-led governance, and citizen services. ₹2.05 lakh crore investment across area-based development, pan-city solutions, and smart transit. Includes Dharamshala, Pune, and Bengaluru.',
    goal_md:
      'Transform 100 Indian cities into economically vibrant, liveable, and sustainable urban centres with citizen-centric services.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.infrastructure,
    status: 'active',
  },
  {
    slug: 'digital-india-mission',
    name: 'Digital India',
    description_md:
      'Programme to transform India into a digitally empowered society. Three pillars: digital infrastructure, digital governance, and digital literacy. BharatNet, DigiLocker, UMANG, Aadhaar, and UPI are flagship infrastructure layers.',
    goal_md:
      'Universal digital access across India. Every citizen with digital identity, government services, and literacy skills.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.governance,
    status: 'active',
  },
  {
    slug: 'skill-india-mission',
    name: 'Skill India Mission',
    description_md:
      "Skilling, reskilling, and upskilling India's workforce. PMKVY, Jan Shikshan Sansthan, and National Apprenticeship Promotion Scheme are core arms. Skill certification linked to employment, self-employment, and Recognition of Prior Learning.",
    goal_md:
      'Skill 400 million Indians across sectors. Every unskilled worker with a nationally recognised certification and livelihood pathway.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.livelihood,
    status: 'active',
  },
  {
    slug: 'ayushman-bharat',
    name: 'Ayushman Bharat — PM-JAY',
    description_md:
      "World's largest government-funded health insurance scheme. Covers 55 crore beneficiaries (12 crore families) with ₹5 lakh per family per year for secondary and tertiary hospitalisation. 29,000+ empanelled hospitals across public and private sectors.",
    goal_md:
      "Universal health coverage for India's bottom 40%. No family faces financial ruin due to hospitalisation costs.",
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.healthSafety,
    status: 'active',
  },
  {
    slug: 'pm-poshan-scheme',
    name: 'PM Poshan Shakti Nirman',
    description_md:
      'Mid-Day Meal programme for 11.8 crore children in 11.2 lakh government and aided schools. Addresses hunger, malnutrition, enrolment, and attendance — especially for girls. Fortified meals with locally sourced produce; community kitchen gardens encouraged.',
    goal_md:
      'Zero hunger and malnutrition among school-going children. All 11.2 lakh government schools serving hot, nutritious meals daily.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.childWelfare,
    status: 'active',
  },
  {
    slug: 'national-solar-mission',
    name: 'National Solar Mission',
    description_md:
      "Part of India's National Action Plan on Climate Change. Targets 500 GW renewable energy capacity by 2030. Rooftop solar, utility-scale solar parks, green hydrogen, and PM Surya Ghar (1 crore household rooftop solar) are active components.",
    goal_md:
      '500 GW renewable energy capacity by 2030. India as the global leader in affordable solar energy, achieving net-zero electricity by 2070.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.electricityPower,
    status: 'active',
  },
  {
    slug: 'beti-bachao-beti-padhao',
    name: 'Beti Bachao Beti Padhao',
    description_md:
      'Addresses declining child sex ratio and promotes the welfare, education, and empowerment of the girl child across all 640 districts. Combines awareness, anti-dowry enforcement, girl-enrolment drives, and secondary school completion incentives.',
    goal_md:
      'Child sex ratio at birth improved to 952 per 1000. 100% girls enrolled in and completing secondary education.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.womenSafety,
    status: 'active',
  },
  {
    slug: 'namami-gange-programme',
    name: 'Namami Gange Programme',
    description_md:
      'Integrated Ganga rejuvenation mission across 5 states — Uttarakhand, UP, Bihar, Jharkhand, West Bengal. Covers STP construction, industrial effluent treatment, riverfront development, biodiversity, and 5,000 Ganga Gram model villages.',
    goal_md:
      'Clean and continuous Ganga by 2030. Zero untreated sewage or industrial effluent discharge into the river.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.waterSanitation,
    status: 'active',
  },
  {
    slug: 'startup-india',
    name: 'Startup India',
    description_md:
      "Government initiative to build India's startup ecosystem — DPIIT recognition, Fund of Funds (₹10,000 Cr), 3-year tax exemption, regulatory sandbox, and Startup India Hub. India now has the 3rd largest startup ecosystem globally with 1.17 lakh+ recognised startups.",
    goal_md:
      'India as a global innovation hub. 1.5 lakh recognised startups creating 20 lakh direct jobs and solving India-scale problems.',
    scope_layer: 'national',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.livelihood,
    status: 'active',
  },

  // ── 2. State / District Government Missions ────────────────────────────────

  {
    slug: 'kerala-kudumbashree',
    name: 'Kerala Kudumbashree',
    description_md:
      "Kerala's community network of 4 million women across 2.77 lakh Neighbourhood Groups in 14 districts. Combines poverty reduction, micro-enterprise, collective farming, urban local body integration, and social security for Below Poverty Line households.",
    goal_md:
      "Complete eradication of poverty in Kerala through community-led women's collectives. Every BPL household with a livelihood and safety net.",
    scope_layer: 'state',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.livelihood,
    status: 'active',
  },
  {
    slug: 'delhi-mohalla-clinics',
    name: 'Delhi Mohalla Clinics',
    description_md:
      'Network of 1,000+ neighbourhood health clinics in Delhi offering free OPD consultations, 212 diagnostic tests, and medicines. Serving urban poor, slum, and JJ cluster communities. Proposed as a model for affordable primary healthcare in Indian cities.',
    goal_md:
      'Free primary healthcare within walking distance for every Delhi resident. 1 lakh+ consultations per day across the network.',
    scope_layer: 'state',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.healthSafety,
    status: 'active',
  },
  {
    slug: 'himachal-natural-farming-mission',
    name: 'Himachal Pradesh Natural Farming Mission',
    description_md:
      "India's first state-level natural farming mission, based on Subhash Palekar's Zero Budget Natural Farming (ZBNF). Targets conversion of 1.60 lakh+ HP farmers to chemical-free, input-cost-free farming. HP was the first Indian state to launch such a mission.",
    goal_md:
      "Himachal Pradesh as India's first fully natural-farming state. Zero chemical input, zero input cost, and 30% higher net farmer income.",
    scope_layer: 'state',
    initiator_kind: 'govt_body',
    locality_id: LOC.dharamshala,
    category_id: CAT.livelihood,
    status: 'active',
  },
  {
    slug: 'indore-cleanliness-mission',
    name: 'Indore Cleanliness Mission',
    description_md:
      "Indore's integrated solid waste management programme — 100% door-to-door collection, source segregation, wet waste biogas plants, a construction waste recycling plant, and citizen engagement via Swachhata App. India's cleanest city in Swachh Sarvekshan for 7 consecutive years.",
    goal_md:
      'Zero open dumping, 100% scientific waste processing, sustained #1 rank. A replicable model for 4,000 other Indian cities.',
    scope_layer: 'district',
    initiator_kind: 'govt_body',
    locality_id: null,
    category_id: CAT.wasteEnvironment,
    status: 'active',
  },

  // ── 3. Large NGO Missions ──────────────────────────────────────────────────

  {
    slug: 'akshaya-patra-midday-meal',
    name: 'Akshaya Patra Mid-Day Meal Mission',
    description_md:
      "World's largest NGO-run school meal programme. Feeds 2.2 million children daily across 21 states from 72 centralised FSSAI-certified kitchens. Partners with the Government of India under PM Poshan. Founded by ISKCON Bangalore in 2000.",
    goal_md:
      'No child in India goes to school hungry. 5 million children fed daily. Zero correlation between hunger and school dropout.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.childWelfare,
    status: 'active',
  },
  {
    slug: 'teach-for-india',
    name: 'Teach For India',
    description_md:
      'Fellowship placing high-achieving graduates as full-time teachers in low-income schools for 2 years. 54,000+ alumni network committed to education equity. Active in 10 cities — Mumbai, Delhi, Pune, Bengaluru, Hyderabad, Chennai, Ahmedabad, Kolkata, Jaipur, and Nagpur.',
    goal_md:
      'Excellent education for every child in India regardless of zip code. 1 lakh alumni leading change from inside and outside the education system by 2030.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.education,
    status: 'active',
  },
  {
    slug: 'pratham-education-mission',
    name: 'Pratham Education Mission',
    description_md:
      "India's largest education NGO. Produces the Annual Status of Education Report (ASER — the definitive measure of learning outcomes in India). Teaching at the Right Level (TaRL) adopted by multiple state governments. Works in 600+ districts.",
    goal_md:
      'Every child in India reads a simple text and does basic arithmetic by age 10. Foundational literacy and numeracy as a national baseline.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.education,
    status: 'active',
  },
  {
    slug: 'sewa-self-employed-women',
    name: "SEWA — Self-Employed Women's Association",
    description_md:
      "India's largest trade union of informal-sector women workers — 2.5 million members across 18 states. Integrates organising, cooperative enterprise, financial services (SEWA Bank), and social security for women in the unorganised economy. Founded by Ela Bhatt in 1972.",
    goal_md:
      'Full employment and self-reliance for all women in the informal economy. Every woman worker with social protection, collective voice, and economic agency.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.livelihood,
    status: 'active',
  },
  {
    slug: 'robin-hood-army',
    name: 'Robin Hood Army',
    description_md:
      'Zero-overhead volunteer network redistributing surplus food from restaurants, bakeries, and events to homeless and underprivileged communities. 1 million+ volunteers in 220+ cities across 13 countries. 100% volunteer-run — no paid staff.',
    goal_md:
      'Zero food waste alongside zero hunger in every city. 10 million people fed across Asia and Africa with food that would otherwise be wasted.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.childWelfare,
    status: 'active',
  },
  {
    slug: 'goonj-rural-development',
    name: 'Goonj — Rural Development Through Urban Reuse',
    description_md:
      "Converts urban surplus (clothes, electronics, furniture) into developmental resources for rural communities across 26 states. Programmes include Cloth for Work, Ujas (menstrual hygiene), disaster relief, and Rahat kits. Reimagines India's urban waste as a rural resource.",
    goal_md:
      "Dignity for all. India's urban surplus becomes rural resource — eliminating both waste and want simultaneously.",
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.socialJustice,
    status: 'active',
  },

  // ── 4. Faith-Based Service Missions ───────────────────────────────────────

  {
    slug: 'iskcon-food-for-life',
    name: 'ISKCON Food for Life',
    description_md:
      "World's largest plant-based food relief programme. Distributes sanctified meals (prasadam) to children, the elderly, disaster victims, and communities in need across 60+ countries. In India, operates through Akshaya Patra and 300+ independent temple kitchens.",
    goal_md:
      'No person goes hungry within reach of an ISKCON centre. Spiritual and physical nourishment for all.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.childWelfare,
    status: 'active',
  },
  {
    slug: 'ramakrishna-mission-service',
    name: 'Ramakrishna Mission — Education & Healthcare',
    description_md:
      'Network of 200+ hospitals, dispensaries, schools, colleges, and tribal welfare centres across India and 20 countries. Founded 1897 by Swami Vivekananda. Combines integrated education (practical ethics + vocational training) with free or subsidised healthcare for rural and tribal communities.',
    goal_md:
      'Quality education and healthcare universally accessible. Serving the Divine in every human being — Shiva in jiva.',
    scope_layer: 'national',
    initiator_kind: 'ngo',
    locality_id: null,
    category_id: CAT.education,
    status: 'active',
  },

  // ── 5. Citizen-Led Missions ────────────────────────────────────────────────

  {
    slug: 'bengaluru-lake-restoration',
    name: 'Bengaluru Lake Restoration Network',
    description_md:
      "Citizen-led coalition restoring Bengaluru's 193 lakes from sewage, encroachment, and neglect. Combines NGT litigation, awareness drives, and clean-up volunteering. Successfully pressured restoration of Bellandur, Ulsoor, Jakkur, and dozens of neighbourhood tanks.",
    goal_md:
      '100 Bengaluru lakes restored to swimmable quality by 2030. Zero lake encroachments. Every neighbourhood tank as a community commons.',
    scope_layer: 'district',
    initiator_kind: 'individual',
    locality_id: LOC.bengaluruWard,
    category_id: CAT.waterSanitation,
    status: 'active',
  },
  {
    slug: 'plastic-free-neighbourhood',
    name: 'Plastic-Free Neighbourhood Initiative',
    description_md:
      'Resident welfare associations across Bengaluru, Pune, and Mumbai organising neighbourhood pledges, plastic ban enforcement drives, reusable bag distribution, and alternative vendor sourcing to eliminate single-use plastic at colony and ward level.',
    goal_md:
      '500 plastic-free neighbourhoods across Indian metros by 2025. A replicable, demonstrable model for city-level plastic elimination.',
    scope_layer: 'district',
    initiator_kind: 'individual',
    locality_id: LOC.bengaluruWard,
    category_id: CAT.wasteEnvironment,
    status: 'active',
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);
  let rowCount = 0;

  try {
    for (const m of MISSIONS) {
      await sql`
        insert into public.missions (
          slug, name, description_md, goal_md,
          scope_layer, initiator_kind,
          locality_id, category_id,
          status, visibility,
          owner_profile_id, created_by
        ) values (
          ${m.slug}, ${m.name}, ${m.description_md}, ${m.goal_md},
          ${m.scope_layer}, ${m.initiator_kind},
          ${m.locality_id}, ${m.category_id},
          ${m.status}, 'public',
          ${EDITORIAL_AUTHOR_ID}, ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (slug) do nothing
      `;
      console.info(`[seed] mission upserted: ${m.slug}`);
      rowCount++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${rowCount})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    let gitSha: string;
    try {
      gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
      if (!/^[0-9a-f]{7,}$/.test(gitSha)) {
        throw new Error(`Invalid git SHA format: ${gitSha}`);
      }
    } catch (err) {
      console.error(
        `[seed] Failed to resolve git SHA: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new Error(
        'Cannot write seed manifest without valid git SHA. Ensure you are in a git repository.',
      );
    }

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `${SEED_NAME}.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount,
          missions: MISSIONS.map((m) => m.slug),
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(`[seed] ${SEED_NAME} complete — ${rowCount} rows. Manifest: ${manifestPath}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
