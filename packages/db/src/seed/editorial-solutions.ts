/**
 * Seed 5 editorial Inspirations + 5 editorial Solution Blueprints.
 *
 * Authored by the SevaPremi Editorial Team (UUID e0000000-...-0001).
 * All rows ship at status='verified' so they appear publicly in
 * /blueprints and /inspiration directories. Three of the five templates
 * carry inspired_by_content_id linking to one of the seeded inspirations.
 *
 * Idempotent: every INSERT uses ON CONFLICT to refresh content but never
 * duplicate. Deterministic UUIDs let the inspired_by links be
 * forward-referenced without lookups.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:editorial-solutions          (Test)
 *   pnpm --filter @sevapremi/db seed:editorial-solutions:live     (Live)
 *
 * Schema sources of truth (v2):
 * - supabase/migrations/20260523000005_v2_c4_content.sql (content + content_i18n +
 *   inspiration_details + solution_blueprint_details)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'editorial-solutions-v1';

// Canonical editorial identity. Matches stakeholders-cleanliness.ts and the
// other editorial seeds. The profile is assumed to exist on the target DB;
// if it doesn't, every dependent INSERT fails fast with FK 23503.
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic UUIDs let inspired_by FKs work without SELECT-after-INSERT.
const INSPIRATION_IDS = {
  plasticRoadPune: 'e1100000-0000-0000-0000-000000000001',
  composterKerala: 'e1100000-0000-0000-0000-000000000002',
  rainwaterBlr: 'e1100000-0000-0000-0000-000000000003',
  safetyAuditDelhi: 'e1100000-0000-0000-0000-000000000004',
  peerCirclesDsala: 'e1100000-0000-0000-0000-000000000005',
} as const;

const TEMPLATE_IDS = {
  composterPanchayat: 'e1200000-0000-0000-0000-000000000001',
  schoolRainwater: 'e1200000-0000-0000-0000-000000000002',
  safetyWalkAudit: 'e1200000-0000-0000-0000-000000000003',
  plasticRoadPilot: 'e1200000-0000-0000-0000-000000000004',
  peerSupportCircles: 'e1200000-0000-0000-0000-000000000005',
} as const;

interface Inspiration {
  id: string;
  slug: string;
  source_lang: string;
  title_en: string;
  body_en: string;
  source_url: string;
  source_platform:
    | 'youtube'
    | 'x'
    | 'news'
    | 'blog'
    | 'facebook'
    | 'instagram'
    | 'tiktok'
    | 'other';
  source_creator_handle: string | null;
  source_thumbnail_url: string | null;
  // Legacy P1 fields — kept in the data objects for reference but not
  // persisted in v2 (v2 uses entity_tags + tags_cache; no categories column).
  tags: string[];
  applicable_categories: string[];
  applicable_locality_types: string[];
}

interface Template {
  id: string;
  slug: string;
  source_lang: string;
  title_en: string;
  summary_en: string;
  methodology_md: string;
  materials_required: string[];
  estimated_duration_days: number | null;
  estimated_cost_inr_min: number | null;
  estimated_cost_inr_max: number | null;
  estimated_volunteers_min: number | null;
  // Legacy P1 fields — kept in the data objects for reference but not
  // persisted in v2 (v2 uses entity_tags + tags_cache; no categories column).
  tags: string[];
  applicable_categories: string[];
  applicable_locality_types: string[];
  inspired_by_id: string | null;
}

// =============================================================================
// INSPIRATIONS
// =============================================================================

const INSPIRATIONS: Inspiration[] = [
  {
    id: INSPIRATION_IDS.plasticRoadPune,
    slug: 'editorial-inspiration-plastic-roads-pune',
    source_lang: 'en',
    title_en: 'Plastic-shred roads in Pune Municipal Corporation wards',
    body_en:
      'Pune Municipal Corporation has been laying experimental road stretches that blend shredded post-consumer plastic with hot bitumen since 2019. Engineering reports indicate 8–10% reduction in pothole formation per monsoon cycle compared to standard asphalt, while consuming roughly 800 kg of waste plastic per km. The approach has cleared CRRI vetting and the Maharashtra PWD has begun replicating the protocol in adjacent ULBs. The method requires shredding the plastic to 4-mm flakes, dry-mixing at 165°C with aggregate, and following standard bitumen overlay — a process every PWD division can absorb without specialised equipment.',
    source_url: 'https://www.thehindu.com/news/cities/pune/plastic-roads-pmc/article30000001.ece',
    source_platform: 'news',
    source_creator_handle: 'The Hindu, Pune edition',
    source_thumbnail_url: null,
    tags: ['waste', 'urban', 'infra'],
    applicable_categories: ['waste', 'environment', 'transport'],
    applicable_locality_types: ['urban_ward', 'city', 'district'],
  },
  {
    id: INSPIRATION_IDS.composterKerala,
    slug: 'editorial-inspiration-household-composting-kerala',
    source_lang: 'en',
    title_en: 'Household composting at panchayat scale — Alappuzha model',
    body_en:
      "Alappuzha district pioneered a decentralised wet-waste management model in 2012 in response to the closure of the Sarvodaypuram dumpsite. Every household received a Kudumbashree-built 'pipe composter' or 'biobin' under panchayat subsidy. Two-pipe composters costing ₹650 (₹450 subsidised) divert ~1.5 kg of household wet waste daily and yield compost in 60–80 days. After ten years, the model has been replicated across 18 panchayats and processes an estimated 22 tonnes of wet waste daily without truck-based collection. Kerala State Pollution Control Board has documented falling complaints of street-corner waste burning in adopting panchayats.",
    source_url: 'https://thecsrjournal.in/alappuzha-cleanest-coastal-town/',
    source_platform: 'news',
    source_creator_handle: 'The CSR Journal',
    source_thumbnail_url: null,
    tags: ['waste', 'rural'],
    applicable_categories: ['sanitation', 'waste', 'environment'],
    applicable_locality_types: ['panchayat', 'rural_village', 'urban_ward'],
  },
  {
    id: INSPIRATION_IDS.rainwaterBlr,
    slug: 'editorial-inspiration-school-rainwater-bengaluru',
    source_lang: 'en',
    title_en: 'Rooftop rainwater harvesting in Bengaluru BBMP schools',
    body_en:
      'A 2021 partnership between BBMP, the Bangalore Water Supply and Sewerage Board, and ten civic NGOs retrofitted 47 government schools across Bengaluru with rooftop rainwater harvesting (RRWH) systems. Each school installed first-flush diverters, sand-charcoal filters, and 5 000–10 000 L recharge wells or storage sumps. Median capture in the first monsoon was 1.4 lakh litres per school, sufficient to cover non-potable demand for the academic year. The system costs ₹85 000–₹1.4 lakh per school depending on roof area. State Department of Education subsequently advised every aided school to plan RRWH within the next two academic years.',
    source_url: 'https://citizenmatters.in/bengaluru-school-rainwater-harvesting-bbmp-26543',
    source_platform: 'news',
    source_creator_handle: 'Citizen Matters Bengaluru',
    source_thumbnail_url: null,
    tags: ['water', 'education', 'urban'],
    applicable_categories: ['water', 'education', 'environment'],
    applicable_locality_types: ['urban_ward', 'city', 'district'],
  },
  {
    id: INSPIRATION_IDS.safetyAuditDelhi,
    slug: 'editorial-inspiration-women-safety-audit-delhi',
    source_lang: 'en',
    title_en: 'Women-led safety walk audits in Delhi ward-level dark spots',
    body_en:
      'Jagori, a Delhi-based feminist organisation, has been running ward-level Women Safety Audits since 2010 in partnership with UN Women. Trained women residents walk specific routes after dark and document dark spots, broken streetlights, unguarded crossings, abandoned plots, and harassment incidents. Findings are mapped via a structured rubric (visibility, signage, surveillance, density of users) and submitted to the ward councillor and local police. In Kalkaji and Lajpat Nagar wards, more than 70% of identified deficiencies were rectified within nine months. The audit kit is open-source.',
    source_url: 'https://jagori.org/women-safety-audit/',
    source_platform: 'blog',
    source_creator_handle: 'Jagori',
    source_thumbnail_url: null,
    tags: ['women', 'urban', 'gov-gap'],
    applicable_categories: ['women_safety', 'governance', 'public_safety'],
    applicable_locality_types: ['urban_ward', 'city'],
  },
  {
    id: INSPIRATION_IDS.peerCirclesDsala,
    slug: 'editorial-inspiration-mental-health-peer-circles-dharamshala',
    source_lang: 'en',
    title_en: 'Mental health peer-support circles in Dharamshala',
    body_en:
      'The Tibetan Welfare Office Dharamshala has hosted facilitated peer-support circles since 2018, designed to address rising anxiety and depression among Tibetan diaspora youth. The format: 8–10 participants meet weekly for 90 minutes, led by a trained but non-clinical peer facilitator. Sessions follow a structured arc — check-in, theme of the week (sleep, anger, isolation), partnered reflection, and close. Facilitators receive a 30-hour training module developed with iCall counsellors. Two-year retention is 64%, and pre-post WHO-5 wellbeing scores improved by a median of 11 points. The model has been ported to McLeod Ganj boarding schools and Bir monasteries.',
    source_url: 'https://centraltibetanadministration.net/mental-health-tibetan-community/',
    source_platform: 'news',
    source_creator_handle: 'Tibetan Welfare Office, Dharamshala',
    source_thumbnail_url: null,
    tags: ['health', 'urban', 'children'],
    applicable_categories: ['health', 'child_welfare'],
    applicable_locality_types: ['urban_ward', 'city'],
  },
];

// =============================================================================
// SOLUTION BLUEPRINTS
// =============================================================================

const TEMPLATES: Template[] = [
  {
    id: TEMPLATE_IDS.composterPanchayat,
    slug: 'composting-pit-panchayat',
    source_lang: 'en',
    title_en: 'Household two-pipe composter rollout in a panchayat',
    summary_en:
      'A reusable methodology for rolling out subsidised two-pipe household composters across a panchayat. Adopted from the Alappuzha model; suited to panchayats of 500–3 000 households with a Kudumbashree-equivalent women-led implementation arm.',
    methodology_md: `## Outcome
Divert household wet waste from open burning and street corners to in-situ composting. Target: 60% of households actively composting within 12 months.

## Pre-requisites
- A panchayat resolution authorising the rollout and a budget head for the materials subsidy.
- A women-led self-help group (Kudumbashree / NRLM SHG) willing to assemble the composters and lead awareness drives.
- One trained "wet-waste mitra" per ward — typically a young woman from the SHG with a one-day orientation.
- A dry-waste collection partner (existing kabadiwala or panchayat-level facility) so the household isn't asked to compost everything at once.

## Step-by-step
1. **Household survey** (week 1–3). Door-to-door census via the SHG. Capture: household size, current wet-waste handling, willingness to compost, available outdoor / balcony space. Tag refusals for repeat visits at month 6.
2. **Procurement** (week 4–6). Bulk order PVC pipe composters from the district HSU. Each kit: two perforated 90-mm × 4-ft PVC pipes, screw caps, bracing collars, a stencilled labelling sheet. Per-kit cost band ₹450–₹650 depending on volume.
3. **Subsidy & distribution** (week 6–10). Panchayat covers 70%; household contributes ₹150–₹200 to ensure ownership. The "wet-waste mitra" delivers, installs, and demos the composting routine (one-minute fill-in-the-active-pipe ritual).
4. **First-month follow-up** (month 2). Mitra visits each household, troubleshoots smell / pests / over-watering. Switch the household to the second pipe at the 30-day mark.
5. **Compost harvest** (month 3+). After 60–80 days the first pipe yields friable compost. Households use it on tulsi / kitchen garden / hand it to the panchayat for the common nursery.
6. **Monitoring**. Mitra maintains a household-level adoption ledger (paper or Google sheet). Panchayat reviews quarterly. Failing households get a second cycle of coaching.

## Common failure modes
- Skipping the door-to-door survey turns the rollout into a one-shot distribution. Adoption craters.
- Composters distributed without the mitra-led demo are mis-used (filled and capped without aeration). Smell complaints kill goodwill.
- Skipping the dry-waste partnership means households default to "compost everything" and the pipe goes anaerobic.

## What this is NOT
- A solution for plastic or sanitary waste. Pair with a dry-waste collection MoU.
- Suitable for high-rise urban wards without ground-floor / terrace access. Adapt to community composters for those contexts.`,
    materials_required: [
      'PVC pipe 90mm × 4ft (×2 per household)',
      'screw cap, perforated',
      'bracing collar',
      'stencilled label sheet',
      'household training booklet',
    ],
    estimated_duration_days: 90,
    estimated_cost_inr_min: 250000,
    estimated_cost_inr_max: 800000,
    estimated_volunteers_min: 8,
    tags: ['waste', 'rural'],
    applicable_categories: ['sanitation', 'waste', 'environment'],
    applicable_locality_types: ['panchayat', 'rural_village'],
    inspired_by_id: INSPIRATION_IDS.composterKerala,
  },
  {
    id: TEMPLATE_IDS.schoolRainwater,
    slug: 'school-rainwater-harvesting',
    source_lang: 'en',
    title_en: 'Rooftop rainwater harvesting in a government school',
    summary_en:
      'Retrofit a government school of 200–1 000 students with first-flush diverters, sand-charcoal filters, and a recharge well or storage sump. Adopted from the BBMP–BWSSB collaboration; suited to schools with ≥800 sq.ft of usable roof and a willing principal.',
    methodology_md: `## Outcome
Capture rooftop run-off for non-potable use (toilets, gardening, floor washing) and recharge of the school borewell. Target: 1–1.4 lakh litres captured in the first monsoon.

## Pre-requisites
- Principal's written assent + School Management Committee (SMC) resolution.
- A licensed plumber familiar with first-flush systems. (List of Karnataka-empanelled plumbers attached.)
- Roof structural sign-off from the PWD engineer or empanelled civil consultant.
- A monitoring volunteer from the SMC who will maintain the system through three monsoons.

## Step-by-step
1. **Site assessment** (week 1–2). Map roof area, slope, downpipe positions, existing borewell depth, and groundwater table. Use a free online tool (e.g. BWSSB calculator) to estimate annual capture and recommend storage vs. recharge.
2. **Design choice** (week 3). Recharge well (₹85 000–₹1.1 lakh) suits schools with shallow water tables and gardens; storage sump (₹1.1–₹1.4 lakh) suits flat-terrain schools with toilet demand. Pick one per the assessment.
3. **First-flush diverters** (week 4). Install per downpipe — diverts the first 1–2 mm of rain (rooftop sediment) before storage / recharge.
4. **Filter chain** (week 5). Sand → coarse gravel → activated charcoal in a sealed chamber upstream of the storage / recharge inlet. Filter media replaced every 2 monsoons.
5. **Storage / recharge installation** (week 6–8). Sump (concrete or HDPE) inside the school compound; recharge well lined with stone-filled aggregate.
6. **Monsoon handover** (June). SMC monitoring volunteer logs daily inflow for the first month, photographs filter chamber monthly, and submits a quarterly note to the principal and donor.
7. **First post-monsoon audit** (Nov). Check filter integrity, sump cleanliness, and pump function if storage. Document into-water-tank consumption deltas vs. previous year.

## Common failure modes
- Skipping the structural sign-off — flat RCC roofs in older schools can have hidden deflection points; load from a full sump can fail them.
- Installing without a filter chain — storage water turns murky within weeks, kids refuse to use it, system gets disconnected.
- No monitoring volunteer — three years later, the sump is choked and the principal is debating dismantling it.

## Outputs the SMC should expect
- An annual capture report with rainfall vs. capture L/sqm.
- A maintenance log photographed quarterly.
- A copy of the original design and PWD sign-off retained in school records.`,
    materials_required: [
      'first-flush diverter (one per downpipe)',
      'sand + coarse gravel + activated charcoal',
      'PVC piping 110mm',
      'storage sump 5000–10000 L (HDPE or RCC)',
      'recharge well lining stones',
    ],
    estimated_duration_days: 75,
    estimated_cost_inr_min: 85000,
    estimated_cost_inr_max: 140000,
    estimated_volunteers_min: 4,
    tags: ['water', 'education', 'urban'],
    applicable_categories: ['water', 'education', 'environment'],
    applicable_locality_types: ['urban_ward', 'city'],
    inspired_by_id: INSPIRATION_IDS.rainwaterBlr,
  },
  {
    id: TEMPLATE_IDS.safetyWalkAudit,
    slug: 'women-safety-walk-audit',
    source_lang: 'en',
    title_en: 'Women-led safety walk audit of a ward',
    summary_en:
      'Conduct a ward-level safety audit walking pre-defined routes after dark, mapping dark spots, broken streetlights, harassment hotspots, and unsafe crossings. Submit findings to ward councillor and local police with a rectification ask. Adopted from the Jagori / UN Women open-source kit.',
    methodology_md: `## Outcome
A published rectification register with measurable counts of (a) dark spots, (b) broken streetlights, (c) abandoned plots / encroachments, (d) crossings without zebra / signal. Submit to the ward councillor + local police with a 90-day reply ask.

## Pre-requisites
- 8–15 women residents from the ward willing to walk 2–3 evenings.
- Local Resident Welfare Association (RWA) or Mahila Mandal endorsement.
- Headlamps + reflective vests + a printed audit rubric per pair.
- A male ally for documentation transport and after-walk debrief (optional but recommended).

## Step-by-step
1. **Route definition** (week 1). Pick 3–5 representative routes in the ward — main bazaar, school approach, bus-stop axis, RWA-perimeter, dark plot adjacency. Each route 1.5–2 km.
2. **Recruitment & briefing** (week 2). Recruit 8–15 women audit volunteers via the RWA / Mahila Mandal. One-evening briefing on the Jagori rubric (visibility, signage, surveillance, user density, harassment frequency).
3. **Pilot walk** (week 3 evening). Two pairs walk one route together with the moderator. Calibrate the rubric. Photograph audit points (lat-long via phone GPS).
4. **Audit walks** (weeks 3–5). Each route walked by two pairs of two — once on a weekday evening (8–10 PM) and once on a weekend evening (8–11 PM). Pairs do not deviate from the route.
5. **Findings compilation** (week 6). Moderator collates photos + rubric forms into a single deck and shapefile. Each deficiency tagged with route id + GPS + severity (1–5).
6. **Submission** (week 7). Cover letter to ward councillor + DCP-level police officer + RWA + state women's commission. Annexed: full deck, shapefile, and signatory list. Request 90-day rectification report.
7. **Follow-up** (months 4–9). Monthly check on rectifications. Re-walk specific deficiencies at month 3 and month 9. Public scoreboard at month 9.

## Common failure modes
- Mixed-gender walks dilute the rubric (women under-report harassment to mixed teams). Keep walks women-only.
- Skipping the GPS / photo discipline reduces the submission to anecdote. Councillors dismiss anecdote.
- Submitting only to the councillor — without copies to police + RWA + state commission, the rectification ask has no leverage.

## What this is NOT
- A vigilance / vigilante exercise. Walks must avoid confrontation; harassment is reported, not addressed in-walk.
- A one-time audit. Repeat at year 1 and year 2 to track regressions.`,
    materials_required: [
      'reflective vests + headlamps (one per pair)',
      'Jagori rubric printout',
      'GPS-enabled smartphone',
      'mapping software (free: Felt / Google My Maps)',
    ],
    estimated_duration_days: 60,
    estimated_cost_inr_min: 8000,
    estimated_cost_inr_max: 25000,
    estimated_volunteers_min: 10,
    tags: ['women', 'urban', 'gov-gap'],
    applicable_categories: ['women_safety', 'governance', 'public_safety'],
    applicable_locality_types: ['urban_ward', 'city'],
    inspired_by_id: INSPIRATION_IDS.safetyAuditDelhi,
  },
  {
    id: TEMPLATE_IDS.plasticRoadPilot,
    slug: 'plastic-shred-road-pilot',
    source_lang: 'en',
    title_en: 'Plastic-shred road pilot stretch with the municipal PWD',
    summary_en:
      'Lay a 0.5–1 km pilot stretch of road using shredded post-consumer plastic blended into hot-mix bitumen, in partnership with the municipal PWD. Adopted from the Pune PMC method; suited to ULBs with an in-house bituminous paving capability.',
    methodology_md: `## Outcome
A 500–1 000 m pilot road stretch that consumes 400–800 kg of waste plastic and demonstrates ≥8% pothole reduction at the end of monsoon 1. Documented results submitted to the State PWD.

## Pre-requisites
- Municipal PWD (or NHAI district unit) willingness to allocate a non-arterial pilot stretch.
- A plastic-shredder partner (NGO or social enterprise) capable of producing 4-mm plastic flakes from PET / LDPE post-consumer waste.
- CRRI / state PWD vetted method spec for plastic-bitumen mix ratios (typically 8% by weight of bitumen).
- A baseline pothole / surface condition survey of the chosen stretch.

## Step-by-step
1. **Stretch selection** (week 1–2). With the PWD, identify a non-arterial 500–1 000 m stretch with monsoon-vulnerable pothole history. Document baseline via geo-tagged photos + a roughness survey (free apps available).
2. **Shred supply MoU** (week 2–3). Confirm 800 kg-1 t of clean 4-mm flake supply with the partner. Establish quality-control checks: no chlorinated plastics (PVC), no metallised films, moisture <0.5%.
3. **Mix-design lock** (week 4). PWD bituminous lab confirms the plastic-to-bitumen ratio (typically 8%) and the heating window (160–170°C). Ratio locked in writing.
4. **Lay day** (week 5). Dry-mix the plastic flakes with hot aggregate before bitumen is added (CRRI approved sequence). Standard rolling and finishing. Document a video log.
5. **Cure & open** (week 6). Standard 7-day cure. Open to traffic.
6. **Post-monsoon survey** (week 22 — after first monsoon). Repeat the roughness survey + pothole count. Compare against baseline + an adjacent control stretch of the same age.
7. **Reporting** (week 24). 4–6 page report to municipal PWD + state PWD + CRRI documenting plastic consumed, monsoon performance, and unit economics. Open-licence the data.

## Common failure modes
- Skipping the shred quality control — chlorinated plastics release HCl when heated; the mix fails CRRI standards.
- Bitumen mix temperature too low (<160°C) — plastic doesn't melt-bond, mix is brittle.
- Skipping the baseline survey — comparison after monsoon becomes anecdotal.

## What this is NOT
- A municipal waste-management solution. Plastic-roads consume modest volume (800 kg / km). It's a co-benefit, not the main case.
- A high-load arterial solution. Pilots should stick to low-medium load roads; arterial deployment requires state-level approval.`,
    materials_required: [
      '4-mm plastic flake (PET/LDPE post-consumer, 800 kg–1 t)',
      'hot-mix bitumen (per PWD standard)',
      'standard aggregate',
      'baseline survey forms',
    ],
    estimated_duration_days: 150,
    estimated_cost_inr_min: 350000,
    estimated_cost_inr_max: 900000,
    estimated_volunteers_min: 6,
    tags: ['waste', 'urban', 'infra'],
    applicable_categories: ['waste', 'environment', 'transport'],
    applicable_locality_types: ['urban_ward', 'city', 'district'],
    inspired_by_id: INSPIRATION_IDS.plasticRoadPune,
  },
  {
    id: TEMPLATE_IDS.peerSupportCircles,
    slug: 'mental-health-peer-circles',
    source_lang: 'en',
    title_en: 'Mental health peer-support circles in a community',
    summary_en:
      'Start one or more weekly facilitated peer-support circles (8–10 people each, 90 minutes weekly, structured arc) in your community. Adopted from the Dharamshala model; suited to schools, workplaces, and youth groups in any city or town.',
    methodology_md: `## Outcome
At least two weekly peer-support circles running steadily for 12 weeks. Median improvement in WHO-5 wellbeing scores of ≥8 points across participants. A trained-facilitator bench of 3–4 people in the community.

## Pre-requisites
- A community anchor — school principal, workplace HR, youth-club secretary, or neighbourhood RWA — willing to host the space and confirm referrals.
- 3–4 prospective peer facilitators with empathy, follow-through, and capacity for a 30-hour training. Facilitators do not need clinical credentials; they should NOT pretend to be counsellors.
- A clinical fallback contact — partnering with iCall (9152987821) or a local mental-health NGO so the facilitator has someone to refer to when someone shows signs of severe risk.
- A confidential venue. School library after hours, workplace conference room, or community hall. Not a coffee shop.

## Step-by-step
1. **Facilitator selection** (week 1). Interview 5–6 candidates from the host community. Look for empathy + reliability + comfort with silence. Pick 3–4.
2. **Facilitator training** (weeks 2–5, 30 hours total). 8 sessions of 4 hours each: confidentiality, structured arc (check-in / theme / partnered reflection / close), recognising risk signals (suicidal ideation, abuse), referral pathway to clinical fallback, simulated session role-plays. Use the iCall-adapted training module (open-licence).
3. **Recruitment** (week 5–6). Open call to the community for participants. Cap each circle at 8–10. Brief on the format and ground rules (confidentiality, no advice-giving, no clinical claims).
4. **Pilot session** (week 6). First circle is co-facilitated by the moderator + a trainee facilitator. Debrief after.
5. **Weekly circles** (weeks 7–18, 12 weeks). Each circle meets the same day + time + venue. 90-minute structured arc. Facilitator submits a 1-page anonymous note to the moderator after each session: themes raised, anyone showing risk signals, anyone referred to clinical fallback.
6. **Mid-point WHO-5** (week 12). Self-administered. Anonymous aggregate review.
7. **End-of-cohort review** (week 18). Final WHO-5, qualitative feedback, decision to continue with the same cohort or open a new one.

## Common failure modes
- Letting the facilitator drift into advice-giving — circles become therapy-lite, participants disengage.
- Skipping the clinical fallback — when a participant shows risk signals, the facilitator has no one to refer to and improvises (badly).
- Skipping confidentiality — one breach kills the circle.

## What this is NOT
- Group therapy. Facilitators are NOT counsellors and must not present themselves as such.
- A crisis intervention. Anyone in active crisis is referred immediately to iCall (9152987821) or a local clinical contact.`,
    materials_required: [
      'iCall-adapted facilitator training module (open-licence)',
      'WHO-5 wellbeing self-administered sheet (English + Hindi)',
      'venue with privacy',
      'clinical fallback contact card',
    ],
    estimated_duration_days: 120,
    estimated_cost_inr_min: 35000,
    estimated_cost_inr_max: 120000,
    estimated_volunteers_min: 4,
    tags: ['health', 'urban', 'children'],
    applicable_categories: ['health', 'child_welfare'],
    applicable_locality_types: ['urban_ward', 'city'],
    inspired_by_id: INSPIRATION_IDS.peerCirclesDsala,
  },
];

// =============================================================================
// INSERT
// =============================================================================

async function ensureEditorialProfile(sql: postgres.Sql) {
  // The editorial UUID is referenced by many seeds; this is defensive — if
  // the profile already exists from another seed, we no-op. The schema
  // (packages/db/src/schema/identity.ts) uses `username` (citext, unique),
  // not `handle`. `ON CONFLICT DO NOTHING` (untargeted) skips any unique
  // violation — either on `id` (same editorial profile) or on `username`
  // (a different profile already owns 'editorial').
  await sql`
    insert into public.profiles (id, username)
    values (${EDITORIAL_AUTHOR_ID}, 'editorial')
    on conflict do nothing
  `;
}

async function insertInspiration(sql: postgres.Sql, insp: Inspiration) {
  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, source_modality,
      visibility, moderation_state, is_editorial
    ) values (
      ${insp.id}, 'inspiration', ${insp.slug}, ${EDITORIAL_AUTHOR_ID},
      ${insp.source_lang}, 'text', 'public', 'visible', true
    )
    on conflict (slug) do nothing
  `;

  await sql`
    insert into public.content_i18n (content_id, locale, title, body_md)
    values (${insp.id}, 'en', ${insp.title_en}, ${insp.body_en})
    on conflict (content_id, locale) do update set
      title = excluded.title,
      body_md = excluded.body_md
  `;

  await sql`
    insert into public.inspiration_details (
      content_id, source_url, source_platform, source_creator_handle,
      source_language, workflow_state, verified_by, verified_at
    ) values (
      ${insp.id}, ${insp.source_url}, ${insp.source_platform},
      ${insp.source_creator_handle}, 'en',
      'active', ${EDITORIAL_AUTHOR_ID}, now()
    )
    on conflict (content_id) do update set
      source_url = excluded.source_url,
      source_platform = excluded.source_platform,
      source_creator_handle = excluded.source_creator_handle,
      workflow_state = 'active',
      verified_by = excluded.verified_by,
      verified_at = coalesce(public.inspiration_details.verified_at, excluded.verified_at)
  `;
}

async function insertTemplate(sql: postgres.Sql, tpl: Template) {
  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, source_modality,
      visibility, moderation_state, is_editorial
    ) values (
      ${tpl.id}, 'solution_blueprint', ${tpl.slug}, ${EDITORIAL_AUTHOR_ID},
      ${tpl.source_lang}, 'text', 'public', 'visible', true
    )
    on conflict (slug) do nothing
  `;

  await sql`
    insert into public.content_i18n (content_id, locale, title, body_md)
    values (${tpl.id}, 'en', ${tpl.title_en}, ${tpl.summary_en})
    on conflict (content_id, locale) do update set
      title = excluded.title,
      body_md = excluded.body_md
  `;

  await sql`
    insert into public.solution_blueprint_details (
      content_id, methodology_md, materials_required,
      estimated_duration_days, estimated_cost_inr_min, estimated_cost_inr_max,
      estimated_volunteers_min,
      inspired_by_content_id, workflow_state,
      submitted_for_review_at, verified_by, verified_at,
      adopted_count
    ) values (
      ${tpl.id}, ${tpl.methodology_md}, ${sql.array(tpl.materials_required)},
      ${tpl.estimated_duration_days}, ${tpl.estimated_cost_inr_min}, ${tpl.estimated_cost_inr_max},
      ${tpl.estimated_volunteers_min},
      ${tpl.inspired_by_id}, 'active',
      now(), ${EDITORIAL_AUTHOR_ID}, now(),
      0
    )
    on conflict (content_id) do update set
      methodology_md = excluded.methodology_md,
      materials_required = excluded.materials_required,
      estimated_duration_days = excluded.estimated_duration_days,
      estimated_cost_inr_min = excluded.estimated_cost_inr_min,
      estimated_cost_inr_max = excluded.estimated_cost_inr_max,
      estimated_volunteers_min = excluded.estimated_volunteers_min,
      inspired_by_content_id = excluded.inspired_by_content_id,
      -- Re-running on Live should not regress an active row to draft.
      -- If someone has archived it manually, leave it archived.
      workflow_state = case
        when public.solution_blueprint_details.workflow_state = 'archived' then 'archived'
        else 'active'
      end,
      verified_by = coalesce(public.solution_blueprint_details.verified_by, excluded.verified_by),
      verified_at = coalesce(public.solution_blueprint_details.verified_at, excluded.verified_at)
  `;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    await ensureEditorialProfile(sql);

    let count = 0;
    for (const insp of INSPIRATIONS) {
      await insertInspiration(sql, insp);
      console.info(`[seed] inspiration upserted: ${insp.slug}`);
      count++;
    }
    for (const tpl of TEMPLATES) {
      await insertTemplate(sql, tpl);
      console.info(`[seed] template upserted: ${tpl.slug}`);
      count++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at = now(),
        ran_by = excluded.ran_by,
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
    const manifestPath = path.join(manifestDir, `editorial-solutions.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          inspirations: INSPIRATIONS.length,
          templates: TEMPLATES.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${INSPIRATIONS.length} inspirations + ${TEMPLATES.length} templates. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
