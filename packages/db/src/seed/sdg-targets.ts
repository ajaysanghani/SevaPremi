/**
 * Seed 3 SDG targets (UN Sustainable Development Goals) + demo impact_metrics
 * rows for the 3 demo missions, referencing those targets.
 *
 * Prerequisites (must run first):
 *   pnpm --filter @sevapremi/db seed:missions
 *
 * Idempotent: ON CONFLICT DO NOTHING throughout.
 *
 * TEST-ONLY — there is no :live script variant.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:sdg-targets   (Test)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'sdg-targets-v1';

const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic mission UUIDs — must match missions seed.
const MISSION = {
  waterSecurity: 'd0000000-0000-0000-0000-000000000001',
  wasteZero: 'd0000000-0000-0000-0000-000000000002',
  mentalHealth: 'd0000000-0000-0000-0000-000000000003',
} as const;

// Deterministic SDG target UUIDs (f-prefix = 0xf = 15 in hex, valid).
// Encode goal_no + target ordinal into the first 8 hex digits for readability.
const SDG = {
  waterSanitation: '00060001-0000-0000-0000-f00000000000', // SDG 6.1
  responsibleConsumption: '00120005-0000-0000-0000-f00000000000', // SDG 12.5
  goodHealth: '00030004-0000-0000-0000-f00000000000', // SDG 3.4
} as const;

// Deterministic impact_metrics UUIDs (b-prefix block for impact seeds).
const METRIC = {
  // Water Security mission
  schoolsWithRwh: 'b1010000-0000-0000-0000-000000000001',
  childrenBenefited: 'b1010000-0000-0000-0000-000000000002',
  // Zero Waste mission
  householdsComposting: 'b1020000-0000-0000-0000-000000000001',
  // Mental Health mission
  facilitatorsTrained: 'b1030000-0000-0000-0000-000000000001',
} as const;

interface SdgTargetSeed {
  id: string;
  code: string;
  goal_no: number;
  title: string;
}

const SDG_TARGETS: SdgTargetSeed[] = [
  {
    id: SDG.waterSanitation,
    code: '6.1',
    goal_no: 6,
    title: 'By 2030, achieve universal and equitable access to safe and affordable drinking water',
  },
  {
    id: SDG.responsibleConsumption,
    code: '12.5',
    goal_no: 12,
    title:
      'By 2030, substantially reduce waste generation through prevention, reduction, recycling and reuse',
  },
  {
    id: SDG.goodHealth,
    code: '3.4',
    goal_no: 3,
    title:
      'By 2030, reduce by one third premature mortality from non-communicable diseases through prevention and promote mental health and well-being',
  },
];

interface ImpactMetricSeed {
  id: string;
  entity_id: string;
  metric_name: string;
  value: number;
  unit: string;
  sdg_target_id: string;
}

const IMPACT_METRICS: ImpactMetricSeed[] = [
  // Water Security mission — state-level aggregate
  {
    id: METRIC.schoolsWithRwh,
    entity_id: MISSION.waterSecurity,
    metric_name: 'Schools with rainwater harvesting',
    value: 48,
    unit: 'schools',
    sdg_target_id: SDG.waterSanitation,
  },
  {
    id: METRIC.childrenBenefited,
    entity_id: MISSION.waterSecurity,
    metric_name: 'Children with safe drinking water',
    value: 12000,
    unit: 'children',
    sdg_target_id: SDG.waterSanitation,
  },
  // Zero Waste mission
  {
    id: METRIC.householdsComposting,
    entity_id: MISSION.wasteZero,
    metric_name: 'Households composting at home',
    value: 8500,
    unit: 'households',
    sdg_target_id: SDG.responsibleConsumption,
  },
  // Mental Health mission
  {
    id: METRIC.facilitatorsTrained,
    entity_id: MISSION.mentalHealth,
    metric_name: 'Peer facilitators trained',
    value: 120,
    unit: 'facilitators',
    sdg_target_id: SDG.goodHealth,
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);
  let rowCount = 0;

  try {
    // 1. SDG targets
    for (const target of SDG_TARGETS) {
      await sql`
        insert into public.sdg_targets (id, code, goal_no, title)
        values (${target.id}::uuid, ${target.code}, ${target.goal_no}, ${target.title})
        on conflict (code) do nothing
      `;
      console.info(`[seed] SDG target: ${target.code}`);
      rowCount++;
    }

    // 2. Impact metrics for demo missions (entity_type='mission')
    for (const metric of IMPACT_METRICS) {
      await sql`
        insert into public.impact_metrics
          (id, entity_type, entity_id, metric_name, value, unit, sdg_target_id, verifier_id)
        values (
          ${metric.id}::uuid,
          'mission',
          ${metric.entity_id}::uuid,
          ${metric.metric_name},
          ${metric.value},
          ${metric.unit},
          ${metric.sdg_target_id}::uuid,
          ${EDITORIAL_AUTHOR_ID}::uuid
        )
        on conflict (id) do nothing
      `;
      console.info(`[seed] impact metric: ${metric.metric_name}`);
      rowCount++;
    }

    // 3. Seed run record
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

    // 4. Write manifest
    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    let gitSha: string;
    try {
      gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
      if (!/^[0-9a-f]{7,}$/.test(gitSha)) throw new Error(`Invalid git SHA: ${gitSha}`);
    } catch (err) {
      console.error(
        `[seed] Failed to resolve git SHA: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new Error('Cannot write seed manifest without valid git SHA.');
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
          sdgTargets: SDG_TARGETS.map((t) => t.code),
          impactMetrics: IMPACT_METRICS.map((m) => m.metric_name),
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
