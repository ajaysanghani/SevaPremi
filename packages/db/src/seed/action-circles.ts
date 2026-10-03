/**
 * Seed 3 demo Action Circles anchored to seeded Solution Blueprints.
 *
 * Prerequisites (must run first):
 *   pnpm --filter @sevapremi/db seed:pilot-localities
 *   pnpm --filter @sevapremi/db seed:editorial-solutions
 *
 * These circles are editorial demo data (status='recruiting') so the
 * /action-circles directory is not empty on first deploy. The editorial
 * author (e0000000-...-0001) is seeded as both creator and a leader member.
 *
 * Idempotent: ON CONFLICT (id) DO NOTHING on all tables.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:action-circles          (Test)
 *   pnpm --filter @sevapremi/db seed:action-circles:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'action-circles-v1';

// Must match editorial-solutions.ts and other editorial seeds.
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic locality UUIDs — from pilot-localities seed.
const LOCALITY = {
  auroville: '10000000-0000-0000-0000-000000000001',
  tiruvannamalai: '10000000-0000-0000-0000-000000000002',
  dharamshala: '10000000-0000-0000-0000-000000000003',
} as const;

// Deterministic solution blueprint UUIDs — from editorial-solutions seed.
const TEMPLATE = {
  schoolRainwater: 'e1200000-0000-0000-0000-000000000002',
  composterPanchayat: 'e1200000-0000-0000-0000-000000000001',
  peerSupportCircles: 'e1200000-0000-0000-0000-000000000005',
} as const;

// Deterministic circle UUIDs — a0-prefix, reserved for action-circle seeds.
const CIRCLE_IDS = {
  aurovilleRainwater: 'a0000000-0000-0000-0000-000000000001',
  tiruComposting: 'a0000000-0000-0000-0000-000000000002',
  dharamshalaPerSupport: 'a0000000-0000-0000-0000-000000000003',
} as const;

interface CircleSeed {
  id: string;
  slug: string;
  name: string;
  description_md: string;
  anchor_solution_id: string;
  locality_id: string;
  status: 'recruiting' | 'running';
}

const CIRCLES: CircleSeed[] = [
  {
    id: CIRCLE_IDS.aurovilleRainwater,
    slug: 'auroville-school-rainwater-collective',
    name: 'Auroville School Rainwater Collective',
    description_md:
      'Retrofitting three Auroville government schools with rooftop rainwater harvesting systems. Using the BBMP–BWSSB open-source methodology: first-flush diverters, sand-charcoal filters, and recharge wells. Target: 1.2 lakh litres captured per school in the first monsoon.',
    anchor_solution_id: TEMPLATE.schoolRainwater,
    locality_id: LOCALITY.auroville,
    status: 'recruiting',
  },
  {
    id: CIRCLE_IDS.tiruComposting,
    slug: 'tiruvannamalai-composting-circle',
    name: 'Tiruvannamalai Composting Circle',
    description_md:
      'Rolling out subsidised two-pipe household composters across three panchayats near Tiruvannamalai. Targeting 800 households in the first phase, led by local women SHG members as wet-waste mitras. Adopted from the Alappuzha model.',
    anchor_solution_id: TEMPLATE.composterPanchayat,
    locality_id: LOCALITY.tiruvannamalai,
    status: 'recruiting',
  },
  {
    id: CIRCLE_IDS.dharamshalaPerSupport,
    slug: 'dharamshala-peer-support-circles',
    name: 'Dharamshala Peer Support Circles',
    description_md:
      'Running weekly facilitated peer-support circles for youth in Dharamshala and Bir. Trained non-clinical peer facilitators, structured 90-minute arc, clinical fallback via iCall. Two circles already forming; looking for 2 more facilitators.',
    anchor_solution_id: TEMPLATE.peerSupportCircles,
    locality_id: LOCALITY.dharamshala,
    status: 'running',
  },
];

async function seedCircle(sql: postgres.Sql, circle: CircleSeed) {
  await sql`
    insert into public.action_circles (
      id, slug, name, description_md,
      anchor_solution_id, locality_id,
      status, visibility, is_open,
      changeleader_count, member_count,
      created_by
    ) values (
      ${circle.id}, ${circle.slug}, ${circle.name}, ${circle.description_md},
      ${circle.anchor_solution_id}, ${circle.locality_id},
      ${circle.status}, 'public', true,
      1, 1,
      ${EDITORIAL_AUTHOR_ID}
    )
    on conflict (id) do nothing
  `;

  // Seed the editorial author as the founding leader.
  // The guard_circle_leader_count trigger allows this (count goes 0→1).
  await sql`
    insert into public.action_circle_members (circle_id, profile_id, role)
    values (${circle.id}, ${EDITORIAL_AUTHOR_ID}, 'leader')
    on conflict (circle_id, profile_id) do nothing
  `;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    for (const circle of CIRCLES) {
      await seedCircle(sql, circle);
      console.info(`[seed] action-circle upserted: ${circle.slug}`);
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${CIRCLES.length})
      on conflict (seed_name) do update set
        ran_at = now(),
        ran_by  = excluded.ran_by,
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
    const manifestPath = path.join(manifestDir, `action-circles.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: CIRCLES.length,
          circles: CIRCLES.map((c) => c.slug),
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${CIRCLES.length} circles. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
