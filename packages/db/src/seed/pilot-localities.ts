/**
 * Seed 12 pilot localities for SevaPremi.
 *
 * The v2 cutover (20260523000004_v2_c3_location.sql) drops and recreates the
 * localities table with a new schema (layer replaces type; PostGIS center
 * replaces lat/lng). This seed re-populates the canonical pilot set using
 * deterministic UUIDs so all other seeds (problems, events) that reference
 * locality IDs work correctly.
 *
 * Idempotent: ON CONFLICT (id) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:pilot-localities          (Test)
 *   pnpm --filter @sevapremi/db seed:pilot-localities:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'pilot-localities-v2';

interface LocalitySeed {
  id: string;
  slug: string;
  layer: string;
  name: string;
  lat: number;
  lng: number;
}

// Same deterministic UUIDs as 20260424000003_posts_and_problems.sql so all
// other editorial seeds that hardcode locality IDs continue to work.
const LOCALITIES: LocalitySeed[] = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    slug: 'auroville',
    layer: 'city',
    name: 'Auroville',
    lat: 11.9344,
    lng: 79.8095,
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    slug: 'tiruvannamalai',
    layer: 'city',
    name: 'Tiruvannamalai',
    lat: 12.2253,
    lng: 79.0747,
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    slug: 'dharamshala',
    layer: 'city',
    name: 'Dharamshala',
    lat: 32.219,
    lng: 76.3234,
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    slug: 'bir',
    layer: 'city',
    name: 'Bir',
    lat: 32.0469,
    lng: 76.7187,
  },
  {
    id: '10000000-0000-0000-0000-000000000005',
    slug: 'guwahati',
    layer: 'city',
    name: 'Guwahati',
    lat: 26.1445,
    lng: 91.7362,
  },
  {
    id: '10000000-0000-0000-0000-000000000006',
    slug: 'meghalaya',
    layer: 'state',
    name: 'Meghalaya',
    lat: 25.467,
    lng: 91.3662,
  },
  {
    id: '10000000-0000-0000-0000-000000000007',
    slug: 'nagaland',
    layer: 'state',
    name: 'Nagaland',
    lat: 26.1584,
    lng: 94.5624,
  },
  {
    id: '10000000-0000-0000-0000-000000000008',
    slug: 'patdi-block',
    layer: 'sub_region',
    name: 'Patdi Block',
    lat: 23.7388,
    lng: 72.1424,
  },
  {
    id: '10000000-0000-0000-0000-000000000009',
    slug: 'bengaluru-ward',
    layer: 'locality',
    name: 'Bengaluru Ward',
    lat: 12.9716,
    lng: 77.5946,
  },
  {
    id: '10000000-0000-0000-0000-000000000010',
    slug: 'pune-ward',
    layer: 'locality',
    name: 'Pune Ward',
    lat: 18.5204,
    lng: 73.8567,
  },
  {
    id: '10000000-0000-0000-0000-000000000011',
    slug: 'mumbai-ward',
    layer: 'locality',
    name: 'Mumbai Ward',
    lat: 19.076,
    lng: 72.8777,
  },
  {
    id: '10000000-0000-0000-0000-000000000012',
    slug: 'jaipur',
    layer: 'city',
    name: 'Jaipur',
    lat: 26.9124,
    lng: 75.7873,
  },
];

async function insertLocality(sql: postgres.Sql, loc: LocalitySeed): Promise<void> {
  await sql`
    insert into public.localities (id, slug, layer, name, center)
    values (
      ${loc.id},
      ${loc.slug},
      ${loc.layer},
      ${loc.name},
      ST_MakePoint(${loc.lng}, ${loc.lat})::geography
    )
    on conflict (id) do nothing
  `;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    let count = 0;
    for (const loc of LOCALITIES) {
      await insertLocality(sql, loc);
      console.info(`[seed] locality upserted: ${loc.slug}`);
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
    const manifestPath = path.join(manifestDir, `pilot-localities.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          localities: LOCALITIES.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${count}/${LOCALITIES.length} localities. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
