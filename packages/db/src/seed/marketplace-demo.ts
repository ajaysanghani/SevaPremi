/**
 * Seed realistic, EDITABLE demo data for the Solution Marketplace (P3.13, content
 * v2 in P4.10):
 *   - 20 expert profile_facets   (listed)
 *   - 15 innovator profile_facets (listed)
 *   - 30 solution-blueprint content rows (workflow_state='active')
 *   -  9 filled blueprint_sections for each of the 6 Water & Sanitation Starter
 *      blueprints (the flagship deep-content flow)
 *   -  3 blueprint_collections (active) + items
 *   - ~18 blueprint_innovators "powered by" credits
 *
 * Every row lands in the normal tables, so editorial/members can edit them via
 * the dashboard + /admin surfaces. All inserts are idempotent (ON CONFLICT), so
 * re-running refreshes copy without duplicating. Deterministic UUIDs (derived by
 * index) let collections + credits forward-reference without SELECT-after-INSERT.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:marketplace-demo          (Test)
 *   pnpm --filter @sevapremi/db seed:marketplace-demo:live     (Live)
 *
 * Schema sources of truth:
 * - 20260523000005_v2_c4_content.sql (content + content_i18n + solution_blueprint_details)
 * - 20260622000002_p3_12_blueprint_sections.sql (+ 20260625000002 generalize)
 * - 20260625000005_p3_13_profile_facets.sql
 * - 20260625000006_p3_13_blueprint_innovators.sql
 * - 20260625000007_p3_13_blueprint_collections.sql
 */

import postgres from 'postgres';
import {
  BLUEPRINT_OUTLINE,
  FACET_GROUPING_BY_SECTION,
  blueprintFacetRowsV1,
  facetRowsToMarkdown,
  type BlueprintFacetRowsV1,
  type FacetedSectionKey,
} from '@sevapremi/validators';
import { MARKETPLACE_FACETS } from './marketplace-demo-facets';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'marketplace-demo-v1';

// Canonical editorial identity — matches the other editorial seeds. Created
// directly in public.profiles (the editorial seeds rely on the same insert).
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic UUID namespaces (index → uuid). Distinct prefixes per entity.
// NEVER REORDER the EXPERTS / INNOVATORS / BLUEPRINTS arrays: ids derive from
// array index, so on an already-seeded DB a reorder cross-writes copy between
// existing rows. Append new entries at the end only.
const expertId = (i: number) => `d0a00000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;
const innovatorId = (i: number) => `d0b00000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;
const blueprintId = (i: number) => `d0c00000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;
const collectionId = (i: number) => `d0d00000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;

type Engagement = 'pro_bono' | 'advisory' | 'paid';
type Expert = {
  username: string;
  name: string;
  headline: string;
  bio: string;
  domains: string[];
  engagement: Engagement;
  accepting: boolean;
};

