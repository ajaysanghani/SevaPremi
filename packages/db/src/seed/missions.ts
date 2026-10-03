/**
 * Seed 3 demo Missions linking to the existing demo Action Circles.
 *
 * Prerequisites (must run first):
 *   pnpm --filter @sevapremi/db seed:pilot-localities
 *   pnpm --filter @sevapremi/db seed:editorial-solutions
 *   pnpm --filter @sevapremi/db seed:action-circles
 *
 * Each mission spans the same localities as the demo circles and is linked
 * via action_circles.mission_id (app-validated — no DB FK).
 *
 * A handful of mission_solution_blueprints rows anchor the solution sets.
 *
 * Idempotent: ON CONFLICT (slug) DO NOTHING for missions;
 *             ON CONFLICT (mission_id, content_id) DO NOTHING for templates.
 *
 * TEST-ONLY — there is no :live script variant.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:missions   (Test)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'missions-v1';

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

// Deterministic action circle UUIDs — from action-circles seed.
const CIRCLE = {
  aurovilleRainwater: 'a0000000-0000-0000-0000-000000000001',
  tiruComposting: 'a0000000-0000-0000-0000-000000000002',
  dharamshalaPerSupport: 'a0000000-0000-0000-0000-000000000003',
} as const;

// Deterministic mission UUIDs — m0-prefix, reserved for mission seeds.
// d0-prefix reserved for mission seeds (hex-valid: 0-9 a-f).
const MISSION = {
  waterSecurity: 'd0000000-0000-0000-0000-000000000001',
  wasteZero: 'd0000000-0000-0000-0000-000000000002',
  mentalHealth: 'd0000000-0000-0000-0000-000000000003',
} as const;

interface MissionSeed {
  id: string;
  slug: string;
  name: string;
  description_md: string;
  goal_md: string;
  scope_layer: 'district' | 'state' | 'macro_region' | 'national';
  initiator_kind: 'govt_body' | 'ngo' | 'individual' | 'corporate' | 'school' | 'other';
  locality_id: string;
  status: 'draft' | 'active' | 'stalled' | 'completed' | 'archived';
}

const MISSIONS: MissionSeed[] = [
  {
    id: MISSION.waterSecurity,
    slug: 'school-water-security-tamilnadu',
    name: 'School Water Security — Tamil Nadu',
    description_md:
      'A state-wide mission to retrofit every government school in Tamil Nadu with rainwater harvesting and drinking-water purification. Starting with pilot clusters in Auroville, Tiruvannamalai, and Villupuram. Target: 2,400 schools, 8 lakh children by 2028.',
    goal_md:
      'Every government school child in Tamil Nadu has reliable, safe drinking water by 2028. Zero rainy-season closures due to water scarcity.',
    scope_layer: 'state',
    initiator_kind: 'ngo',
    locality_id: LOCALITY.auroville,
    status: 'active',
  },
  {
    id: MISSION.wasteZero,
    slug: 'zero-waste-tamilnadu-hill-districts',
    name: 'Zero-Waste — Tamil Nadu Hill Districts',
    description_md:
      'Scaling household composting and waste segregation to every panchayat in the hill districts of Tamil Nadu. Partnering with local SHGs for wet-waste mitra networks, building on the Alappuzha and Tiruvannamalai composting pilots.',
    goal_md:
      'Reduce unsegregated waste to landfill by 80% across the hill districts by 2027. 3 lakh households composting at home.',
    scope_layer: 'state',
    initiator_kind: 'ngo',
    locality_id: LOCALITY.tiruvannamalai,
    status: 'active',
  },
  {
    id: MISSION.mentalHealth,
    slug: 'youth-mental-health-himachal',
    name: 'Youth Mental Health — Himachal Pradesh',
    description_md:
      'Building a peer-support infrastructure for youth mental health across Himachal Pradesh — trained community facilitators, iCall clinical fallback, district-level coordination. Pilots in Dharamshala and Bir.',
    goal_md:
      '1,000 trained peer facilitators across HP by 2027. Every district with at least one active peer-support circle.',
    scope_layer: 'state',
    initiator_kind: 'ngo',
    locality_id: LOCALITY.dharamshala,
    status: 'active',
  },
];

interface TemplateLinkSeed {
  mission_id: string;
  content_id: string;
  role: 'anchor' | 'recommended' | 'adopted';
  position: number;
}

const TEMPLATE_LINKS: TemplateLinkSeed[] = [
  {
    mission_id: MISSION.waterSecurity,
    content_id: TEMPLATE.schoolRainwater,
    role: 'anchor',
    position: 0,
  },
  {
    mission_id: MISSION.wasteZero,
    content_id: TEMPLATE.composterPanchayat,
    role: 'anchor',
    position: 0,
  },
  {
    mission_id: MISSION.mentalHealth,
    content_id: TEMPLATE.peerSupportCircles,
    role: 'anchor',
    position: 0,
  },
];

// Map circle → mission so we can back-fill action_circles.mission_id
const CIRCLE_MISSION_MAP: Record<string, string> = {
  [CIRCLE.aurovilleRainwater]: MISSION.waterSecurity,
  [CIRCLE.tiruComposting]: MISSION.wasteZero,
  [CIRCLE.dharamshalaPerSupport]: MISSION.mentalHealth,
};

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);
  let rowCount = 0;

  try {
    // 1. Insert missions
    for (const m of MISSIONS) {
      await sql`
        insert into public.missions (
          id, slug, name, description_md, goal_md,
          scope_layer, initiator_kind,
          locality_id, status, visibility,
          owner_profile_id, created_by
        ) values (
          ${m.id}, ${m.slug}, ${m.name}, ${m.description_md}, ${m.goal_md},
          ${m.scope_layer}, ${m.initiator_kind},
          ${m.locality_id}, ${m.status}, 'public',
          ${EDITORIAL_AUTHOR_ID}, ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (slug) do nothing
      `;
      console.info(`[seed] mission upserted: ${m.slug}`);
      rowCount++;
    }

    // 2. Link action circles to their missions (app-validated; mission_id column exists)
    for (const [circleId, missionId] of Object.entries(CIRCLE_MISSION_MAP)) {
      await sql`
        update public.action_circles
        set mission_id = ${missionId}
        where id = ${circleId}
          and mission_id is null
      `;
    }
    console.info('[seed] action_circles mission_id back-filled');

    // 3. Insert mission_solution_blueprints
    for (const tl of TEMPLATE_LINKS) {
      await sql`
        insert into public.mission_solution_blueprints (
          mission_id, content_id, role, position, added_by
        ) values (
          ${tl.mission_id}, ${tl.content_id}, ${tl.role}, ${tl.position}, ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (mission_id, content_id) do nothing
      `;
      console.info(`[seed] template link: mission ${tl.mission_id} ← content ${tl.content_id}`);
      rowCount++;
    }

    // 4. Record seed run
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

    // 5. Write manifest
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
