/**
 * P4.1 Location Hierarchy v2 (ADR 016) — seed data.
 *
 * Two full-depth pilot chains that exercise the widened 23-value taxonomy end
 * to end, plus a legacy-layer reclassification data-fix (founder decision #3,
 * plan §10/§14). `path` is trigger-built by `localities_build_path()`
 * (20260703000001_p4_1_location_hierarchy_v2.sql) — do NOT set it here.
 *
 * Chain 1 (rural, administrative → local_body): Kangra (existing district) →
 *   Dharamshala Tehsil (subdistrict) → Dharamshala Block (block) →
 *   Andrad / Sidhbari (gram_panchayat) → Saalig / Sidhbari (village).
 * Chain 2 (urban, administrative → settlement → subdivision): Maharashtra
 *   (existing state) → Mumbai Suburban (district) → Borivali (subdistrict) →
 *   Mumbai (metro_city) → Borivali East/West (suburb) → a ward + a locality.
 *
 * Reclassification: only `patdi-block` carries a legacy layer value
 * (`sub_region`) in the codebase's seed source of truth
 * (pilot-localities.ts). The plan's manual-review query
 * (`select slug, layer from localities where layer in
 * ('area_cluster','sub_region','neighbourhood','macro_region')`) should be
 * re-run against Test before Session B deploy in case editorial/admin
 * actions since P3.11 changed other rows — this script's UPDATE is guarded
 * on the expected current value so it is a safe no-op either way.
 *
 * Idempotent: locality inserts use ON CONFLICT (id) DO NOTHING; the
 * reclassification UPDATE is guarded on the expected prior layer value.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:location-hierarchy-v2        (Test)
 *   pnpm --filter @sevapremi/db seed:location-hierarchy-v2:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'locality-hierarchy-v2';

// Existing rows this seed hangs new nodes off — deterministic IDs from
// pilot-localities.ts / locality-hierarchy.ts (Session A1 introduced no new
// India/state/district rows).
const EXISTING = {
  kangraDistrictId: 'a2000000-0000-0000-0000-000000000003',
  maharashtraStateId: 'a1000000-0000-0000-0000-000000000006',
};

interface LocalitySeed {
  id: string;
  slug: string;
  layer: string;
  name: string;
  parentId: string;
  lat: number;
  lng: number;
  lgdCode?: string;
}

// ---------------------------------------------------------------------------
// Chain 1 — rural: Kangra → Dharamshala Tehsil → Dharamshala Block →
//           {Andrad, Sidhbari} Gram Panchayat → {Saalig, Sidhbari} village.
// ---------------------------------------------------------------------------
const DHARAMSHALA_TEHSIL_ID = 'b1000000-0000-0000-0000-000000000001';
const DHARAMSHALA_BLOCK_ID = 'b1000000-0000-0000-0000-000000000002';
const ANDRAD_GP_ID = 'b1000000-0000-0000-0000-000000000003';
const SAALIG_VILLAGE_ID = 'b1000000-0000-0000-0000-000000000004';
const SIDHBARI_GP_ID = 'b1000000-0000-0000-0000-000000000005';
const SIDHBARI_VILLAGE_ID = 'b1000000-0000-0000-0000-000000000006';

const RURAL_CHAIN: LocalitySeed[] = [
  {
    id: DHARAMSHALA_TEHSIL_ID,
    slug: 'dharamshala-tehsil',
    layer: 'subdistrict',
    name: 'Dharamshala Tehsil',
    parentId: EXISTING.kangraDistrictId,
    lat: 32.22,
    lng: 76.32,
    lgdCode: '1046',
  },
  {
    id: DHARAMSHALA_BLOCK_ID,
    slug: 'dharamshala-block',
    layer: 'block',
    name: 'Dharamshala Block',
    parentId: DHARAMSHALA_TEHSIL_ID,
    lat: 32.22,
    lng: 76.32,
  },
  {
    id: ANDRAD_GP_ID,
    slug: 'andrad',
    layer: 'gram_panchayat',
    name: 'Andrad Gram Panchayat',
    parentId: DHARAMSHALA_BLOCK_ID,
    lat: 32.25,
    lng: 76.34,
  },
  {
    id: SAALIG_VILLAGE_ID,
    slug: 'saalig',
    layer: 'village',
    name: 'Saalig',
    parentId: ANDRAD_GP_ID,
    lat: 32.26,
    lng: 76.35,
  },
  {
    id: SIDHBARI_GP_ID,
    slug: 'sidhbari-gram-panchayat',
    layer: 'gram_panchayat',
    name: 'Sidhbari Gram Panchayat',
    parentId: DHARAMSHALA_BLOCK_ID,
    lat: 32.16,
    lng: 76.33,
  },
  {
    id: SIDHBARI_VILLAGE_ID,
    slug: 'sidhbari',
    layer: 'village',
    name: 'Sidhbari',
    parentId: SIDHBARI_GP_ID,
    lat: 32.16,
    lng: 76.33,
  },
];

// ---------------------------------------------------------------------------
// Chain 2 — urban: Maharashtra → Mumbai Suburban → Borivali (taluka) →
//           Mumbai (metro_city) → Borivali East/West → ward + locality.
// ---------------------------------------------------------------------------
const MUMBAI_SUBURBAN_ID = 'b2000000-0000-0000-0000-000000000001';
const BORIVALI_TALUKA_ID = 'b2000000-0000-0000-0000-000000000002';
const MUMBAI_METRO_ID = 'b2000000-0000-0000-0000-000000000003';
const BORIVALI_EAST_ID = 'b2000000-0000-0000-0000-000000000004';
const BORIVALI_WEST_ID = 'b2000000-0000-0000-0000-000000000005';
const BORIVALI_WARD_7_ID = 'b2000000-0000-0000-0000-000000000006';
const RAJENDRA_NAGAR_ID = 'b2000000-0000-0000-0000-000000000007';

const METRO_CHAIN: LocalitySeed[] = [
  {
    id: MUMBAI_SUBURBAN_ID,
    slug: 'mumbai-suburban',
    layer: 'district',
    name: 'Mumbai Suburban',
    parentId: EXISTING.maharashtraStateId,
    lat: 19.15,
    lng: 72.86,
    lgdCode: '517',
  },
  {
    id: BORIVALI_TALUKA_ID,
    slug: 'borivali',
    layer: 'subdistrict',
    name: 'Borivali Taluka',
    parentId: MUMBAI_SUBURBAN_ID,
    lat: 19.23,
    lng: 72.86,
    lgdCode: '4136',
  },
  {
    id: MUMBAI_METRO_ID,
    slug: 'mumbai',
    layer: 'metro_city',
    name: 'Mumbai',
    parentId: BORIVALI_TALUKA_ID,
    lat: 19.076,
    lng: 72.8777,
  },
  {
    id: BORIVALI_EAST_ID,
    slug: 'borivali-east',
    layer: 'suburb',
    name: 'Borivali East',
    parentId: MUMBAI_METRO_ID,
    lat: 19.2288,
    lng: 72.8656,
  },
  {
    id: BORIVALI_WEST_ID,
    slug: 'borivali-west',
    layer: 'suburb',
    name: 'Borivali West',
    parentId: MUMBAI_METRO_ID,
    lat: 19.2323,
    lng: 72.8567,
  },
  {
    id: BORIVALI_WARD_7_ID,
    slug: 'borivali-ward-7',
    layer: 'ward',
    name: 'Ward 7',
    parentId: BORIVALI_EAST_ID,
    lat: 19.2288,
    lng: 72.8656,
  },
  {
    id: RAJENDRA_NAGAR_ID,
    slug: 'rajendra-nagar-borivali',
    layer: 'locality',
    name: 'Rajendra Nagar',
    parentId: BORIVALI_EAST_ID,
    lat: 19.229,
    lng: 72.868,
  },
];

const ALL_LOCALITIES = [...RURAL_CHAIN, ...METRO_CHAIN];

// Guarded reclassification (founder decision #3): only flips rows still at
// the expected legacy value, so a re-run or a since-changed row is a no-op.
const RECLASSIFICATIONS = [
  { slug: 'patdi-block', fromLayer: 'sub_region', toLayer: 'block' },
] as const;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');
  const isLive = process.env.SEED_LIVE === '1';
  const sql = postgres(databaseUrl);

  try {
    let inserted = 0;
    for (const loc of ALL_LOCALITIES) {
      const res = await sql`
        insert into public.localities (id, slug, layer, name, parent_id, lgd_code, center)
        values (
          ${loc.id}, ${loc.slug}, ${loc.layer}, ${loc.name}, ${loc.parentId},
          ${loc.lgdCode ?? null},
          ST_MakePoint(${loc.lng}, ${loc.lat})::geography
        )
        on conflict (id) do nothing
      `;
      inserted += res.count;
    }

    let reclassified = 0;
    for (const r of RECLASSIFICATIONS) {
      const res = await sql`
        update public.localities
        set layer = ${r.toLayer}
        where slug = ${r.slug} and layer = ${r.fromLayer}
      `;
      reclassified += res.count;
    }

    console.info(
      `[${SEED_NAME}] ${inserted}/${ALL_LOCALITIES.length} localities inserted; ${reclassified} reclassified (env=${isLive ? 'live' : 'test'})`,
    );

    const ranBy = isLive ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${inserted})
      on conflict (seed_name) do update set
        ran_at = now(), ran_by = excluded.ran_by, row_count = excluded.row_count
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
    fs.writeFileSync(
      path.join(manifestDir, `${SEED_NAME}.${isLive ? 'live' : 'test'}.${gitSha}.json`),
      JSON.stringify({
        seed: SEED_NAME,
        env: isLive ? 'live' : 'test',
        sha: gitSha,
        inserted,
        reclassified,
      }),
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
