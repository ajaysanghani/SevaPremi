/**
 * Pilot geography pack v2 (P4.1.1).
 *
 * Deepens the P4.1 pilot geography with ~16 new nodes (real LGD-plausible
 * subdivisions/settlements) and classifies ~24 rows via
 * `metadata.classification` (LocalityClassificationV1) + `archetype`. See
 * .claude/plans/p4.1.1-location-classification-and-pilot-seeds.md §8.
 *
 * Existing-row ids below were verified read-only against Test
 * (gjwjltwyiowqmaiothqo) on 2026-07-03 — see the plan's chunk-3 pre-check.
 * IDs never change; `path` is trigger-built
 * (`localities_build_path`/`localities_repath_subtree`,
 * 20260703000001_p4_1_location_hierarchy_v2.sql) — never hand-written here.
 *
 * Population figures are Census 2011 town/village figures verified via web
 * search at implementation, EXCEPT Pune (city), Jaipur, and Guwahati, whose
 * 2011 municipal-boundary figures undersell their current metro scale — for
 * these three, a rounded 2020s urban-agglomeration estimate is used instead
 * (Jaipur per plan §12 Q6's explicit recommended default; Pune/Guwahati for
 * consistency with the plan's unflagged `metro_city`/`10l-40l` assumptions).
 * `population_band` is always *derived* via `bandFromEstimate()`, never
 * hand-typed, so the stored band can never drift from the stored estimate.
 *
 * No aspirational-district designations are seeded: NITI Aayog list
 * membership could not be confirmed per-district from a reliable source at
 * implementation, and the plan's own fallback is "seed only what's
 * confirmed" — see plan §8 note.
 *
 * canonical_url_path / locality_disambiguations: the P2.11.1 catch-all
 * route was never implemented (the live hub still resolves by bare `slug`
 * — apps/web/lib/localities/resolve-locality.ts) and canonical_url_path is
 * NULL on all 42 existing rows today. This seed does NOT start populating
 * it broadly. The two renames below (bengaluru-ward→koramangala,
 * pune-ward→aundh) are the one case with a genuine "old URL must still
 * resolve" need, so — and only for those two — canonical_url_path is
 * regenerated from the post-reparent `path` and a `locality_disambiguations`
 * redirect row is inserted, ready for whenever P2.11.1 ships.
 *
 * Idempotent: node inserts use ON CONFLICT (id) DO NOTHING; upgrades are
 * slug-guarded (accept old-or-already-migrated slug) so a re-run is a
 * no-op; classification UPDATEs are plain idempotent SETs.
 *
 * Run (AFTER taxonomy-rural-expansion — affinity/category references,
 * though this seed itself only touches localities + locality_disambiguations):
 *   pnpm --filter @sevapremi/db seed:pilot-geographies-v2        (Test)
 *   pnpm --filter @sevapremi/db seed:pilot-geographies-v2:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import {
  LocalityClassificationV1Schema,
  bandFromEstimate,
  type LocalityClassificationV1,
  type Economy,
  type Terrain,
  type Designation,
  type ClimateRisk,
  type PopulationBand,
  type Archetype,
} from '@sevapremi/validators';

const SEED_NAME = 'pilot-geographies-v2';
const SEED_DATE = '2026-07-03';

// ---------------------------------------------------------------------------
// Existing row ids (verified read-only against Test, 2026-07-03).
// ---------------------------------------------------------------------------
const EXISTING = {
  india: 'aa000000-0000-0000-0000-000000000001',
  viluppuram: 'a2000000-0000-0000-0000-000000000001',
  tiruvannamalaiDistrict: 'a2000000-0000-0000-0000-000000000002',
  kangra: 'a2000000-0000-0000-0000-000000000003',
  kamrupMetropolitan: 'a2000000-0000-0000-0000-000000000004',
  jaipurDistrict: 'a2000000-0000-0000-0000-000000000005',
  bengaluruUrban: 'a2000000-0000-0000-0000-000000000006',
  puneDistrict: 'a2000000-0000-0000-0000-000000000007',
  mumbaiCity: 'a2000000-0000-0000-0000-000000000008',
  surendranagar: 'a2000000-0000-0000-0000-000000000009',
  meghalaya: '10000000-0000-0000-0000-000000000006',
  nagaland: '10000000-0000-0000-0000-000000000007',
  auroville: '10000000-0000-0000-0000-000000000001',
  tiruvannamalai: '10000000-0000-0000-0000-000000000002',
  dharamshala: '10000000-0000-0000-0000-000000000003',
  bir: '10000000-0000-0000-0000-000000000004',
  guwahati: '10000000-0000-0000-0000-000000000005',
  patdiBlock: '10000000-0000-0000-0000-000000000008',
  bengaluruWard: '10000000-0000-0000-0000-000000000009',
  puneWard: '10000000-0000-0000-0000-000000000010',
  mumbaiWard: '10000000-0000-0000-0000-000000000011',
  jaipur: '10000000-0000-0000-0000-000000000012',
  dharamshalaTehsil: 'b1000000-0000-0000-0000-000000000001',
  saaligVillage: 'b1000000-0000-0000-0000-000000000004',
  sidhbariVillage: 'b1000000-0000-0000-0000-000000000006',
  mumbaiSuburban: 'b2000000-0000-0000-0000-000000000001',
  mumbaiMetro: 'b2000000-0000-0000-0000-000000000003',
  borivaliEast: 'b2000000-0000-0000-0000-000000000004',
  borivaliWest: 'b2000000-0000-0000-0000-000000000005',
} as const;

// ---------------------------------------------------------------------------
// New node ids — c-prefix, extending the a/b deterministic scheme.
// ---------------------------------------------------------------------------
const NEW = {
  vanur: 'c0000000-0000-0000-0000-000000000001',
  baijnathTehsil: 'c0000000-0000-0000-0000-000000000002',
  mcleodGanj: 'c0000000-0000-0000-0000-000000000003',
  billing: 'c0000000-0000-0000-0000-000000000004',
  beltola: 'c0000000-0000-0000-0000-000000000005',
  eastKhasiHills: 'c0000000-0000-0000-0000-000000000006',
  shillong: 'c0000000-0000-0000-0000-000000000007',
  pynursla: 'c0000000-0000-0000-0000-000000000008',
  mawlynnong: 'c0000000-0000-0000-0000-000000000009',
  kohimaDistrict: 'c0000000-0000-0000-0000-000000000010',
  kohima: 'c0000000-0000-0000-0000-000000000011',
  khonoma: 'c0000000-0000-0000-0000-000000000012',
  bengaluru: 'c0000000-0000-0000-0000-000000000013',
  puneCity: 'c0000000-0000-0000-0000-000000000014',
  patdi: 'c0000000-0000-0000-0000-000000000015',
  kharaghoda: 'c0000000-0000-0000-0000-000000000016',
} as const;

interface NewNode {
  id: string;
  slug: string;
  layer: string;
  name: string;
  parentId: string;
  lat: number;
  lng: number;
  lgdCode?: string;
}

// Phase 1 — new nodes whose parent already exists (no dependency on
// anything else in this file). Safe to insert first.
const PHASE1_NODES: NewNode[] = [
  {
    id: NEW.vanur,
    slug: 'vanur',
    layer: 'subdistrict',
    name: 'Vanur',
    parentId: EXISTING.viluppuram,
    lat: 11.9667,
    lng: 79.5667,
  },
  {
    id: NEW.baijnathTehsil,
    slug: 'baijnath-tehsil',
    layer: 'subdistrict',
    name: 'Baijnath Tehsil',
    parentId: EXISTING.kangra,
    lat: 32.05,
    lng: 76.65,
  },
  {
    id: NEW.eastKhasiHills,
    slug: 'east-khasi-hills',
    layer: 'district',
    name: 'East Khasi Hills',
    parentId: EXISTING.meghalaya,
    lat: 25.5788,
    lng: 91.8933,
  },
  {
    id: NEW.kohimaDistrict,
    slug: 'kohima-district',
    layer: 'district',
    name: 'Kohima District',
    parentId: EXISTING.nagaland,
    lat: 25.6751,
    lng: 94.1086,
  },
  {
    id: NEW.bengaluru,
    slug: 'bengaluru',
    layer: 'metro_city',
    name: 'Bengaluru',
    parentId: EXISTING.bengaluruUrban,
    lat: 12.9716,
    lng: 77.5946,
  },
  {
    id: NEW.puneCity,
    slug: 'pune-city',
    layer: 'metro_city',
    name: 'Pune',
    parentId: EXISTING.puneDistrict,
    lat: 18.5204,
    lng: 73.8567,
  },
  {
    id: NEW.beltola,
    slug: 'beltola',
    layer: 'suburb',
    name: 'Beltola',
    parentId: EXISTING.guwahati,
    lat: 26.1181,
    lng: 91.7898,
  },
  {
    id: NEW.patdi,
    slug: 'patdi',
    layer: 'town',
    name: 'Patdi',
    parentId: EXISTING.patdiBlock,
    lat: 23.3667,
    lng: 71.7333,
  },
  {
    id: NEW.kharaghoda,
    slug: 'kharaghoda',
    layer: 'village',
    name: 'Kharaghoda',
    parentId: EXISTING.patdiBlock,
    lat: 23.2,
    lng: 71.75,
  },
];

// Phase 2 — new nodes that hang off a Phase-1 node, or off an existing row
// that Phase-2's UPGRADES step below has just reparented/relayered.
const PHASE2_NODES: NewNode[] = [
  {
    id: NEW.mcleodGanj,
    slug: 'mcleod-ganj',
    layer: 'suburb',
    name: 'McLeod Ganj',
    parentId: EXISTING.dharamshala,
    lat: 32.2427,
    lng: 76.3234,
  },
  {
    id: NEW.billing,
    slug: 'billing',
    layer: 'hamlet',
    name: 'Billing',
    parentId: EXISTING.bir,
    lat: 32.04,
    lng: 76.73,
  },
  {
    id: NEW.shillong,
    slug: 'shillong',
    layer: 'city',
    name: 'Shillong',
    parentId: NEW.eastKhasiHills,
    lat: 25.5788,
    lng: 91.8933,
  },
  {
    id: NEW.pynursla,
    slug: 'pynursla',
    layer: 'block',
    name: 'Pynursla',
    parentId: NEW.eastKhasiHills,
    lat: 25.3167,
    lng: 91.9333,
  },
  {
    id: NEW.kohima,
    slug: 'kohima',
    layer: 'city',
    name: 'Kohima',
    parentId: NEW.kohimaDistrict,
    lat: 25.6751,
    lng: 94.1086,
  },
  {
    id: NEW.khonoma,
    slug: 'khonoma',
    layer: 'village',
    name: 'Khonoma',
    parentId: NEW.kohimaDistrict,
    lat: 25.648,
    lng: 94.018,
  },
];

// Phase 3 — depends on a Phase-2 node (Pynursla).
const PHASE3_NODES: NewNode[] = [
  {
    id: NEW.mawlynnong,
    slug: 'mawlynnong',
    layer: 'village',
    name: 'Mawlynnong',
    parentId: NEW.pynursla,
    lat: 25.201,
    lng: 91.8801,
  },
];

// ---------------------------------------------------------------------------
// Upgrades to existing rows (id-preserving; slug-guarded for idempotency —
// the guard accepts either the pre-migration or already-migrated slug, so a
// second run is a safe no-op instead of failing to match).
// ---------------------------------------------------------------------------
interface Upgrade {
  id: string;
  acceptSlugs: string[];
  setSlug?: string;
  setName?: string;
  setLayer?: string;
  setParentId?: string;
  setIsActive?: boolean;
  note: string;
}

const UPGRADES: Upgrade[] = [
  {
    id: EXISTING.auroville,
    acceptSlugs: ['auroville'],
    setLayer: 'town',
    setParentId: NEW.vanur,
    note: 'city → town; reparent Viluppuram → Vanur (real taluk)',
  },
  {
    id: EXISTING.bir,
    acceptSlugs: ['bir'],
    setLayer: 'village',
    setParentId: NEW.baijnathTehsil,
    note: 'city → village; reparent Kangra → Baijnath Tehsil (real tehsil)',
  },
  {
    id: EXISTING.dharamshala,
    acceptSlugs: ['dharamshala'],
    setParentId: EXISTING.dharamshalaTehsil,
    note: 'reparent Kangra district → Dharamshala Tehsil; layer stays city (MC, winter capital)',
  },
  {
    id: EXISTING.bengaluruWard,
    acceptSlugs: ['bengaluru-ward', 'koramangala'],
    setSlug: 'koramangala',
    setName: 'Koramangala',
    setLayer: 'suburb',
    setParentId: NEW.bengaluru,
    note: 'placeholder upgrade: locality → suburb, renamed + reparented to the new Bengaluru metro node',
  },
  {
    id: EXISTING.puneWard,
    acceptSlugs: ['pune-ward', 'aundh'],
    setSlug: 'aundh',
    setName: 'Aundh',
    setLayer: 'suburb',
    setParentId: NEW.puneCity,
    note: 'placeholder upgrade: locality → suburb, renamed + reparented to the new Pune city node',
  },
  {
    id: EXISTING.mumbaiWard,
    acceptSlugs: ['mumbai-ward'],
    setIsActive: false,
    note: 'superseded by the real Borivali chain; FKs left intact (Mumbai spans two districts)',
  },
];

// Renames needing a canonical_url_path regen + locality_disambiguations
// redirect for the old short slug (see file header — the only two rows
// where an existing published slug stops resolving).
const RENAME_REDIRECTS = [
  { id: EXISTING.bengaluruWard, oldSlug: 'bengaluru-ward' },
  { id: EXISTING.puneWard, oldSlug: 'pune-ward' },
] as const;

// ---------------------------------------------------------------------------
// Classification — validated through LocalityClassificationV1Schema at
// build time (module load), failing loudly on any parse error.
// ---------------------------------------------------------------------------
type ClassificationDraft = {
  population_estimate?: number;
  population_year?: number;
  population_band?: PopulationBand;
  economies?: Economy[];
  terrain?: Terrain;
  designations?: Designation[];
  climate_risks?: ClimateRisk[];
};

interface ClassificationRow {
  id: string;
  slug: string;
  draft: ClassificationDraft;
  archetype: Archetype;
}

const CLASSIFICATIONS_RAW: ClassificationRow[] = [
  {
    id: EXISTING.mumbaiMetro,
    slug: 'mumbai',
    draft: {
      population_estimate: 12_442_373,
      population_year: 2011,
      economies: ['trade-commerce', 'services', 'manufacturing'],
      terrain: 'coastal',
      climate_risks: ['flood-prone'],
    },
    archetype: 'metro-megacity',
  },
  {
    id: NEW.bengaluru,
    slug: 'bengaluru',
    draft: {
      population_estimate: 8_443_675,
      population_year: 2011,
      economies: ['it-technology', 'services', 'education'],
      terrain: 'plateau',
      climate_risks: ['water-stressed'],
    },
    archetype: 'it-education-metro',
  },
  {
    id: NEW.puneCity,
    slug: 'pune-city',
    draft: {
      population_estimate: 7_400_000,
      population_year: 2024,
      economies: ['it-technology', 'education', 'manufacturing'],
      terrain: 'plateau',
    },
    archetype: 'it-education-metro',
  },
  {
    id: EXISTING.jaipur,
    slug: 'jaipur',
    draft: {
      population_estimate: 4_100_000,
      population_year: 2024,
      economies: ['trade-commerce', 'tourism', 'handicrafts-artisan'],
      terrain: 'plains',
      designations: ['heritage-city', 'smart-city'],
      climate_risks: ['heatwave-prone', 'water-stressed'],
    },
    archetype: 'heritage-trade-city',
  },
  {
    id: EXISTING.guwahati,
    slug: 'guwahati',
    draft: {
      population_estimate: 1_100_000,
      population_year: 2024,
      economies: ['trade-commerce', 'services', 'government-administration'],
      terrain: 'riverine-wetland',
      designations: ['smart-city'],
      climate_risks: ['flood-prone', 'seismic-zone-4-5'],
    },
    archetype: 'gateway-metro',
  },
  {
    id: EXISTING.tiruvannamalai,
    slug: 'tiruvannamalai',
    draft: {
      population_estimate: 145_278,
      population_year: 2011,
      economies: ['pilgrimage-spiritual', 'trade-commerce', 'agriculture'],
      terrain: 'plains',
      designations: ['pilgrimage-centre'],
      climate_risks: ['drought-prone', 'water-stressed'],
    },
    archetype: 'temple-town',
  },
  {
    id: NEW.shillong,
    slug: 'shillong',
    draft: {
      population_estimate: 143_229,
      population_year: 2011,
      economies: ['government-administration', 'education', 'tourism'],
      terrain: 'plateau',
      designations: ['smart-city', 'sixth-schedule-area'],
      climate_risks: ['seismic-zone-4-5'],
    },
    archetype: 'hill-station-town',
  },
  {
    id: NEW.kohima,
    slug: 'kohima',
    draft: {
      population_estimate: 99_039,
      population_year: 2011,
      economies: ['government-administration', 'trade-commerce'],
      terrain: 'hill',
      climate_risks: ['seismic-zone-4-5', 'landslide-prone'],
    },
    archetype: 'hill-capital-city',
  },
  {
    id: EXISTING.dharamshala,
    slug: 'dharamshala',
    draft: {
      population_estimate: 30_764,
      population_year: 2011,
      economies: ['tourism', 'government-administration', 'education'],
      terrain: 'himalayan-mountain',
      designations: ['smart-city', 'hill-station'],
      climate_risks: ['seismic-zone-4-5', 'landslide-prone'],
    },
    archetype: 'hill-station-town',
  },
  {
    id: NEW.patdi,
    slug: 'patdi',
    draft: {
      population_estimate: 17_725,
      population_year: 2011,
      economies: ['salt-production', 'agriculture', 'trade-commerce'],
      terrain: 'salt-marsh-rann',
      climate_risks: ['drought-prone', 'heatwave-prone'],
    },
    archetype: 'salt-pan-settlement',
  },
  {
    id: NEW.kharaghoda,
    slug: 'kharaghoda',
    draft: {
      population_estimate: 11_944,
      population_year: 2011,
      economies: ['salt-production'],
      terrain: 'salt-marsh-rann',
      climate_risks: ['drought-prone', 'heatwave-prone'],
    },
    archetype: 'salt-pan-settlement',
  },
  {
    id: EXISTING.auroville,
    slug: 'auroville',
    draft: {
      population_estimate: 3_296,
      population_year: 2025,
      economies: ['education', 'tourism', 'handicrafts-artisan'],
      terrain: 'coastal',
      designations: ['intentional-community'],
      climate_risks: ['cyclone-prone'],
    },
    archetype: 'intentional-township',
  },
  {
    id: EXISTING.bir,
    slug: 'bir',
    draft: {
      population_estimate: 815,
      population_year: 2011,
      economies: ['tourism', 'agriculture', 'pilgrimage-spiritual'],
      terrain: 'himalayan-mountain',
      climate_risks: ['landslide-prone'],
    },
    archetype: 'adventure-tourism-village',
  },
  {
    id: NEW.khonoma,
    slug: 'khonoma',
    draft: {
      population_estimate: 1_943,
      population_year: 2011,
      economies: ['agriculture', 'forestry-forest-produce', 'tourism'],
      terrain: 'hill',
    },
    archetype: 'tribal-heritage-village',
  },
  {
    id: EXISTING.sidhbariVillage,
    slug: 'sidhbari',
    draft: {
      population_band: '1k-10k',
      economies: ['agriculture', 'education'],
      terrain: 'himalayan-mountain',
    },
    archetype: 'himalayan-farm-village',
  },
  {
    id: NEW.mawlynnong,
    slug: 'mawlynnong',
    draft: {
      population_estimate: 414,
      population_year: 2011,
      economies: ['agriculture', 'tourism'],
      terrain: 'plateau',
      designations: ['sixth-schedule-area'],
    },
    archetype: 'tribal-heritage-village',
  },
  {
    id: EXISTING.saaligVillage,
    slug: 'saalig',
    draft: {
      population_band: 'under-1k',
      economies: ['agriculture', 'dairy-livestock'],
      terrain: 'himalayan-mountain',
    },
    archetype: 'himalayan-farm-village',
  },
  {
    id: NEW.billing,
    slug: 'billing',
    draft: {
      population_band: 'under-1k',
      economies: ['tourism'],
      terrain: 'himalayan-mountain',
    },
    archetype: 'remote-hamlet',
  },
  // Light classification (band + archetype='metro-suburb' only — no
  // economies/terrain/designations/climate_risks; no population_estimate,
  // since no verified figure exists for these sub-city areas).
  {
    id: EXISTING.bengaluruWard,
    slug: 'koramangala',
    draft: { population_band: '1l-10l' },
    archetype: 'metro-suburb',
  },
  {
    id: EXISTING.puneWard,
    slug: 'aundh',
    draft: { population_band: '1l-10l' },
    archetype: 'metro-suburb',
  },
  {
    id: EXISTING.borivaliEast,
    slug: 'borivali-east',
    draft: { population_band: '1l-10l' },
    archetype: 'metro-suburb',
  },
  {
    id: EXISTING.borivaliWest,
    slug: 'borivali-west',
    draft: { population_band: '1l-10l' },
    archetype: 'metro-suburb',
  },
  {
    id: NEW.mcleodGanj,
    slug: 'mcleod-ganj',
    // Was '5k-20k', which straddled the new 10k Village/Town boundary, so this
    // could not be converted mechanically. Read as a Town: McLeod Ganj is
    // Dharamshala's main tourist suburb and the parent city is 30,764. Replace
    // with a `population_estimate` the day a verified figure exists.
    draft: { population_band: '10k-1l' },
    archetype: 'metro-suburb',
  },
  {
    id: NEW.beltola,
    slug: 'beltola',
    draft: { population_band: '10k-1l' },
    archetype: 'metro-suburb',
  },
];

// Derive population_band from population_estimate wherever an estimate is
// given, so the two can never drift apart; validate every object through
// the registry schema now — fail loudly (at import time) on any error.
export const CLASSIFICATIONS: Array<{
  id: string;
  slug: string;
  archetype: Archetype;
  classification: LocalityClassificationV1;
}> = CLASSIFICATIONS_RAW.map((row) => {
  const populationBand =
    row.draft.population_estimate !== undefined
      ? bandFromEstimate(row.draft.population_estimate)
      : row.draft.population_band;

  const candidate = {
    v: 1,
    classified_by: 'seed',
    classified_at: SEED_DATE,
    ...row.draft,
    population_band: populationBand,
  };

  const parsed = LocalityClassificationV1Schema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error(
      `[${SEED_NAME}] classification for '${row.slug}' (${row.id}) failed validation: ${parsed.error.message}`,
    );
  }

  return { id: row.id, slug: row.slug, archetype: row.archetype, classification: parsed.data };
});

// Exported for chunk-3 cross-tests.
export { PHASE1_NODES, PHASE2_NODES, PHASE3_NODES, UPGRADES, EXISTING, NEW };

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');
  const isLive = process.env.SEED_LIVE === '1';
  const sql = postgres(databaseUrl);

  try {
    let nodesInserted = 0;

    for (const node of PHASE1_NODES) {
      const res = await sql`
        insert into public.localities (id, slug, layer, name, parent_id, lgd_code, center)
        values (
          ${node.id}, ${node.slug}, ${node.layer}, ${node.name}, ${node.parentId},
          ${node.lgdCode ?? null},
          ST_MakePoint(${node.lng}, ${node.lat})::geography
        )
        on conflict (id) do nothing
      `;
      nodesInserted += res.count;
    }
    console.info(`[${SEED_NAME}] Phase 1: ${PHASE1_NODES.length} nodes processed`);

    let upgraded = 0;
    for (const u of UPGRADES) {
      const res = await sql`
        update public.localities
        set
          slug = coalesce(${u.setSlug ?? null}, slug),
          name = coalesce(${u.setName ?? null}, name),
          layer = coalesce(${u.setLayer ?? null}, layer),
          parent_id = coalesce(${u.setParentId ?? null}, parent_id),
          is_active = coalesce(${u.setIsActive ?? null}, is_active)
        where id = ${u.id} and slug = any(${sql.array(u.acceptSlugs)})
      `;
      upgraded += res.count;
    }
    console.info(
      `[${SEED_NAME}] Upgrades: ${upgraded}/${UPGRADES.length} applied (or already applied)`,
    );

    for (const node of PHASE2_NODES) {
      const res = await sql`
        insert into public.localities (id, slug, layer, name, parent_id, lgd_code, center)
        values (
          ${node.id}, ${node.slug}, ${node.layer}, ${node.name}, ${node.parentId},
          ${node.lgdCode ?? null},
          ST_MakePoint(${node.lng}, ${node.lat})::geography
        )
        on conflict (id) do nothing
      `;
      nodesInserted += res.count;
    }
    console.info(`[${SEED_NAME}] Phase 2: ${PHASE2_NODES.length} nodes processed`);

    for (const node of PHASE3_NODES) {
      const res = await sql`
        insert into public.localities (id, slug, layer, name, parent_id, lgd_code, center)
        values (
          ${node.id}, ${node.slug}, ${node.layer}, ${node.name}, ${node.parentId},
          ${node.lgdCode ?? null},
          ST_MakePoint(${node.lng}, ${node.lat})::geography
        )
        on conflict (id) do nothing
      `;
      nodesInserted += res.count;
    }
    console.info(`[${SEED_NAME}] Phase 3: ${PHASE3_NODES.length} nodes processed`);

    // canonical_url_path regen + disambiguation redirects for the 2 renames
    // (path is already fresh from the UPGRADES reparent above).
    for (const r of RENAME_REDIRECTS) {
      await sql`
        update public.localities
        set canonical_url_path = array_to_string(path, '/')
        where id = ${r.id}
      `;
      await sql`
        insert into public.locality_disambiguations (short_slug, resolution, canonical_path)
        select ${r.oldSlug}, 'redirect', canonical_url_path
        from public.localities where id = ${r.id}
        on conflict (short_slug) do update set
          canonical_path = excluded.canonical_path,
          resolution     = excluded.resolution,
          updated_at     = now()
      `;
    }
    console.info(`[${SEED_NAME}] ${RENAME_REDIRECTS.length} disambiguation redirects upserted`);

    let classified = 0;
    for (const c of CLASSIFICATIONS) {
      const res = await sql`
        update public.localities
        set
          metadata = jsonb_set(coalesce(metadata, '{}'::jsonb), '{classification}', ${sql.json(c.classification)}, true),
          archetype = ${c.archetype}
        where id = ${c.id}
      `;
      classified += res.count;
    }
    console.info(
      `[${SEED_NAME}] Classification: ${classified}/${CLASSIFICATIONS.length} rows updated`,
    );

    const ranBy = isLive ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${nodesInserted + classified})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });
    let gitSha = 'unknown';
    try {
      gitSha = execSync('git rev-parse --short HEAD', { stdio: ['pipe', 'pipe', 'pipe'] })
        .toString()
        .trim();
    } catch {
      /* ignore */
    }
    const env = isLive ? 'live' : 'test';
    fs.writeFileSync(
      path.join(manifestDir, `${SEED_NAME}.${env}.${gitSha}.json`),
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          nodesInserted,
          upgraded,
          classified,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[${SEED_NAME}] complete — ${nodesInserted} nodes inserted, ${classified} rows classified`,
    );
  } finally {
    await sql.end();
  }
}

// Only run when invoked directly (`tsx pilot-geographies-v2.ts`), not when
// imported by cross-tests.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