const EXPERTS: Expert[] = [
  {
    username: 'asha-rao-water',
    name: 'Asha Rao',
    headline: 'Water systems engineer — safe drinking water & groundwater',
    bio: 'Two decades designing community water supply and groundwater-recharge schemes across Tamil Nadu and Karnataka.',
    domains: ['water', 'groundwater', 'sanitation'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'vikram-mehta-waste',
    name: 'Vikram Mehta',
    headline: 'Solid-waste management specialist',
    bio: 'Helps wards set up decentralised wet/dry segregation and material-recovery facilities.',
    domains: ['waste', 'recycling', 'circular-economy'],
    engagement: 'paid',
    accepting: true,
  },
  {
    username: 'lakshmi-iyer-health',
    name: 'Dr. Lakshmi Iyer',
    headline: 'Public-health physician — maternal & child health',
    bio: 'Community-health practitioner focused on maternal nutrition and last-mile primary care.',
    domains: ['public-health', 'maternal-health', 'nutrition'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'arjun-nair-energy',
    name: 'Arjun Nair',
    headline: 'Renewable-energy consultant — solar & microgrids',
    bio: 'Designs rooftop-solar and microgrid systems for schools, panchayats and clinics.',
    domains: ['solar', 'energy', 'microgrids'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'fatima-sheikh-edu',
    name: 'Fatima Sheikh',
    headline: 'Education program designer — foundational literacy',
    bio: 'Builds after-school and ECCE programs with a focus on first-generation learners.',
    domains: ['education', 'literacy', 'ecce'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'ravi-deshmukh-urban',
    name: 'Ravi Deshmukh',
    headline: 'Urban planner — public space & mobility',
    bio: 'Works with municipalities on street redesign, public space and non-motorised transport.',
    domains: ['urban-planning', 'mobility', 'public-space'],
    engagement: 'paid',
    accepting: false,
  },
  {
    username: 'neha-gupta-rti',
    name: 'Neha Gupta',
    headline: 'RTI & governance lawyer',
    bio: 'Trains citizen groups to use RTI and social-audit tools to hold local bodies accountable.',
    domains: ['rti', 'governance', 'law'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'suresh-kumar-agri',
    name: 'Suresh Kumar',
    headline: 'Agronomist — soil & water conservation',
    bio: 'Promotes low-cost soil health and water-conservation practices with smallholder farmers.',
    domains: ['agriculture', 'soil', 'water-conservation'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'priya-menon-access',
    name: 'Priya Menon',
    headline: 'Accessibility & disability inclusion',
    bio: 'Audits public spaces and services for universal access and designs inclusive programs.',
    domains: ['accessibility', 'inclusion', 'universal-design'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'imran-khan-disaster',
    name: 'Imran Khan',
    headline: 'Disaster risk reduction — floods & resilience',
    bio: 'Sets up community early-warning and preparedness systems in flood-prone areas of Assam.',
    domains: ['disaster', 'flood', 'resilience'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'kavya-reddy-finance',
    name: 'Kavya Reddy',
    headline: 'Social finance & impact measurement',
    bio: 'Advises NGOs and CSR teams on costing, blended finance and outcome measurement.',
    domains: ['finance', 'csr', 'impact-measurement'],
    engagement: 'paid',
    accepting: true,
  },
  {
    username: 'anil-joshi-forest',
    name: 'Anil Joshi',
    headline: 'Community forestry & ecological restoration',
    bio: 'Three decades restoring native forests with village forest committees in the Himalayas.',
    domains: ['forestry', 'biodiversity', 'restoration'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'meera-pillai-wash',
    name: 'Meera Pillai',
    headline: 'WASH specialist — hygiene behaviour change',
    bio: 'Designs WASH programs with a behaviour-change lens for schools and anganwadis.',
    domains: ['wash', 'hygiene', 'behaviour-change'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'rohit-saxena-data',
    name: 'Rohit Saxena',
    headline: 'Civic data & GIS for monitoring',
    bio: 'Builds open dashboards and GIS maps so communities can track local service delivery.',
    domains: ['gis', 'data', 'monitoring'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'sana-ali-gender',
    name: 'Sana Ali',
    headline: 'Gender & livelihoods — self-help groups',
    bio: 'Strengthens women’s self-help-group enterprises and financial inclusion.',
    domains: ['gender', 'livelihoods', 'shg'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'deepak-rao-transit',
    name: 'Deepak Rao',
    headline: 'Public transit & last-mile mobility',
    bio: 'Plans bus priority, last-mile connectivity and safe walking routes for cities.',
    domains: ['transit', 'mobility', 'last-mile'],
    engagement: 'paid',
    accepting: false,
  },
  {
    username: 'anita-bose-nutrition',
    name: 'Anita Bose',
    headline: 'Nutrition & food systems',
    bio: 'Works on school kitchen gardens, midday-meal quality and local-food nutrition.',
    domains: ['nutrition', 'food-security', 'school-meals'],
    engagement: 'advisory',
    accepting: true,
  },
  {
    username: 'karthik-build',
    name: 'Karthik Subramanian',
    headline: 'Low-cost & climate-resilient construction',
    bio: 'Specialises in affordable, monsoon-proof building techniques using local materials.',
    domains: ['construction', 'housing', 'materials'],
    engagement: 'paid',
    accepting: true,
  },
  {
    username: 'shalini-verma-mh',
    name: 'Dr. Shalini Verma',
    headline: 'Community mental health — youth',
    bio: 'Builds peer-support and counsellor-referral models for adolescent mental health.',
    domains: ['mental-health', 'counselling', 'youth'],
    engagement: 'pro_bono',
    accepting: true,
  },
  {
    username: 'george-marine',
    name: 'George Thomas',
    headline: 'Coastal & marine conservation',
    bio: 'Runs beach-cleanup systems and marine-plastic audits along the Kerala coast.',
    domains: ['marine', 'coastal', 'plastics'],
    engagement: 'advisory',
    accepting: true,
  },
];

type Stage = 'idea' | 'pilot' | 'scaling' | 'established';
type Innovator = {
  username: string;
  name: string;
  venture: string;
  headline: string;
  bio: string;
  sectors: string[];
  stage: Stage;
  website: string;
  founded: number;
};

const INNOVATORS: Innovator[] = [
  {
    username: 'nisha-aquasure',
    name: 'Nisha Rao',
    venture: 'AquaSure',
    headline: 'Affordable, field-ready water-quality testing',
    bio: 'Handheld kits and a committee app that let local groups test and log drinking-water safety.',
    sectors: ['water', 'iot'],
    stage: 'established',
    website: 'https://aquasure.example.in',
    founded: 2018,
  },
  {
    username: 'tarun-greencycle',
    name: 'Tarun Shah',
    venture: 'GreenCycle',
    headline: 'Compact waste-to-compost units for neighbourhoods',
    bio: 'Aerobic composters sized for a ward, with a buy-back model for the finished compost.',
    sectors: ['waste', 'hardware'],
    stage: 'scaling',
    website: 'https://greencycle.example.in',
    founded: 2020,
  },
  {
    username: 'divya-solarleaf',
    name: 'Divya Krishnan',
    venture: 'SolarLeaf',
    headline: 'Plug-and-play rooftop solar for community buildings',
    bio: 'Pre-engineered solar kits for schools, clinics and panchayat halls with simple financing.',
    sectors: ['solar', 'energy'],
    stage: 'scaling',
    website: 'https://solarleaf.example.in',
    founded: 2019,
  },
  {
    username: 'mohit-saniflow',
    name: 'Mohit Agarwal',
    venture: 'SaniFlow',
    headline: 'Low-water community toilets',
    bio: 'Toilets that cut water use and odour, designed for high-footfall public locations.',
    sectors: ['sanitation', 'hardware'],
    stage: 'pilot',
    website: 'https://saniflow.example.in',
    founded: 2022,
  },
  {
    username: 'reshma-edubridge',
    name: 'Reshma Pillai',
    venture: 'EduBridge',
    headline: 'Offline-first learning tablets',
    bio: 'Rugged tablets pre-loaded with curriculum-aligned content for low-connectivity areas.',
    sectors: ['edtech', 'education'],
    stage: 'scaling',
    website: 'https://edubridge.example.in',
    founded: 2019,
  },
  {
    username: 'sanjay-agrosense',
    name: 'Sanjay Mishra',
    venture: 'AgroSense',
    headline: 'Soil-moisture sensors for smallholders',
    bio: 'Low-cost sensors and SMS advisories that help farmers irrigate only when needed.',
    sectors: ['agritech', 'iot'],
    stage: 'pilot',
    website: 'https://agrosense.example.in',
    founded: 2021,
  },
  {
    username: 'ananya-civicmap',
    name: 'Ananya Das',
    venture: 'CivicMap',
    headline: 'Citizen issue-reporting platform',
    bio: 'A WhatsApp-first reporting tool that routes civic complaints to the right local body.',
    sectors: ['civictech', 'data'],
    stage: 'scaling',
    website: 'https://civicmap.example.in',
    founded: 2020,
  },
  {
    username: 'vivek-coolroof',
    name: 'Vivek Raman',
    venture: 'CoolRoof',
    headline: 'Reflective coatings that cut indoor heat',
    bio: 'Affordable lime/acrylic roof coatings that reduce indoor temperature in dense settlements.',
    sectors: ['climate', 'materials'],
    stage: 'established',
    website: 'https://coolroof.example.in',
    founded: 2017,
  },
  {
    username: 'zoya-healthkiosk',
    name: 'Zoya Khan',
    venture: 'HealthKiosk',
    headline: 'Staffed tele-health kiosks',
    bio: 'Kiosks that connect villages to doctors with basic diagnostics and an operator.',
    sectors: ['healthtech', 'telemedicine'],
    stage: 'pilot',
    website: 'https://healthkiosk.example.in',
    founded: 2022,
  },
  {
    username: 'harish-biowatt',
    name: 'Harish Nair',
    venture: 'BioWatt',
    headline: 'Community biogas from food & market waste',
    bio: 'Pre-fab biogas digesters that turn canteen and market waste into cooking gas.',
    sectors: ['energy', 'waste'],
    stage: 'pilot',
    website: 'https://biowatt.example.in',
    founded: 2021,
  },
  {
    username: 'pooja-sakhicare',
    name: 'Pooja Sharma',
    venture: 'SakhiCare',
    headline: 'Affordable menstrual products & disposal',
    bio: 'Low-cost pads plus a school disposal model run by women’s self-help groups.',
    sectors: ['health', 'gender'],
    stage: 'scaling',
    website: 'https://sakhicare.example.in',
    founded: 2019,
  },
  {
    username: 'raj-urbangrow',
    name: 'Raj Patel',
    venture: 'UrbanGrow',
    headline: 'Rooftop aquaponics kits',
    bio: 'Modular aquaponics kits that let communities grow vegetables and fish on rooftops.',
    sectors: ['foodtech', 'urban-farming'],
    stage: 'idea',
    website: 'https://urbangrow.example.in',
    founded: 2024,
  },
  {
    username: 'leela-reweave',
    name: 'Leela Menon',
    venture: 'ReWeave',
    headline: 'Textile-waste upcycling',
    bio: 'Turns tailor and market cloth waste into saleable products, employing local women.',
    sectors: ['circular', 'livelihoods'],
    stage: 'pilot',
    website: 'https://reweave.example.in',
    founded: 2022,
  },
  {
    username: 'faisal-airwatch',
    name: 'Faisal Ahmed',
    venture: 'AirWatch',
    headline: 'Low-cost air-quality monitors',
    bio: 'Affordable monitors and a public dashboard so neighbourhoods can act on air quality.',
    sectors: ['climate', 'iot'],
    stage: 'scaling',
    website: 'https://airwatch.example.in',
    founded: 2020,
  },
  {
    username: 'gauri-enablekit',
    name: 'Gauri Deshpande',
    venture: 'EnableKit',
    headline: 'Low-cost assistive devices',
    bio: 'Locally manufactured mobility and daily-living aids for persons with disabilities.',
    sectors: ['accessibility', 'hardware'],
    stage: 'pilot',
    website: 'https://enablekit.example.in',
    founded: 2022,
  },
];

// Position is derived from the canonical outline, never hand-listed — the old
// hardcoded map silently renumbered live rows the moment a section was inserted
// mid-outline, which P4.17 did. @sevapremi/validators is a shared package, not
// an app-layer one; this file already sits alongside seeds that import from it.
const SECTION_POSITIONS: Record<string, number> = Object.fromEntries(
  BLUEPRINT_OUTLINE.map((s, i) => [s.key, i]),
);

type Blueprint = {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  /** One orienting line rendered above the numbered steps. */
  stepsIntro: string;
  steps: string[];
  domains: string[];
  materials: string[];
  durationDays: number;
  costMin: number;
  costMax: number;
  volunteers: number;
  verified: boolean;
  /** Deep-content blueprints: section_key → markdown body (free prose sections). */
  sections?: Record<string, string>;
};

export const BLUEPRINTS: Blueprint[] = [
  {
    slug: 'community-water-atm',
    title: 'Community Water ATM',
    tagline: 'Safe drinking water at ₹5 a can, run by a local water committee',
    summary:
      'A Water ATM is a small purification kiosk — typically 500 to 1,000 litres an hour — owned by the community it serves. A 5–7 member water committee sets an affordable per-can tariff, employs a local operator, publishes water-test results every month, and banks the surplus for filter changes and repairs. This blueprint covers siting, procurement, tariff-setting and the operating routine that keeps the kiosk running long after the inauguration.',
    stepsIntro: 'From first committee meeting to a self-funding kiosk in about 45 days:',
    steps: [
      'Form a 5–7 member water committee — use the Gram Panchayat’s VWSC where one exists — open a dedicated bank account and agree a one-page charter covering tariff, operator pay and a maintenance reserve.',
      'Survey 150–300 households on their current sources, monthly water spend and willingness to pay. This confirms real demand and anchors the tariff.',
      'Pick a site with reliable power, a raw-water source and drainage for reject water. Get written permission from the panchayat or ULB before any civil work.',
      'Procure a 500–1,000 LPH RO+UV unit with a coin/UPI dispenser on a supply-install-maintain contract. Insist on a 3-year AMC with a named local service engineer.',
      'Set the tariff with the committee — ₹5 per 20-litre can is a common benchmark — and route reject water to washing points, cattle troughs or a recharge pit, never the drain.',
      'Train two local operators on daily cleaning, TDS checks and a fault log. Test water monthly with a field kit and display results on the kiosk notice board.',
      'Review accounts in the committee every month. Transfer a fixed amount to the filter-and-membrane reserve before any other spending, and publish a one-page statement each year.',
    ],
    domains: ['water', 'sanitation'],
    materials: [
      '500–1,000 LPH RO+UV purification unit',
      'Coin/UPI-enabled dispensing unit',
      'Raw and treated water storage tanks',
      'Field water-testing kit (TDS + bacteriological)',
      'Kiosk shed with power connection',
    ],
    durationDays: 45,
    costMin: 120000,
    costMax: 350000,
    volunteers: 7,
    verified: true,
    sections: {
      'problem-understanding': `Households beyond piped supply drink whatever they can get: tankers of unknown origin, or borewell water whose TDS and hardness drift far past the 500 mg/L that the IS 10500 drinking-water standard treats as acceptable. A family buying two commercial cans a day spends ₹300–600 a month; the poorest skip the cans and carry the health cost instead — diarrhoeal spikes after every monsoon, and fluorosis or kidney strain where groundwater is contaminated.

- Typical triggers: a borewell turning brackish, a tanker price hike, a post-monsoon illness cluster
- Root causes: distance from municipal treatment, over-drafted aquifers, and no local institution that owns day-to-day O&M
- Most affected: daily-wage families, and the women and children who queue, carry and ration the water`,
      'vision-and-goals': `Every household within walking distance of the kiosk can buy safe water at a price a daily-wage family can afford — and the kiosk pays for its own upkeep, so safety does not depend on a donor returning.

Year-one goals for a typical installation:

- 200+ households buying regularly (track can-sales, not signatures)
- Every monthly test within IS 10500 limits, results displayed at the kiosk
- Operating costs fully covered by tariff income from month 6
- A repair reserve of at least ₹40,000 by month 12, before any surplus is spent elsewhere`,
      'solution-design': `Piped 24×7 supply is the state’s job and moves at the state’s pace; household RO units are costly, waste more water, and die quietly. A committee-run kiosk sits in the workable middle: one well-maintained plant, walking-distance access, and a tariff low enough to beat the tanker.

Four design choices do most of the work:

- **Committee ownership** — a named president, treasurer and operator, not a vague "community"
- **Coin/UPI dispensing** — removes cash leakage and makes accounts auditable in one screen
- **Published testing** — a monthly field-kit test on the notice board converts sceptics faster than any campaign
- **Reject-water reuse** — RO recovery is rarely above 50–60%, so the reject stream is piped to washing, cattle or recharge, never wasted`,
      'theory-of-change': `- **Inputs** — capex for plant and shed, a trained committee, two paid operators, a tariff
- **Activities** — daily dispensing and cleaning, monthly testing and account review, an annual public statement
- **Outputs** — litres of tested water sold, households served, uptime, reserve balance
- **Outcomes** — households shift from tankers and raw borewells; monthly water spend drops; waterborne illness declines
- **Impact** — the locality runs a piece of its own infrastructure, and the committee habit (elect, account, publish) carries into the next project

The chain breaks most often at O&M — which is why the tariff, the reserve and the AMC are non-negotiable parts of the design, not afterthoughts.`,
      beneficiaries: `- **Primary** — the 150–300 households in the kiosk’s walking radius without a safe, affordable source; within them, the women who manage water and the under-fives who carry the highest illness burden
- **Secondary** — a nearby school or anganwadi supplied at a concessional rate; two local operators earning a steady wage; households that keep their borewell for washing and stop over-drawing it for drinking

Participation is shaped early: the demand survey doubles as the first conversation, committee seats are filled at an open meeting (aim for at least half women — they are the daily users), and the tariff is voted on, not announced.`,
      'roles-and-team': `- **Committee president** — chairs the monthly review, signs with the treasurer, is the public face
- **Treasurer** — banks collections, maintains the reserve, presents the one-page monthly account
- **Operators (2, paid)** — daily open/close, cleaning, coin/UPI reconciliation, fault log
- **Water-quality volunteer** — runs the monthly field-kit test, posts results, escalates failures the same day
- **Technical buddy** — a local plumber/electrician on call, paid per visit
- **Panchayat/ULB liaison** — keeps the site permission, power and any subsidy paperwork moving
- **Action Circle lead** — convenes everyone, tracks milestones on SevaPremi, and hands over fully once the committee runs itself`,
      funding: `Capex lands between ₹1.2 lakh (600 LPH plant in an existing shed) and ₹3.5 lakh (1,000 LPH with new shed and storage). Blend three or four sources rather than waiting for one big cheque:

- **Panchayat/ULB funds** — Finance-Commission tied grants for water and sanitation are the natural first ask
- **CSR** — safe drinking water is a Schedule VII category most corporate foundations already fund
- **MP/MLA local-area funds** — well suited to one-time plant purchase
- **Community contribution** — aim for 10–20% of capex; money on the table is what makes it "ours"

Opex needs no donor at all. A worked example: 150 cans/day × ₹5 = ₹22,500/month against an operator at ₹9–12,000, power at ₹3–4,000 and an AMC provision of ₹4,000 — leaving a real monthly surplus for the reserve.`,
      'risks-and-mitigations': `- **Reserve never builds, plant dies at first membrane failure** → transfer a fixed amount to the reserve every month *before* any other spending; treat it like rent
- **Cash leakage / committee capture** → coin-UPI dispensing, two signatories, and the monthly account on the notice board where every buyer can read it
- **"Water should be free" pushback** → keep the tariff visibly below tanker and shop prices, and publish the cost sheet; people pay for fairness they can verify
- **Reject water criticised as waste** → plumb reuse on day one and label the line so visitors see it
- **Source runs dry in peak summer** → pair with the Borewell Recharge Shafts blueprint; agree a rationed schedule with the panchayat rather than shutting quietly
- **Vandalism or theft** → operator-attended hours, a lockable shed, and panchayat backing beat CCTV on cost every time`,
      milestones: `1. **Weeks 1–2** — committee formed at an open meeting, bank account opened, charter signed
2. **Weeks 3–4** — household survey done, site fixed with written permission, tariff drafted
3. **Weeks 5–7** — plant procured and installed, operators trained, reject-water line plumbed
4. **Week 8** — public launch with a water-safety day; first test result on the board
5. **Month 3** — first quarterly account review; adjust operator hours to real demand
6. **Month 6** — O&M breakeven checked honestly; course-correct tariff or hours if short
7. **Month 12** — reserve at target, annual statement published, committee decides on a second kiosk or hands this one fully to routine`,
    },
  },
  {
    slug: 'ward-waste-segregation',
    title: 'Ward-Level Waste Segregation',
    tagline: 'Door-to-door wet/dry collection that actually sticks after week three',
    summary:
      'Segregation drives fail when the awareness week ends and the mixed-waste truck returns. This blueprint sets up the whole chain for one ward: two-bin households, a trained collection crew on alternating wet/dry routes, a tie-up with a dry-waste recycler and a composting destination for the wet stream — with door-step follow-up until the habit holds.',
    stepsIntro: 'Roughly 60 days from mapping to a stable two-stream routine:',
    steps: [
      'Map the ward: households, shops, current collection timings and the black spots where waste piles up. Meet the sanitary inspector and ward councillor early — you need the ULB’s truck schedule to change, not just minds.',
      'Fix the downstream first: sign up a dry-waste aggregator or kabadiwala network and a composting site (park corner, GreenCycle-type unit, or the ULB’s wet-waste facility) before asking anyone to segregate.',
      'Run a two-week door-to-door drive with demo two-bin kits — RWA volunteers, SHG members and school eco-clubs make the best explainers. Skip banners; door conversations work.',
      'Train the collection crew on what counts as wet, dry and reject, with gloves, pickers and a route chart. Agree alternating wet/dry days or a two-compartment cart.',
      'Go live one lane at a time. Volunteers walk with the crew for the first two weeks and politely hand mixed bags back — the single most effective habit-setter.',
      'Publish a monthly scorecard per lane (percentage of households segregating, kilos of dry waste sold, compost produced) and celebrate the best lane at the ward meeting.',
    ],
    domains: ['waste', 'recycling'],
    materials: [
      'Two-bin household kits (subsidised)',
      'Collection cart or e-rickshaw with compartments',
      'Crew safety gear (gloves, boots, pickers)',
      'Lane-wise route and scorecard charts',
    ],
    durationDays: 60,
    costMin: 80000,
    costMax: 220000,
    volunteers: 12,
    verified: true,
  },
  {
    slug: 'school-sanitation-upgrade',
    title: 'School Sanitation Upgrade',
    tagline: 'Working, gender-separate school toilets — and the routine that keeps them working',
    summary:
      'Most school toilets fail on maintenance, not masonry: no water nearby, no cleaner budgeted, no one responsible after the ribbon is cut. This blueprint repairs or builds gender-separate units to Swachh Vidyalaya norms, adds a group handwashing station and menstrual-hygiene disposal, and — the part that lasts — sets up a student WASH cabinet and a School Management Committee budget line for cleaning.',
    stepsIntro: 'A 50-day sprint, ideally timed to finish before an academic term starts:',
    steps: [
      'Audit with the headteacher and School Management Committee: seats per enrolment against Swachh Vidyalaya norms, water availability at each block, doors, locks, light and drainage. Photograph everything.',
      'Fix water before masonry — a storage tank and piping to every cistern and tap. A beautiful toilet without water is locked within a month.',
      'Repair or build gender-separate blocks with at least one accessible seat; child-height fixtures in primary sections.',
      'Install a group handwashing station (a multi-tap trough near the midday-meal area) so handwashing before the meal becomes a supervised routine, not a poster.',
      'Equip the girls’ block for menstrual hygiene: covered bins, a disposal route or small incinerator, and a shelf for pads managed by a woman teacher or the local SHG.',
      'Form a student WASH cabinet (8–10 students with badges and a daily checklist) and fix the cleaner’s pay in the SMC budget — composite school grant and panchayat funds both work.',
      'Hand over with a one-page O&M sheet; the SMC reviews the checklist and consumables in its regular monthly meeting.',
    ],
    domains: ['sanitation', 'education'],
    materials: [
      'Toilet repair materials and fixtures',
      'Water storage tank and piping',
      'Group handwashing station (multi-tap)',
      'MHM disposal unit and covered bins',
      'Cleaning kit and consumables stock',
    ],
    durationDays: 50,
    costMin: 150000,
    costMax: 400000,
    volunteers: 8,
    verified: true,
    sections: {
      'problem-understanding': `Walk into a government school mid-morning and check three things: is there water at the toilet block, does the girls’ unit lock from inside, and who cleaned it today? In schools that fail the check, children hold on all day, drink less water on purpose, and — the best-documented cost — adolescent girls start skipping school during periods, then drop out.

- The failure is almost never construction: blocks get built, then fail on water, cleaning and repair within a year or two
- Root causes: no water point at the block, no budgeted cleaner, and no named owner once the contractor leaves
- Most affected: adolescent girls, children with disabilities, and the youngest classes who can’t reach or operate adult fixtures`,
      'vision-and-goals': `Every child in the school uses a clean, safe, working toilet as a matter of routine — and the school can show a visitor the system, not just the building.

Goals for the first year:

- Seats meet Swachh Vidyalaya norms for the enrolment, all functional, girls’ and boys’ blocks fully separate
- Water at every cistern and tap on every school day (tank refill on the daily checklist)
- Handwashing with soap before the midday meal as a supervised whole-school routine
- Cleaner paid every month from a named SMC budget line — no "adjustments"
- Girls’ attendance tracked term-on-term; the gap around menstruation visibly closes`,
      'solution-design': `The design principle is unglamorous: **fix the system around the toilet, not just the toilet.** Money goes first to water, then to repair, then to new construction — in that order.

- **Water first** — a tank and piping cost a fraction of a new block and rescue most "failed" toilets
- **Repair over rebuild** — doors, locks, tiles, pans and light bring a locked block back for ₹20–40,000; new construction is the last resort
- **Child-fit and accessible** — child-height fixtures in primary, at least one seat with rails and ramp
- **MHM handled matter-of-factly** — covered bins, a disposal route, pads available through a woman teacher or SHG
- **Ownership designed in** — a student WASH cabinet does daily checks; the SMC owns the budget line; the head teacher signs the monthly review`,
      'theory-of-change': `- **Inputs** — repair budget, water storage, cleaning staff, a WASH cabinet, SMC commitment
- **Activities** — repair works, daily cleaning to a checklist, supervised handwashing, MHM support
- **Outputs** — functional seats per child, water uptime, cleaning logs, pads dispensed
- **Outcomes** — children use the toilets (watch queue behaviour, not certificates); girls stop skipping days; fewer sick days overall
- **Impact** — attendance and dignity improve together, and the school demonstrates to every parent what maintained public infrastructure looks like

The chain holds only if the cleaner is paid and water flows — which is why both sit inside the SMC’s own budget, not the project’s.`,
      beneficiaries: `- **Primary** — every enrolled child, with the largest gains for adolescent girls (attendance during menstruation) and children with disabilities (an accessible seat where there was none)
- **Secondary** — teachers (especially women staff who currently have no usable facility), the cook staff who gain a handwashing point, and the cleaner earning a formal wage

Participation is built in at three levels: students through the WASH cabinet and eco-period slots, parents through the SMC decisions on budget and cleaner, and the local SHG through the pad supply and disposal arrangement.`,
      'roles-and-team': `- **Headteacher** — signs the monthly review; escalates repairs before they become rebuilds
- **SMC chair** — owns the budget line for cleaning and consumables; presents it in SMC meetings
- **Student WASH cabinet (8–10)** — daily checklist: water, soap, locks, bins; report in morning assembly
- **Cleaner (paid)** — daily routine to the checklist; consumables under their control
- **Woman teacher / SHG anchor** — MHM shelf, bins and the disposal route
- **Mason/plumber on call** — small repairs within a week, before damage compounds
- **Action Circle lead** — runs the audit and works sprint, then steps back to a monthly check-in`,
      funding: `Repair-first budgets land at ₹1.5–2.5 lakh for a typical school; a new block pushes toward ₹4 lakh. Stack the standing sources before seeking donations:

- **Composite school grant** — legitimately usable for sanitation repair and consumables
- **Panchayat / ULB Finance-Commission funds** — tied sanitation share fits this exactly
- **Swachh Bharat (Vidyalaya) channels and district CSR** — most district CSR menus list school WASH
- **Parents and alumni** — small, visible items (mirrors, buckets, plants) that build watchfulness

Recurring costs are deliberately small — cleaner’s wage and consumables — and must live in the SMC’s own budget. If a school cannot name that line, fix the governance before the plumbing.`,
      'risks-and-mitigations': `- **Toilets relocked to "keep them clean" for inspections** → the WASH cabinet’s daily open-check in assembly makes locking visible; the SMC review asks for the log, not a tour
- **Cleaner unpaid after month three** → wage fixed in the SMC budget with a named source before works start; no budget line, no construction
- **Water fails in summer** → size the tank for the driest month; add the school roof to a rainwater-recharge plan where feasible
- **Incinerator misused or feared** → prefer covered-bin collection with a disposal tie-up unless staff are properly trained; either way, a woman teacher owns the routine
- **Vandalism** — usually boredom, not malice → student ownership through the cabinet plus quick repair of the first broken latch
- **Works drag into term time** → schedule civil work in vacations; a half-done block in session is worse than none`,
      milestones: `1. **Week 1** — joint audit with SMC and headteacher; photo baseline; norms gap counted
2. **Week 2** — costed plan approved in an SMC meeting with the cleaner budget line named
3. **Weeks 3–6** — water works, then repairs, then any new construction; MHM setup in parallel
4. **Week 7** — WASH cabinet formed and trained; handwashing routine starts before the midday meal
5. **Week 8 / term start** — full handover with O&M sheet; first assembly report by the cabinet
6. **Month 3** — SMC reviews logs, consumables and wage payment; snag-list repairs closed
7. **End of term** — girls’ attendance compared term-on-term; results shared with parents at the SMC open meeting`,
    },
  },
  {
    slug: 'lake-rejuvenation',
    title: 'Urban Lake Rejuvenation',
    tagline: 'Stop the sewage, move the silt, and leave behind a lake-watch group',
    summary:
      'A neglected lake dies from the inlets in: sewage, silt and dumped waste arrive faster than any one-time cleanup can remove them. This blueprint sequences a citizen-led revival with the ULB — map and fix the inlets, desilt with proper approvals, replant the edges with natives — and institutionalises a lake-watch group so the water body has a constituency long after the excavators leave.',
    stepsIntro: 'A 4-month arc for a small urban lake, timed to finish before the monsoon:',
    steps: [
      'Baseline the lake: walk the full boundary, map every inlet and outfall, encroachments, dumping points and seasonal spread (old satellite imagery helps). Test water at 3–4 points.',
      'Form the lake-watch group — residents, anglers, morning walkers, a school eco-club — and get the custodian body (ULB, revenue or irrigation department) to sign a simple MoU: citizens monitor and maintain edges; the authority owns structural works.',
      'Stop the solid waste first: fence or plant the dumping points, move the offending bins, and run two visible cleanup drives to reset the norm.',
      'Tackle sewage inlets with the ULB’s engineers — screens and silt traps as interim measures, diversion into the sewer network as the permanent fix. This is the make-or-break step; without it, skip desilting.',
      'Desilt in the dry months with written approvals — silt quantity, disposal sites and bund protection agreed in advance. Farmers often take tested silt for fields, halving disposal cost.',
      'Replant the water edge and bund with native and wetland species (no ornamental exotics); mark a no-mow reed zone that does the daily filtration work.',
      'Set the watch calendar: monthly water tests and bird counts, a WhatsApp report line for dumping, and a pre-monsoon inlet-screen cleaning that the group owns permanently.',
    ],
    domains: ['water', 'environment'],
    materials: [
      'Desilting machinery (hired, with approvals)',
      'Inlet screens and silt traps',
      'Native and wetland saplings',
      'Water-testing kits',
      'Boundary signage and fencing for dump points',
    ],
    durationDays: 120,
    costMin: 300000,
    costMax: 1500000,
    volunteers: 25,
    verified: true,
    sections: {
      'problem-understanding': `Urban lakes die in a predictable order: first the dumping (construction debris, garden waste, garbage), then the sewage connections nobody admits to, then the silt that turns a waterbody into a seasonal puddle — and finally the encroachment that finishes it. By the time residents organise, the lake is a mosquito complaint rather than an asset.

- Symptoms are visible in one walk: grey inlet water, floating waste at two or three corners, a shrinking monsoon spread
- Root causes: unsewered fringe settlements and storm drains carrying sewage, no custodian department treating the lake as live infrastructure, and no residents’ body with standing
- Most affected: fringe households (flooding and mosquitoes), groundwater users around the lake (falling recharge), and everyone who lost the one open ground and cool evening spot in the area`,
      'vision-and-goals': `The lake holds water through the year, receives no untreated sewage, and has a named group of residents with the standing — and the calendar — to keep it that way.

Goals for the first cycle (12–18 months):

- Every sewage inlet screened or diverted, verified by monthly tests trending toward bathing-quality standards
- One properly approved desilting completed in the dry season; monsoon spread visibly larger the following year
- Dumping points reduced to zero on the monthly walk audit
- Edge planted with natives and a reed zone established
- A lake-watch group of 15+ members running tests, counts and the pre-monsoon cleaning without external prompting`,
      'solution-design': `The design rule that separates lasting revivals from photo-op cleanups: **sequence by inflow, not by visibility.** Cleanup drives feel good, but if sewage still enters, the lake is dirty again in a fortnight.

- **Inlets before everything** — screens and traps now, diversion works with the ULB as the permanent fix; desilting waits until inflows are honest
- **Approvals in writing** — desilting quantities, silt disposal and bund protection agreed with the custodian department; unauthorised earthwork can legally undo the whole effort
- **Natives over ornament** — reed beds and native edge species filter and hold the bund; lawns and exotics add cost and do nothing
- **A constituency, not a project** — the lake-watch group with an MoU gives the lake a voice inside the system, which is what actually deters the next encroachment`,
      'theory-of-change': `- **Inputs** — a mapped baseline, an MoU with the custodian body, works budget, a volunteer group
- **Activities** — inlet screening and diversion, approved desilting, native planting, monthly monitoring
- **Outputs** — inlets treated, cubic metres desilted, saplings surviving, tests logged
- **Outcomes** — water quality trends up, monsoon holding rises, birds and fish return, dumping stops being normal
- **Impact** — groundwater around the lake recharges, the microclimate cools, and the neighbourhood regains a commons — with an institution attached to defend it

The chain breaks if citizen energy is spent on cleanups while inflows continue; this blueprint spends citizen energy on *pressure and monitoring*, and machine budget on the inflows.`,
      beneficiaries: `- **Primary** — households in the lake’s immediate catchment: fewer mosquitoes and floods, recharged borewells, a usable waterfront
- **Secondary** — the wider ward (heat and recreation), schools that gain a living ecology lab, birders and walkers, and downstream users spared the overflow of a dead lake

Participation is deliberately broad: morning walkers make the best daily sentinels, anglers know the inlets better than any survey, school eco-clubs own the bird count, and fringe settlements — often blamed for the lake’s state — are recruited as paid desilting labour and bund caretakers rather than treated as the problem.`,
      'roles-and-team': `- **Lake-watch convener** — chairs the monthly walk audit, holds the MoU relationship with the ULB
- **Technical anchor** — a hydrogeologist or civil engineer (even retired) who reads the desilting and diversion plans before anyone signs
- **Monitoring pair** — runs monthly water tests and the dumping report line
- **Ecology volunteer** — native species selection, planting days, the bird/fish log
- **ULB/custodian liaison** — the assistant engineer or ward officer who owns structural works
- **Cleanup captains (4–6)** — marshal drives and the pre-monsoon screen cleaning
- **Action Circle lead** — sequences the whole arc and keeps the works honest against the baseline map`,
      funding: `Citizen-side costs are modest (₹3–6 lakh: screens, planting, testing, signage); desilting and diversion are lakhs-to-crores and belong on government budgets. The blueprint’s funding job is mostly *unlocking*:

- **ULB / smart-city / AMRUT-type works budgets** — diversion and desilting; the baseline map and MoU are what move a lake up the priority list
- **MP/MLA local-area funds** — screens, fencing, signage — visible, one-time, popular
- **CSR** — planting, testing kits and the watch group’s running costs; environment is a standard Schedule VII head
- **Community** — small monthly contributions for test kits and tools; keeps ownership real

Never accept private money for earthwork without the custodian’s written approval — it puts the whole revival on the wrong side of the law.`,
      'risks-and-mitigations': `- **Desilting without approvals invites legal stop-work** → nothing moves earth until quantities, disposal and bund protection are signed off by the custodian department
- **Sewage returns after the photos** → monthly tests published; the MoU names the ULB engineer responsible; escalate with data, not adjectives
- **Encroachment during the quiet phase** → boundary walked and photographed monthly; early markers (planting, signage) establish visible custody
- **Cleanup fatigue** → cap drives at two; move volunteer energy to monitoring, which is lighter and higher-leverage
- **Silt dumped badly, killing the bund or a field** → test silt first, agree destinations in writing, farmers collect from a marked point
- **Group collapses after the visible win** → the pre-monsoon calendar, a WhatsApp report line and school involvement give the group a standing rhythm that outlasts founders`,
      milestones: `1. **Month 1** — boundary walk, inlet map, water baseline, lake-watch group formed
2. **Month 1–2** — MoU signed with the custodian body; dumping points fenced or planted
3. **Month 2–3** — inlet screens and traps installed; diversion works scoped with ULB engineers
4. **Dry months** — approved desilting executed; silt moved to agreed destinations
5. **Pre-monsoon** — edge and bund planted with natives; reed zone marked; screens cleaned
6. **First monsoon** — holding and spread photographed against baseline; results published
7. **Month 12+** — monthly tests and counts running on calendar; second-year works list handed to the ULB with data attached`,
    },
  },
  {
    slug: 'rooftop-solar-commons',
    title: 'Rooftop Solar for Community Buildings',
    tagline: 'Solarise the school or panchayat hall and put the bill savings to work',
    summary:
      'Community buildings pay electricity bills out of budgets that could fund services instead. A rooftop system on a school, clinic or panchayat hall — sized from the actual load, financed through a grant or CSR, and commissioned with net metering — typically pays itself back in 4–6 years and frees the savings for the building’s real purpose.',
    stepsIntro: 'Around 40 days from load survey to a generating, net-metered roof:',
    steps: [
      'Pick a building with high daytime use, a sound south-ish facing roof and its own metered connection — schools and PHCs fit best.',
      'Collect 12 months of electricity bills and get a load assessment; size the system to daytime consumption rather than roof area bravado.',
      'Take three quotes from empanelled vendors covering panels, inverter, structure, net-metering liaison and a 5-year O&M contract — the O&M line is the one to negotiate hardest.',
      'Arrange financing: state rooftop-solar subsidies where applicable, CSR for public institutions, or panchayat funds; agree in writing where the bill savings will be redirected.',
      'Install, commission and complete net-metering paperwork with the discom; label an owner for monthly generation readings.',
      'Publish a simple generation-vs-bill board in the building and review annually — visible savings are what make the second and third roofs easy.',
    ],
    domains: ['energy', 'solar'],
    materials: [
      'Solar panels and inverter (sized to load)',
      'Mounting structure and cabling',
      'Net-metering application and meter',
      '5-year O&M contract',
    ],
    durationDays: 40,
    costMin: 200000,
    costMax: 800000,
    volunteers: 5,
    verified: true,
  },
  {
    slug: 'composting-cooperative',
    title: 'Neighbourhood Composting Cooperative',
    tagline: 'An SHG turns the ward’s wet waste into compost with a real buyer list',
    summary:
      'Wet waste is half the ward’s garbage problem and all of its smell. A women’s self-help group running drum or bay composting can absorb a few hundred households’ kitchen waste and sell finished compost to nurseries, terrace gardeners and farms — if the collection is segregated and the sales channel is set up before the first drum fills.',
    stepsIntro: 'About 45 days to first collection; 90 to first compost sale:',
    steps: [
      'Confirm the input: at least 100–200 households already segregating (pair with the Ward Waste Segregation blueprint if not) and a collection point the ULB accepts.',
      'Choose the method for the space you have — drums or aerobic bays for lanes and parks, a GreenCycle-type unit where land is tight.',
      'Train the SHG on carbon-nitrogen balance, moisture, turning schedules and what spoils a batch; visit one working site together — it teaches more than any manual.',
      'Start intake with a strict gate: segregated wet waste only, weighed and logged, mixed loads politely refused.',
      'Cure, sieve and bag with honest labelling (input source, curing time); get one soil-testing report for credibility with bulk buyers.',
      'Line up buyers early — nurseries, terrace-garden groups, apartment landscaping and farms — and price below branded compost while quality builds reputation.',
    ],
    domains: ['waste', 'livelihood'],
    materials: [
      'Composting drums or lined bays',
      'Weighing scale, sieves and bags',
      'Turning tools and gloves',
      'Moisture and temperature probe',
    ],
    durationDays: 45,
    costMin: 40000,
    costMax: 120000,
    volunteers: 6,
    verified: false,
  },
  {
    slug: 'streetlight-solarization',
    title: 'Streetlight Solarisation',
    tagline: 'All-in-one solar lights for the stretches the grid keeps failing',
    summary:
      'Dark stretches concentrate everything a locality fears at night — and waiting for grid repairs can take seasons. All-in-one solar streetlights (panel, battery and LED in one unit) install in an afternoon per pole and remove the electricity bill entirely. This blueprint prioritises by safety complaints, not geometry, and sets up the fault-reporting line that keeps them burning.',
    stepsIntro: 'A 30-day sprint from dark-spot map to lit stretches:',
    steps: [
      'Map dark spots by walking at night with residents — women’s groups and late-shift workers know the priority stretches better than any consultant.',
      'Rank by risk: school and bus-stop approaches, toilet routes, and lanes with repeated harassment or snake/dog incidents first.',
      'Choose all-in-one units with lithium batteries, motion-dim profiles and a named 3-year warranty; insist on a local service contact, not a helpline.',
      'Confirm pole ownership with the ULB or panchayat and get written permission where new poles are needed.',
      'Install with a volunteer crew and the vendor’s technician; log each unit’s location and warranty in a shared sheet.',
      'Publicise one WhatsApp number for fault reports and review the log monthly — a dead light reported in a day is a warranty claim, not a return to darkness.',
    ],
    domains: ['energy', 'safety'],
    materials: [
      'All-in-one solar streetlights (20–30W typical)',
      'Poles and mounting brackets where absent',
      'Installation tools and ladder access',
    ],
    durationDays: 30,
    costMin: 60000,
    costMax: 250000,
    volunteers: 6,
    verified: false,
  },
  {
    slug: 'rainwater-harvesting-cluster',
    title: 'Rainwater Harvesting Cluster',
    tagline: 'One aquifer, many rooftops — recharge that moves the borewell needle',
    summary:
      'A single building’s rainwater harvesting is good manners; a cluster’s is hydrology. When 8–15 buildings on the same aquifer connect their rooftops to recharge pits and defunct borewells before the monsoon, summer borewell levels respond measurably. A 100 m² roof in an 800 mm rainfall city can send roughly 60,000 litres a year into the ground — this blueprint coordinates the cluster so it lands in the right place.',
    stepsIntro: 'Time the 45-day build to finish before the first monsoon burst:',
    steps: [
      'Map the cluster: roof areas, existing borewells (live, dying and defunct), current RWH structures and where stormwater exits. A defunct borewell is a ready-made recharge shaft — list every one.',
      'Get a design walk-through from a hydrogeologist or an experienced RWH plumber: filter type, pit sizing and which roofs feed which structure. One good design day prevents lakhs of bad concrete.',
      'Sign up buildings with a per-building commitment (money and a named caretaker) before procurement — free riders are decided here, not later.',
      'Pool procurement of gutters, pipes, filters and media; cluster-scale buying typically saves 20–30% and gets one crew doing all installs consistently.',
      'Install building by building: first-flush diverters, silt traps and filters on every line — never let the first dirty rain into the aquifer.',
      'Measure and publish: static water level in 3–4 reference borewells before the monsoon and after; the October reading is what recruits next year’s buildings.',
      'Set the maintenance rhythm: filter and silt-trap cleaning after every major spell, plus one pre-monsoon service day for the whole cluster.',
    ],
    domains: ['water', 'groundwater'],
    materials: [
      'Gutters, downpipes and PVC lines',
      'First-flush diverters and filter units',
      'Recharge-pit media (boulder, gravel, sand)',
      'Defunct-borewell recharge fittings',
      'Water-level measurement tape',
    ],
    durationDays: 45,
    costMin: 90000,
    costMax: 300000,
    volunteers: 10,
    verified: true,
    sections: {
      'problem-understanding': `Borewells across the cluster tell the same story: drilled at 200 feet a decade ago, deepened twice since, and still gasping by April. Each building fights the decline alone — a new borewell here, a tanker contract there — while the shared aquifer under all of them keeps falling, because extraction is collective but recharge has been left to rain that mostly runs off paved ground into the storm drain.

- Symptoms: pump lowering every few years, tanker spend climbing each summer, wells that recover slowly overnight
- Root causes: paved catchments shedding rain, individual (not aquifer-level) thinking, and defunct borewells sitting unused as ready recharge shafts
- Most affected: ground-floor and low-pressure households, buildings without sumps, and everyone paying the summer tanker premium`,
      'vision-and-goals': `The cluster treats its aquifer like a shared bank account: every substantial roof deposits the monsoon, and the buildings can read the balance in their own borewells.

First-cycle goals:

- Every rooftop above ~50 m² in the cluster connected to a recharge structure before the monsoon
- Every defunct borewell in the cluster converted to a recharge shaft with proper filtration
- Static water levels logged monthly in 3–4 reference borewells, published to all residents
- Post-monsoon recovery visibly better than the previous year’s reading, and summer tanker orders down cluster-wide
- A maintenance roster that survives into the second year without the original organisers chasing it`,
      'solution-design': `Two design decisions carry this blueprint. First, **recharge beats storage** for most buildings: pits and shafts cost a fraction of tanks, need no pumps, and benefit the whole aquifer rather than one sump. Second, **the cluster is the unit**, because water tables don’t respect compound walls — ten coordinated roofs achieve what one enthusiastic building cannot.

- Defunct borewells become recharge shafts — the highest-value, lowest-cost structure available, sending water straight to the depleted zone
- Every line carries a first-flush diverter and filter; recharge without filtration just trades a water problem for a contamination problem
- Pooled procurement and one installation crew keep quality consistent and prices 20–30% lower
- A visible measurement ritual (the borewell tape, the shared chart) converts hydrology into a neighbourhood scoreboard`,
      'theory-of-change': `- **Inputs** — roof survey, one professional design pass, per-building commitments, pooled materials
- **Activities** — install diverters/filters/pits, convert defunct borewells, clean filters after big spells, measure monthly
- **Outputs** — connected roof area, structures built, litres routed to ground (estimated from rainfall × area)
- **Outcomes** — post-monsoon static levels rise or hold, summer failures and tanker orders drop
- **Impact** — the cluster’s water security stops depending on deeper drilling, and aquifer-thinking (shared resource, shared upkeep) becomes the norm for the next issue too

The chain’s weak link is maintenance after year one — hence named caretakers per building and a single pre-monsoon service day, rather than a promise that "the association will handle it."`,
      beneficiaries: `- **Primary** — the resident households of participating buildings: steadier borewells, lower tanker bills, less summer anxiety
- **Secondary** — neighbouring plots on the same aquifer (recharge doesn’t stop at the gate), domestic staff who currently haul stored water when pressure fails, and the ULB’s stormwater network which sheds a few peak-flow inches

Participation is per-building by design: each signs a commitment, pays its share and names a caretaker. Tenants count as much as owners — the survey and the October results go to every household, because habit-change (fixing leaks, valuing the aquifer) is part of the return.`,
      'roles-and-team': `- **Cluster coordinator** — holds the map, the money trail and the installation schedule
- **Technical anchor** — hydrogeologist or senior RWH plumber; signs off pit sizing and borewell conversions
- **Per-building caretakers** — one named person per building for filter cleaning and drain checks
- **Measurement volunteer** — monthly water-level readings, keeps the shared chart honest
- **Procurement lead** — pooled buying, vendor management, warranty file
- **Installation crew** — one hired team across all buildings for consistency
- **Action Circle lead** — sequences commitments → procurement → installs → measurement, and publishes the October result`,
      funding: `Costs are naturally per-building — typically ₹15,000–₹40,000 each depending on roof size and structure type — so the funding model is self-funding with sweeteners:

- **Per-building contribution** — the core; collected against a written commitment before procurement
- **Property-tax rebates** — several ULBs offer RWH rebates; the coordinator files paperwork for everyone at once
- **Pooled savings** — cluster procurement discount effectively funds the shared items (measurement tape, service day, signage)
- **CSR or ward funds** — occasionally available for the shared civil work or a demonstration building; useful, never load-bearing

Keep the money mechanics boring and visible: one account or one tracked ledger, per-building invoices, and the full costing published to every participant.`,
      'risks-and-mitigations': `- **Unfiltered water contaminating the aquifer** → first-flush diverters and filters on every single line; no shortcuts on the one rule that can cause real harm
- **Clogged filters by August** → caretaker-per-building plus cleaning after every major spell; a clogged filter is a wasted monsoon
- **Free riders soaking up the benefit** → benefits are genuinely shared (that’s hydrology), but costs are committed per building *before* procurement; late joiners pay the standard share, not a discount
- **Bad DIY design (recharge pit as soak pit for greywater)** → the technical anchor signs every structure; greywater is a different blueprint
- **Enthusiasm dies after year one** → the pre-monsoon service day and the published October reading create an annual rhythm with a visible payoff
- **Monsoon failure year makes results ambiguous** → always report rainfall alongside levels; compare recovery *rate*, not raw numbers`,
      milestones: `1. **Weeks 1–2** — cluster map (roofs, borewells, defunct wells), reference borewells chosen, baseline levels logged
2. **Week 3** — design day with the technical anchor; per-structure plan and costing circulated
3. **Week 4** — per-building commitments signed and money collected; procurement placed
4. **Weeks 5–7** — installation building by building; every line gets first-flush + filter
5. **Pre-monsoon week** — service walk-through of every structure; caretakers briefed
6. **Monsoon** — post-spell filter cleaning; incident log kept
7. **October** — post-monsoon readings published against baseline; recruitment of next-ring buildings starts with the chart, not a speech`,
    },
  },
  {
    slug: 'public-toilet-caretaker',
    title: 'Public Toilet Caretaker Model',
    tagline: 'A paid caretaker, a fair user fee, and a toilet people stop avoiding',
    summary:
      'Public toilets don’t fail from use; they fail from unowned maintenance. The caretaker model repairs a facility to a usable baseline, then puts a paid caretaker on duty with a small user fee (₹2–5 is standard) and ad-panel income to cover wages and consumables. With a ULB MoU and a published monthly cleanliness score, the toilet becomes infrastructure with a face — and a budget.',
    stepsIntro: 'About 35 days from MoU to a scored, self-funding facility:',
    steps: [
      'Pick a facility with real footfall (market, bus stand, park) and sign a simple MoU with the ULB or market association covering fee rights, ad rights and who owns major repairs.',
      'Do the baseline repair honestly: water supply, doors and latches, lighting, ventilation and a septic desludge. Users return only when the first visit surprises them.',
      'Hire the caretaker — a resident couple works well for gender coverage — with written duties, hours and pay, plus a small commission above a fee-collection threshold.',
      'Set fees people accept: ₹2–5 per use, urinals free, monthly passes for vendors and auto drivers. Display the rates and the caretaker’s name on a board outside.',
      'Stock the consumables kit (phenyl, brushes, soap, bulbs) with a locked cupboard and a simple usage log; tie ad-panel income to the consumables budget.',
      'Publish a monthly cleanliness score from unannounced checks by two rotating auditors, and review accounts quarterly with the ULB or association.',
    ],
    domains: ['sanitation'],
    materials: [
      'Repair materials (doors, plumbing, lighting)',
      'Septic desludging service',
      'Consumables kit and locked storage',
      'Fee and duty display boards',
      'Ad panels (frames and printing)',
    ],
    durationDays: 35,
    costMin: 70000,
    costMax: 200000,
    volunteers: 4,
    verified: false,
    sections: {
      'problem-understanding': `Everyone in a market area knows exactly where the public toilet is — and avoids it. Broken latches, no water, no light, and the smell that announces the building from thirty feet. The people who pay the highest price are the ones with no alternative: street vendors on twelve-hour shifts, auto drivers, sanitation workers, and every woman who plans her day around not needing to go.

- The failure pattern is maintenance, not construction: facilities get built under sanitation missions, then decay unowned
- Root causes: no person on duty with a stake in cleanliness, no recurring budget for consumables, and repair requests that die inside the ULB queue
- Most affected: women (who face a genuine safety and dignity gap), vendors and drivers, elderly users, and the nearby shops that absorb the spillover`,
      'vision-and-goals': `A facility that a first-time user walks into without bracing — clean, lit, watered, attended — and that pays its own way month after month.

Goals for the first year:

- Open and attended through agreed hours, every day, with the caretaker’s name on the wall
- Water and light working every single day (both on the caretaker’s opening checklist)
- Monthly cleanliness score of 8/10 or better from unannounced audits
- Fee plus ad income fully covering wages, consumables and minor repairs by month 4
- Female footfall — the honest indicator of perceived safety and cleanliness — visibly rising in the caretaker’s log`,
      'solution-design': `The model’s engine is aligned incentives, not exhortation: the caretaker earns from the facility being used, users pay a small fee for a service they can see, and advertisers pay for the footfall that cleanliness creates.

- **Repair to baseline first** — nobody pays ₹5 to enter yesterday’s toilet; the first impression is the marketing
- **A caretaker with terms** — written duties, fair pay, and a commission above a collection threshold so upkeep and income point the same way
- **A fee designed for acceptance** — ₹2–5 with urinals free and vendor passes; the goal is habit, not margin
- **Transparent scoring** — an unannounced monthly audit posted on the door converts "cleanliness" from an opinion into a number
- **The MoU** — fee and ad rights in exchange for daily upkeep, with major repairs staying on the ULB’s book where they belong`,
      'theory-of-change': `- **Inputs** — baseline repair, a hired caretaker, fee and ad rights under an MoU, consumables stock
- **Activities** — daily attended operation, cleaning to checklist, fee collection, monthly audits, quarterly account reviews
- **Outputs** — days open and attended, users per day (by gender), score trend, income vs cost
- **Outcomes** — usage rises (especially female footfall), open urination and the spillover into neighbouring corners drop, the facility stops appearing on the ward’s complaint list
- **Impact** — one dignified public facility proves that maintenance-with-ownership works, giving the ULB and the association a template to replicate at the next market

If income stalls, the model degrades fast — which is why the quarterly account review with the ULB is part of the design, not an optional extra.`,
      beneficiaries: `- **Primary** — daily users with no private alternative: vendors, drivers, market shoppers, sanitation staff; women most of all, for whom an attended, lockable, lit facility is the difference between using and enduring
- **Secondary** — the caretaker household earning a steady formal income, neighbouring shops relieved of the spillover, and the ULB which gets a maintained asset without adding staff

Participation is commercial and civic at once: vendor associations negotiate passes, advertisers fund consumables, and the two rotating community auditors — deliberately drawn from regular users, including women — hold the score honest.`,
      'roles-and-team': `- **Caretaker (paid, ideally a couple)** — daily open/clean/attend/collect, consumables log, first-line repairs
- **Facility supervisor (volunteer)** — weekly walk-through, banked collections check, repair escalation
- **Two rotating auditors** — unannounced monthly score, posted on the door; at least one woman at all times
- **ULB / association liaison** — owns the MoU, major repairs and desludging schedule
- **Treasurer** — fee and ad income ledger, quarterly statement
- **Action Circle lead** — runs the repair sprint and hiring, then shifts to the monthly review rhythm`,
      funding: `One-time costs (₹70,000–₹2 lakh) cover the baseline repair and boards; recurring costs are designed to be self-covering:

- **Repair sprint** — ULB sanitation budget or ward funds first (it is their asset), CSR or association money as fallback
- **Fee income** — 200 paid uses a day at ₹3 average ≈ ₹18,000/month, against a caretaker wage of ₹10–14,000 and consumables of ₹2–3,000
- **Ad panels** — two or three panels at market footfall typically add ₹1,500–4,000/month and are earmarked for consumables
- **Vendor passes** — modest but steady, and they convert the facility’s heaviest users into stakeholders

The discipline that keeps it alive: collections banked weekly, one ledger, quarterly accounts to the ULB — the model’s credibility *is* its funding security.`,
      'risks-and-mitigations': `- **Fee resistance or a "free toilet" order** → urinals free, passes cheap, rates displayed with costs; the MoU records fee rights so a verbal order can’t undo the model
- **Caretaker quality drifts** → commission above a collection threshold, the posted monthly score, and a written exit clause; replace early rather than let the asset slide
- **Cash leakage** → numbered coupons or UPI QR alongside cash, weekly banking, supervisor spot-checks
- **Septic/major failure blamed on the model** → major repairs stay explicitly on the ULB’s book in the MoU; the quarterly review is where they’re logged and chased
- **Harassment or misuse at night** → attended hours only, good lighting, and the caretaker’s residence proximity considered at hiring
- **Ad panels stay unsold** → treat ad income as upside, not baseline; the fee model must stand on its own`,
      milestones: `1. **Week 1** — facility chosen from footfall data; MoU signed with fee and ad rights
2. **Weeks 2–4** — repair sprint: water, doors, light, ventilation, desludge; boards printed
3. **Week 5** — caretaker hired on written terms; consumables stocked; reopening announced in the market
4. **Month 2** — first unannounced audit posted; fee habit assessed; vendor passes launched
5. **Month 4** — income covering costs checked honestly; commission and hours adjusted
6. **Quarter 2** — accounts reviewed with the ULB; ad panels evaluated; repair list closed
7. **Month 12** — year scorecard published; association and ULB invited to replicate at the next facility`,
    },
  },
  {
    slug: 'menstrual-health-program',
    title: 'School Menstrual Health Program',
    tagline: 'Education, affordable pads and dignified disposal — run with the school, not at it',
    summary:
      'Girls miss school days every month when pads are unaffordable, toilets lack disposal, and nobody has said the word "period" out loud in a classroom. This blueprint pairs a women’s group with the school to run age-appropriate sessions, keep low-cost pads available through a teacher or SHG shelf, and install a discreet disposal route — measured by attendance, not pamphlets distributed.',
    stepsIntro: 'One school term from first meeting to a routine the school owns:',
    steps: [
      'Partner formally: headteacher, one woman teacher as anchor, and a local SHG or health NGO; agree the program in an SMC meeting so it isn’t one teacher’s private project.',
      'Run separate, age-appropriate sessions — girls, boys (yes, boys) and teachers — with an ASHA or ANM co-facilitating where possible.',
      'Set up the supply shelf: subsidised pads with a discreet ask-and-take routine managed by the anchor teacher or SHG member.',
      'Fix the girls’ toilet basics that make usage possible — a working latch, a shelf, a covered bin — and a disposal route (deep-burial pit, incinerator, or tie-up with the ULB).',
      'Track the honest metric: girls’ attendance by week of month, kept by the anchor teacher, reviewed each term.',
      'Refresh each term with a short session for new students, and restock via the SHG so the program survives teacher transfers.',
    ],
    domains: ['health', 'gender', 'education'],
    materials: [
      'Session kit (charts, demonstration samples)',
      'Subsidised pad stock and shelf',
      'Covered bins and disposal solution',
      'Toilet latch/shelf repair items',
    ],
    durationDays: 40,
    costMin: 50000,
    costMax: 150000,
    volunteers: 6,
    verified: true,
  },
  {
    slug: 'plastic-free-market',
    title: 'Plastic-Free Market Day',
    tagline: 'Cloth-bag libraries and refill points that outlast the banner',
    summary:
      'Single-use plastic survives every ban because the alternative isn’t at hand at the moment of purchase. This blueprint works the market itself: cloth-bag libraries at the entrances stocked by a tailoring SHG, refill stations for staples with participating vendors, and public recognition for plastic-free stalls — turning one market day a week into the default, then the norm.',
    stepsIntro: 'A 30-day setup, then a weekly rhythm the market runs itself:',
    steps: [
      'Survey vendors and shoppers for one week: which items drive bag use, who already accepts customer containers, and what a usable deposit price for a cloth bag is.',
      'Commission the cloth-bag library from a tailoring SHG — upcycled cloth keeps costs near ₹15–25 a bag — with a ₹10–20 deposit-and-return system at two manned entrance points.',
      'Recruit 8–10 anchor vendors for refill and container-friendly selling; give them counter signage and a spot in every announcement.',
      'Launch on a fixed weekly market day with volunteers at entrances — lending bags, not lecturing.',
      'Recognise loudly: a monthly "plastic-free stall" board at the market entrance chosen by shopper votes, and a small fee rebate if the market association agrees.',
      'Review monthly with the association: bag return rates, vendor sign-ups, and what the sweepers report — their bags tell the real story.',
    ],
    domains: ['waste', 'environment'],
    materials: [
      'Cloth bags (SHG-stitched, upcycled)',
      'Deposit-and-return counter kit',
      'Refill dispensers for anchor stalls',
      'Vendor and entrance signage',
    ],
    durationDays: 30,
    costMin: 30000,
    costMax: 90000,
    volunteers: 8,
    verified: false,
  },
  {
    slug: 'community-library',
    title: 'Community Learning Library',
    tagline: 'A quiet, volunteer-run room where homework actually gets done',
    summary:
      'Plenty of children have textbooks; far fewer have a lit, quiet place to open them. A community library — one secured room, crowdsourced books, a volunteer roster and hours set around school timings — becomes the neighbourhood’s study hall, story corner and exam-season refuge. The books matter; the reliable open-door matters more.',
    stepsIntro: 'A month from empty room to fixed opening hours:',
    steps: [
      'Secure the room — panchayat building, temple or society hall, or a donated garage — with light, a fan and a door that locks; get the arrangement in writing, however simple.',
      'Furnish frugally: shelves, mats and two tables beat cupboards that lock books away. Every book visible and reachable.',
      'Run a book drive with a wishlist (children’s books in the local language first, exam guides second, donated novels last) and catalogue with a simple register or a free app.',
      'Recruit a volunteer roster — college students, retired teachers, homemakers — with two names per shift so one absence never closes the door.',
      'Set hours around school: late afternoon to evening on weekdays, longer on weekends and before exams. Post them on the door and keep them sacred.',
      'Add the weekly rhythms that build regulars: a story hour for the youngest, a homework circle on weekdays and a parents’ open evening once a month.',
    ],
    domains: ['education'],
    materials: [
      'Shelving, mats and tables',
      'Starter book collection (local language first)',
      'Lighting and fan',
      'Issue register or free cataloguing app',
    ],
    durationDays: 30,
    costMin: 40000,
    costMax: 120000,
    volunteers: 10,
    verified: true,
  },
  {
    slug: 'school-kitchen-garden',
    title: 'School Kitchen Garden',
    tagline: 'Vegetables for the midday meal, grown twenty steps from the kitchen',
    summary:
      'A school kitchen garden does double duty: fresh vegetables and greens into the midday meal, and a living classroom where nutrition lessons involve soil under fingernails. Grow-bags work where land is tight; a plot works better where it isn’t. The design centre is the crop calendar — sown to harvest inside school terms, so children see the full cycle.',
    stepsIntro: 'Two months from soil preparation to the first kitchen handover:',
    steps: [
      'Choose the space with the head cook in the room — a sunny plot or a grow-bag courtyard — and test water availability for the driest teaching month.',
      'Prepare soil with compost (the school’s own wet waste if a composting unit exists) and raise beds for drainage.',
      'Pick crops by calendar and cuisine: leafy greens, beans, brinjal, tomato and curry-leaf saplings that mature inside a term and belong in the meal.',
      'Assign classes to beds with a named teacher per grade — watering rosters, growth charts and harvest weighing are the lesson plan.',
      'Hand each harvest to the kitchen with a weighing ritual; the cook logs what went into which day’s meal.',
      'Run the nutrition thread alongside: one short lesson per crop, tasting days for reluctant eaters, and a harvest-day invite for parents each term.',
    ],
    domains: ['nutrition', 'education'],
    materials: [
      'Seeds and saplings (seasonal, local)',
      'Grow bags or bed preparation tools',
      'Compost and mulch',
      'Watering cans and a weighing scale',
    ],
    durationDays: 60,
    costMin: 20000,
    costMax: 70000,
    volunteers: 12,
    verified: false,
  },
  {
    slug: 'flood-early-warning',
    title: 'Locality Flood Early-Warning',
    tagline: 'A painted gauge, an observer roster and an alert tree that beats the water',
    summary:
      'In flood-prone wards the difference between a scare and a disaster is often forty-five minutes of warning. A painted gauge at the local drain or river point, a trained observer roster and a disciplined WhatsApp alert tree give exactly that — with danger marks agreed in advance, safe shelters mapped, and one full drill before the season so the first real alert isn’t the first rehearsal.',
    stepsIntro: 'Set up in 25 days, well before the monsoon arrives:',
    steps: [
      'Identify the gauge point where rising water shows earliest for your ward — ask the oldest residents and the municipal drain map, in that order.',
      'Paint clear gauge marks with three agreed levels: WATCH (observers alert), WARN (alert tree fires), MOVE (evacuate low-lying homes) — calibrated to past flood marks on nearby walls.',
      'Build the observer roster: 10–15 volunteers within sight of the gauge covering day, evening and heavy-rain shifts, each with a laminated action card.',
      'Set up the alert tree — one WhatsApp group per lane with two named relayers each, so a message reaches every household without depending on one admin’s phone.',
      'Pre-agree shelters and routes: the school or community hall keys, who opens them, and which lanes flood first (mark those houses for personal knocks, not just messages).',
      'Run one full pre-monsoon drill including the knocks, and debrief what lagged; repeat the drill each year — the roster is the infrastructure.',
    ],
    domains: ['disaster', 'water'],
    materials: [
      'Gauge paint and stencils',
      'Laminated observer action cards',
      'Torches, whistles and raincoats for observers',
      'Shelter-point signage',
    ],
    durationDays: 25,
    costMin: 15000,
    costMax: 60000,
    volunteers: 15,
    verified: true,
  },
  {
    slug: 'air-quality-watch',
    title: 'Neighbourhood Air-Quality Watch',
    tagline: 'Low-cost monitors, one public dashboard, one mitigation a month',
    summary:
      'Air quality feels unactionable until it has local numbers and named sources. Three to five low-cost PM2.5 monitors at a school, a junction and a residential lane give a neighbourhood its own curve — and the monthly meeting that reads it picks one mitigation at a time: a burning spot extinguished, a dust stretch paved or watered, an idling zone signed.',
    stepsIntro: 'Thirty days to a live dashboard and the first monthly action:',
    steps: [
      'Place 3–5 calibrated low-cost monitors where people actually breathe: school gate, market junction, a residential lane and one background point for comparison.',
      'Publish a simple dashboard — even a WhatsApp morning post with the three readings beats a portal nobody opens.',
      'Walk the neighbourhood with the first month’s data to name local sources: waste burning spots, unpaved dust stretches, generator and idling zones, construction sites without screens.',
      'Convene a monthly clean-air half-hour — residents, ward officer, school head — and pick exactly one mitigation for the month, with a named owner.',
      'Execute and measure: did the burning-spot patrol, the watered stretch or the school no-idling zone move the local curve? Report back on the dashboard.',
      'Escalate persistent industrial or construction sources to the pollution control board with your data attached — logged readings move complaints up the queue.',
    ],
    domains: ['climate', 'health'],
    materials: [
      'Low-cost PM2.5 monitors (3–5)',
      'Mounting, power and SIM/Wi-Fi',
      'Dashboard or message template',
    ],
    durationDays: 30,
    costMin: 35000,
    costMax: 110000,
    volunteers: 6,
    verified: false,
  },
  {
    slug: 'accessible-ramp-audit',
    title: 'Accessible Ramp & Footpath Audit',
    tagline: 'A disability-led audit that ends in ramps, not reports',
    summary:
      'Most access audits are done about disabled people; this one is done by them. Wheelchair users, cane users and elderly residents score a high-street stretch kerb by kerb, then the fixes are split into what volunteers can do in a weekend (ramps, paint, clearing) and what goes to the ULB with photos and measurements attached. Re-audit after ninety days and publish both scores.',
    stepsIntro: 'Forty-five days from first audit walk to published before/after:',
    steps: [
      'Recruit the audit team with disabled members leading — wheelchair and cane users, an elderly residents’ representative — plus note-takers and a measurer.',
      'Score the stretch systematically: every kerb, crossing, ramp gradient, footpath obstacle, parked encroachment and missing tactile strip, with photos and locations.',
      'Sort fixes into three lists: volunteer-doable (portable ramps, painting, de-cluttering), shopkeeper-doable (entrance ramps, display encroachment), and ULB-required (kerb cuts, resurfacing, tactile tiles).',
      'Execute the volunteer list in one or two weekend sprints; deliver the ULB list in person with the audit document — measured asks get engineered responses.',
      'Follow up shopkeepers with a simple recognition sticker for accessible entrances; peer visibility moves the holdouts.',
      'Re-audit the same stretch after 90 days with the same team and publish before/after scores — then pick the next stretch.',
    ],
    domains: ['accessibility', 'mobility'],
    materials: [
      'Measuring tape, clipboard kits and camera',
      'Portable/precast ramps',
      'Paint and tactile-marking materials',
      'Recognition stickers for shops',
    ],
    durationDays: 45,
    costMin: 60000,
    costMax: 200000,
    volunteers: 8,
    verified: true,
  },
  {
    slug: 'shg-livelihood-incubator',
    title: 'SHG Livelihood Incubator',
    tagline: 'A 4-week bootcamp and seed grants that survive first contact with the market',
    summary:
      'Many self-help groups sit on savings, skills and an idea — and stall at pricing, packaging and the first bulk order. This incubator takes 5–8 SHG enterprises through a 4-week evening bootcamp (costing, pricing, basic accounts, phone-based marketing), backs each with a small seed grant or bank linkage, and then mentors through the first full sales cycle, where every real lesson lives.',
    stepsIntro: 'A 90-day arc from selection to first sales-cycle review:',
    steps: [
      'Select 5–8 SHGs with a concrete product or service idea and existing group discipline — regular meetings and clean internal lending records are the best predictors.',
      'Run the bootcamp in four weekly evening sessions: unit costing and pricing; quality and packaging; accounts and UPI; and selling — local markets, institutional buyers, WhatsApp catalogues.',
      'Have each group produce a one-page plan with a 90-day sales target, and present it to the cohort — peer questioning sharpens plans faster than mentor lectures.',
      'Disburse seed support against the plan: small grants (₹10,000–₹40,000) for equipment and first stock, or a facilitated bank/NRLM linkage where credit fits better.',
      'Mentor through the first cycle with fortnightly visits: an experienced local entrepreneur per 2–3 groups, focused on whatever the market said this fortnight.',
      'Review at day 90 against each plan: revenue, repayment (if credit), and one decision each — scale, fix or pivot. Graduate the cohort publicly and recruit the next.',
    ],
    domains: ['livelihood', 'gender'],
    materials: [
      'Bootcamp kit (costing sheets, session guides)',
      'Seed-grant pool',
      'Sample packaging and labelling materials',
    ],
    durationDays: 90,
    costMin: 100000,
    costMax: 400000,
    volunteers: 6,
    verified: false,
  },
  {
    slug: 'tele-health-kiosk',
    title: 'Village Tele-Health Kiosk',
    tagline: 'A staffed corner where the village meets a doctor without the bus fare',
    summary:
      'For many villages the nearest doctor is a half-day round trip, so small problems wait until they are big ones. A tele-health kiosk — a trained local operator, basic diagnostics (BP, sugar, SpO2, temperature) and scheduled video consults with doctors — moves the routine 80% of primary care within walking distance, and refers the remaining 20% early, when referral still helps.',
    stepsIntro: 'Forty days from site choice to the first scheduled consult day:',
    steps: [
      'Choose a trusted, central site — panchayat building, SHG hall or a room by the anganwadi — with power, network (test all carriers at noon and evening) and privacy for consults.',
      'Fix the doctor supply first: a tele-medicine provider, a hospital’s community program, or empanelled local doctors with fixed weekly hours. No doctor schedule, no kiosk.',
      'Recruit and train the operator — often an experienced ASHA-adjacent candidate or a nursing-course graduate — on the device kit, consult etiquette, records and red-flag escalation.',
      'Set consult days and fees with the panchayat: a nominal ₹20–50 booking keeps the queue serious while staying far below the bus fare it replaces.',
      'Run the referral link properly: a named contact at the PHC/CHC, a standard referral slip, and follow-up calls that check whether the referral actually happened.',
      'Review monthly with the panchayat: consults done, referrals completed, chronic patients (BP/diabetes) on regular check-ins — the kiosk’s quiet, highest-value work.',
    ],
    domains: ['health'],
    materials: [
      'Tablet/computer with camera and connectivity',
      'Diagnostics kit (BP, glucometer, SpO2, thermometer, scale)',
      'Privacy screen and seating',
      'Records register or app',
    ],
    durationDays: 40,
    costMin: 90000,
    costMax: 300000,
    volunteers: 4,
    verified: true,
  },
  {
    slug: 'ward-tree-census-greening',
    title: 'Ward Tree Census & Greening',
    tagline: 'Count every tree, then plant natives in the gaps — with named caretakers',
    summary:
      'You can’t defend or grow what you haven’t counted. A volunteer tree census — species, girth, health, geotag — takes a ward two or three weekends and produces the map that makes everything else possible: empty pits identified, native species chosen for each street’s width and wires, monsoon planting with a named caretaker per sapling, and survival audited at three and six months rather than assumed.',
    stepsIntro: 'A season-long arc: census in spring, planting with the monsoon:',
    steps: [
      'Train volunteers on a two-hour census protocol — species (with a local ID chart), girth at chest height, health flags, geotagged photo — using any free mapping app.',
      'Census the ward street by street over 2–3 weekends; schools and college NSS units make excellent census crews.',
      'Analyse the map: empty tree pits, dead trees to report, streets below canopy norms, and native species that fit each street’s width, wires and soil.',
      'Pre-book saplings from the forest department or a native nursery early — good natives sell out before the monsoon.',
      'Plant with the first reliable rains: proper pit prep, compost, tree guards where cattle or two-wheelers threaten, and a named caretaker (nearest house or shop) signed up per sapling.',
      'Audit survival at 3 and 6 months against the census map, replace failures once, and publish the ward’s canopy count annually — the number recruits next year’s volunteers.',
    ],
    domains: ['environment', 'forestry'],
    materials: [
      'Census kit (measuring tape, ID chart, app)',
      'Native saplings (pre-booked)',
      'Tree guards and stakes',
      'Compost and mulch',
    ],
    durationDays: 90,
    costMin: 40000,
    costMax: 150000,
    volunteers: 20,
    verified: false,
  },
  {
    slug: 'e-waste-collection-drive',
    title: 'E-Waste Collection Drive',
    tagline:
      'A quarterly drive that sends dead electronics to a certified recycler, not the kabadi fire',
    summary:
      'Household e-waste sits in lofts for years, then leaves through informal channels that burn boards and leach acid. A quarterly collection drive — publicised through schools and RWAs, weighed publicly, and handed to a certified recycler with a receipt — gives a locality a clean disposal route and a running tally of kilos diverted. The tie-up comes first; the drive is the easy part.',
    stepsIntro: 'Twenty days to the first drive; a quarterly rhythm after:',
    steps: [
      'Sign up a certified e-waste recycler (check the pollution board’s authorised list) covering pickup, data-destruction certificates for storage devices, and a per-kilo receipt.',
      'Fix quarterly dates and 2–3 drop points — school gate, RWA office, market corner — the same every quarter so the habit forms.',
      'Publicise through school eco-clubs ("bring one dead gadget" homework works), RWA groups and shop posters, with a clear yes/no list of what counts.',
      'Run the drive day with volunteers sorting, weighing publicly and logging categories — batteries and CFLs separated and handled per the recycler’s instructions.',
      'Publish the tally the same evening: kilos collected, top categories, and the recycler’s receipt photographed into the group.',
      'Track a simple ward register across quarters and recognise the top contributing school and society each year.',
    ],
    domains: ['waste', 'recycling'],
    materials: [
      'Collection bins and tarpaulins',
      'Weighing scale',
      'Battery/CFL-safe containers',
      'Posters and yes/no lists',
    ],
    durationDays: 20,
    costMin: 15000,
    costMax: 60000,
    volunteers: 10,
    verified: false,
  },
  {
    slug: 'safe-routes-to-school',
    title: 'Safe Routes to School',
    tagline: 'Traffic-calming, painted crossings and a walking bus for the school gate',
    summary:
      'The 200 metres around a school gate compress every traffic risk into two chaotic half-hours a day. This blueprint audits the school zone with parents and traffic police, installs the proven basics — painted crossings, signage, speed humps where warranted, a no-stopping zone at the gate — and organises a parent-led "walking bus" so younger children arrive in supervised groups rather than solo through traffic.',
    stepsIntro: 'Forty-five days from audit to a calmer school gate:',
    steps: [
      'Audit the zone at opening and closing time with parents, teachers and the local traffic constable: crossing points, speeds, parking chaos and near-miss spots.',
      'Agree the engineering list with the ULB and police — zebra repainting, school-zone signage, speed humps where warranted, and a strict no-stopping zone at the gate.',
      'Execute the paint-and-signage weekend with volunteers where the ULB permits; escalate humps and kerb works through the audit document.',
      'Organise the walking bus: fixed routes with pickup points, two trained parent marshals per route in high-vis vests, and a WhatsApp group per route.',
      'Coordinate peak-hour presence with traffic police for the first month — enforcement while the new layout becomes habit.',
      'Review each term: incident log, walking-bus enrolment, and whatever the audit team spots on a repeat walk.',
    ],
    domains: ['mobility', 'safety'],
    materials: [
      'Road paint and stencils',
      'School-zone signage',
      'Speed humps (ULB-approved)',
      'High-vis vests for marshals',
    ],
    durationDays: 45,
    costMin: 50000,
    costMax: 200000,
    volunteers: 12,
    verified: true,
  },
  {
    slug: 'community-biogas-unit',
    title: 'Community Biogas Unit',
    tagline: 'Canteen and market waste in, cooking gas and slurry out',
    summary:
      'A hostel canteen, temple kitchen or vegetable market produces enough organic waste daily to run a biogas digester that pays for itself in gas. A pre-fabricated unit sized to the measured waste stream converts 25–100 kg a day into cooking fuel piped to the source kitchen, plus slurry that gardens and farms take happily. The critical discipline is feeding — steady, sorted and logged.',
    stepsIntro: 'Fifty days from waste audit to a lit burner:',
    steps: [
      'Measure the real waste stream for two weeks — kilos per day, contamination level, seasonal dips (hostel vacations, market off-days) — and size the digester to the low month, not the peak.',
      'Site the unit within piping distance of the kitchen that will use the gas, with sun exposure, drainage and space for slurry handling.',
      'Procure a pre-fab digester with installation, commissioning and a maintenance contract; check at least one reference site running for over a year.',
      'Train two operators on feeding discipline: sorted waste only, steady daily quantities, pH and gas-pressure checks, and what to do when the flame weakens.',
      'Commission over 3–4 weeks (biology takes time to stabilise) while setting up the slurry line — a covered pit and regular offtake by gardeners or a nearby farm.',
      'Log daily feed and burner hours for the first quarter and review: gas replacing how many LPG cylinders, slurry moving or piling, and feeding gaps to fix.',
    ],
    domains: ['energy', 'waste'],
    materials: [
      'Pre-fab biogas digester (sized to stream)',
      'Gas piping and burner conversion',
      'Feed-prep table and bins',
      'Slurry pit and handling tools',
    ],
    durationDays: 50,
    costMin: 120000,
    costMax: 450000,
    volunteers: 5,
    verified: false,
  },
  {
    slug: 'rti-help-desk',
    title: 'RTI Help Desk',
    tagline: 'A weekly table where residents turn complaints into filed applications',
    summary:
      'Most civic complaints die as WhatsApp outrage because the next step — a correctly-addressed RTI application — feels like law. A weekly help desk at a fixed time and place, staffed by trained volunteers with templates for the common asks (road works, water supply, PDS, streetlights), converts grievances into filed applications, tracks the 30-day clocks, and publishes what the replies reveal.',
    stepsIntro: 'Twenty days to launch; the desk itself is a weekly two-hour habit:',
    steps: [
      'Train 3–4 volunteers on the RTI Act’s practical core: what’s askable, fees and payment modes, first-appeal rights and timelines — a local RTI activist or lawyer can do this in two evenings.',
      'Prepare templates for the ward’s common asks: works estimates and measurements, water-supply schedules, PDS allocations, streetlight repair logs, fund utilisation.',
      'Fix the time and place — two hours, same day, same table (library, temple hall, park corner) — and publicise through the RWA and local groups.',
      'Run the desk: help draft, address to the right PIO, pay the fee correctly, and log every application with its 30-day clock in a shared register.',
      'Follow up on schedule: reminders as clocks expire, first appeals drafted for silence or stonewalling — the follow-through is what builds the desk’s reputation.',
      'Publish outcomes monthly (applications filed, replies received, one concrete win explained) — resolved cases recruit the next month’s queue.',
    ],
    domains: ['governance', 'rti'],
    materials: [
      'Application templates and PIO directory',
      'Register and folder system',
      'Postal orders / fee payment float',
    ],
    durationDays: 20,
    costMin: 5000,
    costMax: 30000,
    volunteers: 4,
    verified: true,
  },
  {
    slug: 'borewell-recharge-shafts',
    title: 'Borewell Recharge Shafts',
    tagline: 'Send the monsoon down the borewells that are dying — before they’re dead',
    summary:
      'A failing borewell is usually a recharge problem before it is a drilling problem. A recharge shaft — a filtered pit built around or beside the casing — captures rooftop and surface runoff and delivers it to the depleted zone, often reviving yield within one good monsoon. Built for ₹30,000–60,000 a shaft, it is the highest-return water structure most localities never build.',
    stepsIntro: 'Build in the dry weeks; the monsoon does the rest:',
    steps: [
      'List the candidate borewells: failing-but-alive ones for recharge-beside designs, and defunct ones for direct shaft conversion — plus the roof and surface runoff available within piping distance of each.',
      'Get one technical design pass from a hydrogeologist or an experienced RWH contractor: shaft depth, filter media stack and silt-trap sizing for your soil. This is not a guesswork structure.',
      'Excavate and build each shaft: silt trap first, then the media stack — boulders at the bottom, gravel, then coarse sand — with a stable cover.',
      'Connect the runoff: rooftop downpipes and surface channels through first-flush diverters and the silt trap; never route greywater or road runoff with sewage risk.',
      'Log a pre-monsoon static water level at every candidate borewell — the honest baseline for judging the work.',
      'Maintain through the season: clear silt traps after heavy spells, then compare post-monsoon levels and share the results — working shafts sell themselves to the next street.',
    ],
    domains: ['water', 'groundwater'],
    materials: [
      'Excavation labour or machine hire',
      'Filter media (boulder, gravel, coarse sand)',
      'Silt trap rings and covers',
      'First-flush diverters and piping',
    ],
    durationDays: 30,
    costMin: 40000,
    costMax: 150000,
    volunteers: 8,
    verified: false,
    sections: {
      'problem-understanding': `The borewell that served a street for fifteen years starts coughing air in March. The standard response — drill deeper, or drill another — costs a lakh or more, chases the same falling table, and buys perhaps five years. Meanwhile the monsoon that could refill the aquifer sheets off roofs and concrete into the storm drain, entirely un-captured.

- Symptoms: seasonal failure creeping earlier each year, pumps lowered repeatedly, neighbours’ new borewells stealing yield from old ones
- Root causes: extraction outrunning natural recharge under paved catchments, and rainfall leaving as runoff within hours
- Most affected: streets dependent on one shared borewell, households that can’t afford re-drilling, and everyone downstream of the tanker economy that failure creates`,
      'vision-and-goals': `Rain that falls on the locality goes down the locality’s own borewells — and the drilling arms race gives way to a maintenance calendar.

Goals for one build season:

- Every defunct borewell in the target area converted to a recharge shaft (they are free real estate for recharge)
- Recharge structures beside the 3–5 most-stressed live borewells
- All connected roof and surface runoff filtered through silt traps and first-flush diverters — zero direct entry
- Pre- and post-monsoon static levels logged for every candidate well and published as one chart
- At least one visibly revived borewell that makes the second season’s recruitment easy`,
      'solution-design': `The shaft works because it puts water where the deficit actually is — the depleted zone the borewell draws from — instead of losing it to surface evaporation or the drain.

- **Defunct borewells first** — a dead well is a pre-drilled recharge shaft; conversion (cleaning, screen, filter surround) is the cheapest structure per litre delivered
- **Recharge-beside for live wells** — a filtered pit adjacent to the casing feeds the same strata without risking the working bore
- **Filtration is the design** — silt trap, then boulder → gravel → coarse sand; skip it and the shaft clogs (best case) or contaminates (worst case)
- **One professional design pass** — media depths and trap sizing vary with soil; one day of expert time protects every rupee that follows
- **Measurement as advocacy** — the before/after level chart is what converts sceptics, panchayats and funders`,
      'theory-of-change': `- **Inputs** — candidate-well survey, one design pass, excavation and media budget, volunteer labour
- **Activities** — build shafts and traps, connect filtered runoff, maintain after spells, log levels monthly
- **Outputs** — shafts built, roof area connected, estimated litres delivered per spell
- **Outcomes** — post-monsoon recovery improves at connected wells; summer failure arrives later or not at all; re-drilling spend drops
- **Impact** — the locality shifts from chasing water downward to banking it annually, and level-logging makes groundwater a managed commons instead of a private race

The chain’s critical link is filtration discipline — one silted shaft becomes the cautionary tale that stalls the whole idea, so maintenance is scheduled, named and checked.`,
      beneficiaries: `- **Primary** — households on the recharged borewells: later (or no) summer failure, better yield, no re-drilling levy
- **Secondary** — the wider aquifer neighbourhood including wells never touched by the project, tanker-dependent renters who gain when shared wells hold, and the panchayat/RWA spared emergency water politics every May

Participation follows the water: households contribute roof runoff and small money, the owners of defunct borewells contribute the wells themselves (a surprisingly proud contribution once framed), and youth volunteers own the measurement rounds — the part that needs consistency more than strength.`,
      'roles-and-team': `- **Project lead** — candidate list, permissions, budget and the build schedule
- **Technical anchor** — hydrogeologist or senior RWH contractor; signs every shaft design
- **Build supervisor** — runs excavation and media placement to spec (the media order is not a suggestion)
- **Measurement volunteer(s)** — monthly static levels, one shared chart, photos of every structure
- **Maintenance roster** — a named person per shaft for post-spell silt-trap clearing
- **Panchayat/RWA liaison** — permissions for shafts on shared or public land, and the forum where results are presented`,
      funding: `At ₹30,000–60,000 per shaft, a street-scale project (2–4 shafts) fits inside ₹40,000–₹1.5 lakh — small enough to blend local sources without a big donor:

- **Beneficiary households** — the standard core: those on a shared borewell split the shaft cost that saves them a ₹1 lakh+ re-drill
- **Panchayat / ward funds** — Finance-Commission water allocations fit recharge structures cleanly; MGNREGS convergence covers earthwork in rural areas
- **CSR** — water security is a standard ask; a costed proposal with the level-chart baseline does well
- **In-kind** — excavation machinery at friendly rates, media from local suppliers, volunteer labour for connection work

Publish the per-shaft cost sheet openly — comparisons with drilling quotes do the fundraising argument by themselves.`,
      'risks-and-mitigations': `- **Contamination through unfiltered entry** → the one non-negotiable: every line passes a first-flush diverter and silt trap; no road runoff with sewage risk, ever
- **Shaft silts up in season one** → post-spell trap clearing with a named owner per shaft; a clogged trap is a Tuesday chore, a clogged shaft is a failed project
- **Wrong media or depths for the soil** → the technical anchor’s design pass is mandatory before any digging
- **Open-shaft safety during construction** → barricade and cover discipline; children and open pits find each other fast
- **Results disputed ("it rained more, that’s all")** → log rainfall alongside levels and compare recovery patterns across connected vs unconnected wells
- **Live-well damage during adjacent excavation** → keep the mandated offset from the casing and hand-dig the final approach`,
      milestones: `1. **Weeks 1–2** — candidate survey (defunct + stressed wells, runoff sources), baseline levels logged
2. **Week 3** — design pass done; per-shaft costing and household contributions agreed
3. **Weeks 4–6** — excavation and media builds, shaft by shaft; covers and barricades throughout
4. **Pre-monsoon week** — runoff connections completed with diverters and traps; maintenance roster named
5. **Monsoon** — post-spell clearing on roster; incident log kept
6. **October** — post-monsoon levels published against baseline, connected vs unconnected
7. **Season 2** — replicate to the next street off the strength of the chart, with returning volunteers as the new build supervisors`,
    },
  },
  {
    slug: 'anganwadi-nutrition-boost',
    title: 'Anganwadi Nutrition Boost',
    tagline: 'Monthly growth monitoring plus local-food recipes that mothers actually cook',
    summary:
      'An anganwadi already weighs children; the gap is what happens next. This blueprint tightens the loop: reliable monthly growth monitoring with a working scale and honest plotting, a named follow-up list for faltering children, and cooking demos built on affordable local foods — ragi, eggs, groundnut, seasonal greens — so the advice survives contact with a real kitchen budget.',
    stepsIntro: 'A 60-day setup that settles into the anganwadi’s monthly rhythm:',
    steps: [
      'Partner with the anganwadi worker and her supervisor — this strengthens her existing ICDS duties, and framing it that way decides whether it works.',
      'Fix the measurement basics: a calibrated scale, a height board, and a monthly measuring day with volunteers helping manage the queue and plot cards correctly.',
      'Build the follow-up list: children flagged on the growth chart get a named volunteer or ASHA visit within the week — the step that most often doesn’t happen.',
      'Run monthly cooking demos with mothers using foods from the local market within a stated budget; taste, cost and recipe cards in the local language.',
      'Support the severely faltering properly: accompany referrals to the NRC or PHC where flagged, and track that the referral completed.',
      'Review quarterly with the supervisor: weight-for-age trend of the cohort, follow-up completion rate, and which recipes mothers report actually entering rotation.',
    ],
    domains: ['nutrition', 'health'],
    materials: [
      'Calibrated weighing scale and height board',
      'Growth-chart cards and register',
      'Cooking-demo kit and recipe cards',
    ],
    durationDays: 60,
    costMin: 20000,
    costMax: 80000,
    volunteers: 6,
    verified: false,
  },
  {
    slug: 'coastal-cleanup-system',
    title: 'Coastal Cleanup System',
    tagline: 'A monthly beach cleanup that weighs, audits and names the waste',
    summary:
      'One-off beach cleanups are photography; a cleanup system is data. A fixed monthly cadence on a mapped stretch, waste sorted and weighed by category, and a brand audit of what washes up — published every month — turns volunteer mornings into evidence that moves upstream: municipal drain fixes, vendor rules on the beach approach, and manufacturer accountability campaigns.',
    stepsIntro: 'A monthly rhythm; the first month sets up the system:',
    steps: [
      'Map the stretch: access points, tide timings, the drain and creek mouths that feed the litter, and a safe sorting area above the high-tide line.',
      'Fix the cadence — same Sunday every month, same meeting point — and register a core team so no single organiser’s absence cancels the month.',
      'Run the cleanup in lanes with gloves and grabbers, everything to the sorting tarps — no bag leaves unweighed.',
      'Sort and weigh by category (plastic film, PET, footwear, glass, fishing gear, medical) and run a quick brand audit on the top categories.',
      'Route the recyclables to a tied-up recycler or kabadi aggregator; log what the municipality lifts and what it leaves.',
      'Publish the month’s data — kilos, categories, top brands, and the drain-mouth hotspots — to the municipality and local groups; the trendline is the campaign.',
    ],
    domains: ['marine', 'waste'],
    materials: [
      'Gloves, grabbers and collection bags',
      'Sorting tarps and weighing scale',
      'Brand-audit tally sheets',
      'First-aid kit',
    ],
    durationDays: 30,
    costMin: 15000,
    costMax: 60000,
    volunteers: 30,
    verified: true,
  },
  {
    slug: 'low-cost-housing-repair',
    title: 'Low-Cost Housing Repair',
    tagline: 'Pre-monsoon roof and wall repairs for the homes that flood first',
    summary:
      'Every ward has the ten or twenty homes that everyone knows will leak, flood or crumble when the rains arrive — usually headed by the people least able to fix them. A pre-monsoon repair sprint triages those homes with a mason’s eye, fixes roofs, drainage and one wall before the season, and uses local materials and trained local labour so ₹15,000–40,000 per home buys real protection.',
    stepsIntro: 'A tight pre-monsoon window — start 8 weeks before the rains:',
    steps: [
      'Identify homes through people who already know: ASHA workers, anganwadi staff, SHG members and last year’s flood memory. Prioritise elderly-headed, disability and single-income households.',
      'Assess each home with an experienced mason: roof condition, wall cracks, plinth and drainage — a written one-page triage per home, costed honestly.',
      'Agree the package per home with the family — what gets fixed this season, what waits — and any labour or materials contribution they can offer without hardship.',
      'Procure in bulk: tarpaulin-grade sheets, cement, bamboo, waterproofing compound — one purchase for all homes cuts cost 15–25%.',
      'Repair in crews — one mason plus trained volunteers per crew, hardest-hit homes first — and photograph before/after for every home.',
      'Inspect after the first heavy spell and fix the snags; the post-rain check is the difference between a repair program and a hope program.',
    ],
    domains: ['construction', 'housing'],
    materials: [
      'Roofing sheets and fixings',
      'Cement, sand and waterproofing compound',
      'Bamboo/timber for supports',
      'Mason tools and safety gear',
    ],
    durationDays: 40,
    costMin: 60000,
    costMax: 250000,
    volunteers: 8,
    verified: false,
  },
  {
    slug: 'youth-mental-health-circle',
    title: 'Youth Mental-Health Circle',
    tagline: 'A trained peer circle with a real counsellor one referral away',
    summary:
      'Young people talk to each other long before they talk to a professional — so train the ears they already use. A youth mental-health circle gives 15–25 year-olds a facilitated, confidential weekly space built on psychological first-aid basics, with clear safeguarding rules and a named counsellor referral path for anything beyond peer scope. The circle is support; the referral link is safety.',
    stepsIntro: 'Sixty days from facilitator training to a settled weekly circle:',
    steps: [
      'Train 4–6 facilitators (young adults, a teacher, an SHG member) in psychological first aid and group facilitation — two weekends with a professional trainer, including where peer support ends.',
      'Set the safeguarding frame first: confidentiality and its limits, a named counsellor/psychiatrist referral contact, and the escalation protocol for self-harm risk — written, signed, rehearsed.',
      'Find the space: private, regular, unbranded — a library room or community hall corner where attending carries no label.',
      'Run structured weekly sessions: a check-in round, one theme (exam pressure, family conflict, social media, grief), and a grounding practice — never forced sharing.',
      'Operate the referral path quietly: warm handovers to the counsellor, a follow-up check that the appointment happened, and fee support where a session fee is the barrier.',
      'Review monthly with the professional partner: attendance, referral outcomes, facilitator wellbeing (they carry weight too), and topics the circle is asking for.',
    ],
    domains: ['mental-health', 'youth'],
    materials: [
      'Facilitator training (professional-led)',
      'Session guide and grounding-practice cards',
      'Referral directory and protocol sheet',
    ],
    durationDays: 60,
    costMin: 25000,
    costMax: 90000,
    volunteers: 6,
    verified: true,
  },
  {
    slug: 'cool-roof-heat-relief',
    title: 'Cool-Roof Heat Relief',
    tagline: 'White roofs for the hottest homes before the next heatwave',
    summary:
      'In dense settlements with metal or concrete roofs, indoor temperatures run several degrees above outdoors — dangerous for infants, the elderly and anyone home through the afternoon. A reflective lime or acrylic roof coating applied before summer typically cuts indoor peaks by 2–5°C for ₹3,000–6,000 a home. This blueprint targets the hottest homes first and measures the difference with a thermometer, not testimonials.',
    stepsIntro: 'A 30-day sprint timed to finish before peak summer:',
    steps: [
      'Identify the hottest homes: top-floor and tin-roof households, homes with infants, elderly or bedridden members, and afternoon-occupied home businesses.',
      'Baseline honestly: log afternoon indoor temperatures for a week in candidate homes and two control homes with a basic thermometer per home.',
      'Choose the coating for the roof stock — lime-based washes are cheapest for concrete, acrylic reflective paints last longer on metal — and buy in bulk.',
      'Train a local application crew (this is a paintable skill and a short-term livelihood): surface cleaning, crack filling, then two coats at the right thinning.',
      'Coat the priority list before peak summer, logging each roof’s area and coats for the warranty record.',
      'Re-measure through the hot weeks against the controls and publish the before/after per home — degrees are what recruit the next lane.',
    ],
    domains: ['climate', 'health'],
    materials: [
      'Reflective coating (lime or acrylic)',
      'Rollers, brushes and cleaning tools',
      'Indoor thermometers for measurement',
      'Crack-filling compound',
    ],
    durationDays: 30,
    costMin: 40000,
    costMax: 150000,
    volunteers: 10,
    verified: false,
  },
  {
    slug: 'textile-waste-upcycle',
    title: 'Textile-Waste Upcycling Unit',
    tagline: 'Tailor cuttings become bags and home goods — and wages for the women stitching them',
    summary:
      'Every tailoring cluster and market throws away sackfuls of cloth cuttings a week. A small upcycling unit — 4–6 women on sewing machines, a steady waste-cloth supply from tied-up tailors, and a tight product line of bags, pouches and home goods — turns that stream into inventory and wages. The design discipline is to sell three products well, not thirty products badly.',
    stepsIntro: 'Sixty days from tie-ups to first market sales:',
    steps: [
      'Tie up the supply first: agreements with 10–15 tailors and boutiques for weekly cutting collection, sorted by fabric type at pickup.',
      'Assemble the unit: 4–6 women (an SHG works well), a workspace with light and storage, and machines bought used or via SHG bank linkage.',
      'Design a three-product line with sale prices set from a real costing sheet — cloth bags for the plastic-free market crowd, produce pouches, doormats or quilted mats from heavier scraps.',
      'Train for consistency: patterns, stitching standards and quality checks — a rejected piece costs more in reputation than in cloth.',
      'Open the sales channels in order of ease: the local weekly market and society bazaars first, then bulk orders (shops, offices, wedding favours), then an online catalogue.',
      'Review monthly: production per member, sales by product and channel, wage payouts, and the reject rate — reinvest toward the next machine only when orders back it.',
    ],
    domains: ['circular', 'livelihood'],
    materials: [
      'Sewing machines (4–6, used acceptable)',
      'Cutting table and storage racks',
      'Patterns, threads and fittings',
      'Costing and order register',
    ],
    durationDays: 60,
    costMin: 70000,
    costMax: 250000,
    volunteers: 6,
    verified: false,
  },
];

type Collection = { slug: string; title: string; description: string; blueprintSlugs: string[] };
const COLLECTIONS: Collection[] = [
  {
    slug: 'water-and-sanitation-starter',
    title: 'Water & Sanitation Starter Kit',
    description:
      'Safe water and working sanitation are usually a locality’s first ask — and the first place trust is won or lost. These six blueprints sequence the essentials: a committee-run Water ATM, school toilets that stay working, rooftop recharge at cluster scale, a caretaker model for public toilets, borewell revival, and a lake brought back to life. Start with the one your residents complain about most; each blueprint stands alone and they compound when run together.',
    blueprintSlugs: [
      'community-water-atm',
      'school-sanitation-upgrade',
      'rainwater-harvesting-cluster',
      'public-toilet-caretaker',
      'borewell-recharge-shafts',
      'lake-rejuvenation',
    ],
  },
  {
    slug: 'monsoon-ready-localities',
    title: 'Monsoon-Ready Localities',
    description:
      'The monsoon rewards localities that prepare in April and punishes the ones that start in July. Run these five as a pre-monsoon sprint: an early-warning gauge and alert tree for the flood-prone pockets, roof and wall repairs for the most vulnerable homes, and recharge structures — shafts, rooftop harvesting, a revived lake — so the same rain that once flooded your streets refills your aquifer instead.',
    blueprintSlugs: [
      'flood-early-warning',
      'low-cost-housing-repair',
      'borewell-recharge-shafts',
      'lake-rejuvenation',
      'rainwater-harvesting-cluster',
    ],
  },
  {
    slug: 'first-90-days-action-circle',
    title: 'First 90 Days of an Action Circle',
    description:
      'New Action Circles live or die on early, visible wins. These five blueprints are deliberately low-cost and high-momentum: segregation that shows on every doorstep, a library children actually use, trees neighbours can count, a plastic-free market day, and an RTI desk that gets real answers out of the system. Pick two, deliver them inside 90 days, and let the visible wins recruit the members you need for something bigger.',
    blueprintSlugs: [
      'ward-waste-segregation',
      'community-library',
      'ward-tree-census-greening',
      'plastic-free-market',
      'rti-help-desk',
    ],
  },
];

// blueprint slug → innovator username ("powered by" credits).
const INNOVATOR_LINKS: { blueprint: string; innovator: string }[] = [
  { blueprint: 'community-water-atm', innovator: 'nisha-aquasure' },
  { blueprint: 'borewell-recharge-shafts', innovator: 'nisha-aquasure' },
  { blueprint: 'ward-waste-segregation', innovator: 'tarun-greencycle' },
  { blueprint: 'composting-cooperative', innovator: 'tarun-greencycle' },
  { blueprint: 'rooftop-solar-commons', innovator: 'divya-solarleaf' },
  { blueprint: 'streetlight-solarization', innovator: 'divya-solarleaf' },
  { blueprint: 'public-toilet-caretaker', innovator: 'mohit-saniflow' },
  { blueprint: 'school-sanitation-upgrade', innovator: 'mohit-saniflow' },
  { blueprint: 'community-library', innovator: 'reshma-edubridge' },
  { blueprint: 'school-kitchen-garden', innovator: 'sanjay-agrosense' },
  { blueprint: 'air-quality-watch', innovator: 'faisal-airwatch' },
  { blueprint: 'tele-health-kiosk', innovator: 'zoya-healthkiosk' },
  { blueprint: 'community-biogas-unit', innovator: 'harish-biowatt' },
  { blueprint: 'menstrual-health-program', innovator: 'pooja-sakhicare' },
  { blueprint: 'cool-roof-heat-relief', innovator: 'vivek-coolroof' },
  { blueprint: 'accessible-ramp-audit', innovator: 'gauri-enablekit' },
  { blueprint: 'textile-waste-upcycle', innovator: 'leela-reweave' },
  { blueprint: 'e-waste-collection-drive', innovator: 'ananya-civicmap' },
];

// methodology_md carries ONLY the how-it-works narrative (intro + numbered steps).
// Materials, duration, cost and volunteers render from their structured columns —
// duplicating them here made the old detail page read twice as long as it was.
function methodology(b: Blueprint): string {
  const steps = b.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  return `${b.stepsIntro}\n\n${steps}`;
}

// public.profiles.id FKs to auth.users(id), so a demo member needs an auth user
// first. Mirrors 20260424000005_service_accounts.sql: the handle_new_user trigger
// creates the profile from raw_user_meta_data; we then upsert it to lock in the
// exact username/display_name. Demo accounts have a locked random password.
async function ensureProfile(sql: postgres.Sql, id: string, username: string, displayName: string) {
  const email = `${username}@demo.sevapremi.in`;
  await sql`
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      ${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      ${email},
      extensions.crypt(gen_random_uuid()::text || gen_random_uuid()::text, extensions.gen_salt('bf')),
      now(),
      ${sql.json({ username, full_name: displayName, display_name: displayName })},
      now(), now(), '', '', '', ''
    )
    on conflict (id) do nothing
  `;
  await sql`
    insert into public.profiles (id, username, display_name)
    values (${id}, ${username}, ${displayName})
    on conflict (id) do update set
      username = excluded.username, display_name = excluded.display_name
  `;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');
  const sql = postgres(databaseUrl);

  try {
    // Editorial identity (same as the other editorial seeds).
    // EDITORIAL_AUTHOR_ID is bootstrapped by 20260424000005_service_accounts.sql
    // (auth.users + profile), so it's guaranteed present before seeds run.

    let count = 0;
    const expertIdByUsername = new Map<string, string>();
    const innovatorIdByUsername = new Map<string, string>();
    const blueprintIdBySlug = new Map<string, string>();

    // --- Experts -----------------------------------------------------------
    for (let i = 0; i < EXPERTS.length; i++) {
      const e = EXPERTS[i]!;
      const id = expertId(i);
      expertIdByUsername.set(e.username, id);
      await ensureProfile(sql, id, e.username, e.name);
      await sql`
        insert into public.profile_facets (
          profile_id, facet_kind, status, headline, summary_md, tags, links, data, sort_position, created_by
        ) values (
          ${id}, 'expert', 'listed', ${e.headline}, ${e.bio}, ${sql.array(e.domains)},
          ${sql.json({})}, ${sql.json({ engagement_kind: e.engagement, accepting_requests: e.accepting })},
          ${i}, ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (profile_id, facet_kind) do update set
          status = excluded.status, headline = excluded.headline,
          summary_md = excluded.summary_md, tags = excluded.tags, data = excluded.data
      `;
      count++;
    }

    // --- Innovators --------------------------------------------------------
    for (let i = 0; i < INNOVATORS.length; i++) {
      const n = INNOVATORS[i]!;
      const id = innovatorId(i);
      innovatorIdByUsername.set(n.username, id);
      await ensureProfile(sql, id, n.username, n.name);
      await sql`
        insert into public.profile_facets (
          profile_id, facet_kind, status, headline, summary_md, tags, links, data, sort_position, created_by
        ) values (
          ${id}, 'innovator', 'listed', ${n.headline}, ${n.bio}, ${sql.array(n.sectors)},
          ${sql.json({})},
          ${sql.json({ venture_name: n.venture, stage: n.stage, website: n.website, founded_year: n.founded })},
          ${i}, ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (profile_id, facet_kind) do update set
          status = excluded.status, headline = excluded.headline,
          summary_md = excluded.summary_md, tags = excluded.tags, data = excluded.data
      `;
      count++;
    }

    // --- Blueprints --------------------------------------------------------
    for (let i = 0; i < BLUEPRINTS.length; i++) {
      const b = BLUEPRINTS[i]!;
      const id = blueprintId(i);
      blueprintIdBySlug.set(b.slug, id);
      // verifier rotates across experts so expert profiles show "blueprints verified".
      const verifier = b.verified ? expertId(i % EXPERTS.length) : null;
      const verifiedAt = b.verified ? new Date().toISOString() : null;

      await sql`
        insert into public.content (
          id, type, slug, author_id, source_lang, source_modality,
          visibility, moderation_state, is_editorial, tags_cache
        ) values (
          ${id}, 'solution_blueprint', ${b.slug}, ${EDITORIAL_AUTHOR_ID}, 'en', 'text',
          'public', 'visible', true, ${sql.array(b.domains)}
        )
        on conflict (slug) do nothing
      `;
      await sql`
        insert into public.content_i18n (content_id, locale, title, body_md)
        values (${id}, 'en', ${b.title}, ${b.summary})
        on conflict (content_id, locale) do update set
          title = excluded.title, body_md = excluded.body_md
      `;
      await sql`
        insert into public.solution_blueprint_details (
          content_id, tagline, methodology_md, materials_required,
          estimated_duration_days, estimated_cost_inr_min, estimated_cost_inr_max,
          estimated_volunteers_min, workflow_state, verified_by, verified_at, adopted_count
        ) values (
          ${id}, ${b.tagline}, ${methodology(b)}, ${sql.array(b.materials)},
          ${b.durationDays}, ${b.costMin}, ${b.costMax},
          ${b.volunteers}, 'active', ${verifier}, ${verifiedAt}, ${i % 4}
        )
        on conflict (content_id) do update set
          tagline = excluded.tagline, methodology_md = excluded.methodology_md,
          materials_required = excluded.materials_required,
          estimated_duration_days = excluded.estimated_duration_days,
          estimated_cost_inr_min = excluded.estimated_cost_inr_min,
          estimated_cost_inr_max = excluded.estimated_cost_inr_max,
          estimated_volunteers_min = excluded.estimated_volunteers_min,
          workflow_state = case
            when public.solution_blueprint_details.workflow_state = 'archived' then 'archived'
            else 'active' end,
          verified_by = coalesce(public.solution_blueprint_details.verified_by, excluded.verified_by),
          verified_at = coalesce(public.solution_blueprint_details.verified_at, excluded.verified_at)
      `;
      count++;

      // Deep-content blueprints: fill the free prose sections of the outline.
      // Uses the resolved content id for the slug (an existing row may predate the
      // deterministic id), so sections always attach to the row the page reads.
      // P4.17 facets live in their own module — 30 blueprints × 3 sections of
      // authored rows would triple this file for content that is edited on a
      // completely different cadence to the blueprint definitions.
      const facets = MARKETPLACE_FACETS[b.slug];

      if (b.sections || facets) {
        const [existing] = await sql<
          { id: string }[]
        >`select id from public.content where type = 'solution_blueprint' and slug = ${b.slug}`;
        const contentId = existing?.id ?? id;

        type SectionRow = {
          key: string;
          body: string;
          data: BlueprintFacetRowsV1 | Record<string, never>;
        };
        const sectionRows: SectionRow[] = Object.entries(b.sections ?? {}).map(([key, body]) => ({
          key,
          body,
          data: {},
        }));

        for (const [key, rows] of Object.entries(facets ?? {})) {
          const parsed = blueprintFacetRowsV1.safeParse(rows);
          if (!parsed.success) {
            throw new Error(
              `[${SEED_NAME}] facet rows for '${key}' on '${b.slug}' failed validation: ${parsed.error.message}`,
            );
          }
          sectionRows.push({
            key,
            body: facetRowsToMarkdown(
              parsed.data,
              FACET_GROUPING_BY_SECTION[key as FacetedSectionKey],
            ),
            data: parsed.data,
          });
        }

        for (const { key, body, data } of sectionRows) {
          const position = SECTION_POSITIONS[key];
          if (position === undefined) {
            throw new Error(`Unknown section key '${key}' on blueprint '${b.slug}'`);
          }
          await sql`
            insert into public.blueprint_sections (
              blueprint_content_id, section_key, block_kind, body_md, data,
              status, is_premium, position, created_by
            ) values (
              ${contentId}, ${key}, 'prose', ${body}, ${sql.json(data)},
              'complete', false, ${position}, ${EDITORIAL_AUTHOR_ID}
            )
            on conflict (blueprint_content_id, section_key) do update set
              body_md = excluded.body_md, status = excluded.status,
              data = excluded.data,
              position = excluded.position, is_premium = excluded.is_premium
          `;
          count++;
        }
      }
    }

    // --- "Powered by" innovator credits -----------------------------------
    for (const link of INNOVATOR_LINKS) {
      const bpId = blueprintIdBySlug.get(link.blueprint);
      const innId = innovatorIdByUsername.get(link.innovator);
      if (!bpId || !innId) continue;
      await sql`
        insert into public.blueprint_innovators (blueprint_content_id, innovator_profile_id, added_by)
        values (${bpId}, ${innId}, ${EDITORIAL_AUTHOR_ID})
        on conflict (blueprint_content_id, innovator_profile_id) do nothing
      `;
    }

    // --- Collections -------------------------------------------------------
    for (let i = 0; i < COLLECTIONS.length; i++) {
      const c = COLLECTIONS[i]!;
      const cid = collectionId(i);
      await sql`
        insert into public.blueprint_collections (id, slug, title, description_md, curated_by, status, position)
        values (${cid}, ${c.slug}, ${c.title}, ${c.description}, ${EDITORIAL_AUTHOR_ID}, 'active', ${i})
        on conflict (slug) do update set
          title = excluded.title, description_md = excluded.description_md, status = excluded.status
      `;
      // Resolve the collection id (it may already exist with a different id).
      const [row] = await sql<
        { id: string }[]
      >`select id from public.blueprint_collections where slug = ${c.slug}`;
      const resolvedId = row?.id ?? cid;
      let pos = 0;
      for (const bpSlug of c.blueprintSlugs) {
        const bpId = blueprintIdBySlug.get(bpSlug);
        if (!bpId) continue;
        await sql`
          insert into public.blueprint_collection_items (collection_id, blueprint_content_id, position, added_by)
          values (${resolvedId}, ${bpId}, ${pos}, ${EDITORIAL_AUTHOR_ID})
          on conflict (collection_id, blueprint_content_id) do update set position = excluded.position
        `;
        pos++;
      }
      count++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at = now(), ran_by = excluded.ran_by, row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });
    const gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    fs.writeFileSync(
      path.join(manifestDir, `marketplace-demo.${env}.${gitSha}.json`),
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          experts: EXPERTS.length,
          innovators: INNOVATORS.length,
          blueprints: BLUEPRINTS.length,
          deepSectionBlueprints: BLUEPRINTS.filter((b) => b.sections).length,
          collections: COLLECTIONS.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${EXPERTS.length} experts, ${INNOVATORS.length} innovators, ` +
        `${BLUEPRINTS.length} blueprints (${BLUEPRINTS.filter((b) => b.sections).length} with deep prose, ` +
        `${BLUEPRINTS.filter((b) => MARKETPLACE_FACETS[b.slug]).length} with participation facets), ` +
        `${COLLECTIONS.length} collections.`,
    );
  } finally {
    await sql.end();
  }
}

// Same guard as pilot-geographies-v2: importing this module (from a test) must
// not connect to a database or run the seed.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
