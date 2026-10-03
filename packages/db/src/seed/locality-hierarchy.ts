/**
 * Backfill the pilot localities' ancestry so State / District facets work.
 *
 * The pilot-localities seed inserts leaf localities (cities/wards) with no
 * parent_id and an empty `path`. There is no path-building trigger, and no
 * state/district rows exist for most pilots — so circles_for_format() resolves
 * state_slug / district_slug to null and the State/District filter is empty.
 *
 * This seed creates the missing country → state → district rows and wires
 * parent_id + the denormalised `path` (ancestry slug array) on every pilot
 * locality. circles_for_format() matches `layer='state'/'district' AND
 * slug = any(leaf.path)`, so each leaf's path must contain its state + district
 * slug and those rows must exist.
 *
 * Idempotent: inserts use ON CONFLICT (id) DO NOTHING; path/parent updates are
 * deterministic (same values every run).
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:locality-hierarchy        (Test)
 *   pnpm --filter @sevapremi/db seed:locality-hierarchy:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'locality-hierarchy-v1';

const INDIA = {
  id: 'aa000000-0000-0000-0000-000000000001',
  slug: 'india',
  name: 'India',
  lat: 22.0,
  lng: 79.0,
};

// New state rows (Meghalaya + Nagaland already exist — re-parented below).
const STATES = [
  {
    id: 'a1000000-0000-0000-0000-000000000001',
    slug: 'tamil-nadu',
    name: 'Tamil Nadu',
    lat: 11.13,
    lng: 78.66,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000002',
    slug: 'himachal-pradesh',
    name: 'Himachal Pradesh',
    lat: 31.1,
    lng: 77.17,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000003',
    slug: 'assam',
    name: 'Assam',
    lat: 26.2,
    lng: 92.94,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000004',
    slug: 'rajasthan',
    name: 'Rajasthan',
    lat: 27.02,
    lng: 74.22,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000005',
    slug: 'karnataka',
    name: 'Karnataka',
    lat: 15.32,
    lng: 75.71,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000006',
    slug: 'maharashtra',
    name: 'Maharashtra',
    lat: 19.75,
    lng: 75.71,
  },
  {
    id: 'a1000000-0000-0000-0000-000000000007',
    slug: 'gujarat',
    name: 'Gujarat',
    lat: 22.26,
    lng: 71.19,
  },
] as const;

// Existing state rows from pilot-localities (re-parent + set path only).
const EXISTING_STATES = [
  { id: '10000000-0000-0000-0000-000000000006', slug: 'meghalaya' },
  { id: '10000000-0000-0000-0000-000000000007', slug: 'nagaland' },
] as const;

const DISTRICTS = [
  {
    id: 'a2000000-0000-0000-0000-000000000001',
    slug: 'viluppuram',
    name: 'Viluppuram',
    stateSlug: 'tamil-nadu',
    lat: 11.94,
    lng: 79.49,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000002',
    slug: 'tiruvannamalai-district',
    name: 'Tiruvannamalai',
    stateSlug: 'tamil-nadu',
    lat: 12.23,
    lng: 79.07,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000003',
    slug: 'kangra',
    name: 'Kangra',
    stateSlug: 'himachal-pradesh',
    lat: 32.1,
    lng: 76.27,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000004',
    slug: 'kamrup-metropolitan',
    name: 'Kamrup Metropolitan',
    stateSlug: 'assam',
    lat: 26.14,
    lng: 91.73,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000005',
    slug: 'jaipur-district',
    name: 'Jaipur',
    stateSlug: 'rajasthan',
    lat: 26.91,
    lng: 75.78,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000006',
    slug: 'bengaluru-urban',
    name: 'Bengaluru Urban',
    stateSlug: 'karnataka',
    lat: 12.97,
    lng: 77.59,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000007',
    slug: 'pune',
    name: 'Pune',
    stateSlug: 'maharashtra',
    lat: 18.52,
    lng: 73.85,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000008',
    slug: 'mumbai-city',
    name: 'Mumbai City',
    stateSlug: 'maharashtra',
    lat: 19.07,
    lng: 72.87,
  },
  {
    id: 'a2000000-0000-0000-0000-000000000009',
    slug: 'surendranagar',
    name: 'Surendranagar',
    stateSlug: 'gujarat',
    lat: 22.73,
    lng: 71.63,
  },
] as const;

// Existing leaf localities → their district + state.
const LEAVES = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    slug: 'auroville',
    districtSlug: 'viluppuram',
    stateSlug: 'tamil-nadu',
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    slug: 'tiruvannamalai',
    districtSlug: 'tiruvannamalai-district',
    stateSlug: 'tamil-nadu',
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    slug: 'dharamshala',
    districtSlug: 'kangra',
    stateSlug: 'himachal-pradesh',
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    slug: 'bir',
    districtSlug: 'kangra',
    stateSlug: 'himachal-pradesh',
  },
  {
    id: '10000000-0000-0000-0000-000000000005',
    slug: 'guwahati',
    districtSlug: 'kamrup-metropolitan',
    stateSlug: 'assam',
  },
  {
    id: '10000000-0000-0000-0000-000000000008',
    slug: 'patdi-block',
    districtSlug: 'surendranagar',
    stateSlug: 'gujarat',
  },
  {
    id: '10000000-0000-0000-0000-000000000009',
    slug: 'bengaluru-ward',
    districtSlug: 'bengaluru-urban',
    stateSlug: 'karnataka',
  },
  {
    id: '10000000-0000-0000-0000-000000000010',
    slug: 'pune-ward',
    districtSlug: 'pune',
    stateSlug: 'maharashtra',
  },
  {
    id: '10000000-0000-0000-0000-000000000011',
    slug: 'mumbai-ward',
    districtSlug: 'mumbai-city',
    stateSlug: 'maharashtra',
  },
  {
    id: '10000000-0000-0000-0000-000000000012',
    slug: 'jaipur',
    districtSlug: 'jaipur-district',
    stateSlug: 'rajasthan',
  },
] as const;

const stateIdBySlug = new Map<string, string>();
for (const s of STATES) stateIdBySlug.set(s.slug, s.id);
const districtIdBySlug = new Map<string, string>();
for (const d of DISTRICTS) districtIdBySlug.set(d.slug, d.id);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');
  const isLive = process.env.SEED_LIVE === '1';
  const sql = postgres(databaseUrl);

  try {
    // 1. Country.
    await sql`
      insert into public.localities (id, slug, layer, name, center, path)
      values (${INDIA.id}, ${INDIA.slug}, 'country', ${INDIA.name},
        ST_MakePoint(${INDIA.lng}, ${INDIA.lat})::geography, ${[INDIA.slug]})
      on conflict (id) do nothing
    `;

    // 2. New states (parent = India).
    for (const s of STATES) {
      await sql`
        insert into public.localities (id, slug, layer, name, parent_id, center, path)
        values (${s.id}, ${s.slug}, 'state', ${s.name}, ${INDIA.id},
          ST_MakePoint(${s.lng}, ${s.lat})::geography, ${[INDIA.slug, s.slug]})
        on conflict (id) do nothing
      `;
    }

    // 3. Existing states (Meghalaya, Nagaland) → re-parent + path.
    for (const s of EXISTING_STATES) {
      await sql`
        update public.localities
        set parent_id = ${INDIA.id}, path = ${[INDIA.slug, s.slug]}
        where id = ${s.id}
      `;
    }

    // 4. Districts (parent = state).
    for (const d of DISTRICTS) {
      const stateId = stateIdBySlug.get(d.stateSlug);
      if (!stateId) throw new Error(`No state id for ${d.stateSlug}`);
      await sql`
        insert into public.localities (id, slug, layer, name, parent_id, center, path)
        values (${d.id}, ${d.slug}, 'district', ${d.name}, ${stateId},
          ST_MakePoint(${d.lng}, ${d.lat})::geography, ${[INDIA.slug, d.stateSlug, d.slug]})
        on conflict (id) do nothing
      `;
    }

    // 5. Leaves → set parent (district) + full ancestry path.
    let updated = 0;
    for (const leaf of LEAVES) {
      const districtId = districtIdBySlug.get(leaf.districtSlug);
      if (!districtId) throw new Error(`No district id for ${leaf.districtSlug}`);
      const res = await sql`
        update public.localities
        set parent_id = ${districtId},
            path = ${[INDIA.slug, leaf.stateSlug, leaf.districtSlug, leaf.slug]}
        where id = ${leaf.id}
      `;
      updated += res.count;
    }

    console.info(
      `[${SEED_NAME}] india + ${STATES.length} states + ${DISTRICTS.length} districts; ${updated} leaves wired (env=${isLive ? 'live' : 'test'})`,
    );

    const ranBy = isLive ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${updated})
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
      JSON.stringify({ seed: SEED_NAME, env: isLive ? 'live' : 'test', sha: gitSha, updated }),
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
