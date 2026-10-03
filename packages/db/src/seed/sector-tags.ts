/**
 * Seed the `sector:*` tag namespace + entity_tags for demo missions +
 * a fund_committed endorsement + a demo NGO stakeholder for entity_stakeholders.
 *
 * Prerequisites (must run first):
 *   pnpm --filter @sevapremi/db seed:pilot-localities
 *   pnpm --filter @sevapremi/db seed:approved-tags
 *   pnpm --filter @sevapremi/db seed:missions
 *
 * Idempotent: ON CONFLICT DO NOTHING / UPSERT throughout.
 *
 * TEST-ONLY — there is no :live script variant.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:sector-tags   (Test)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'sector-tags-v1';

const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Demo mission UUIDs — must match missions seed.
const MISSION = {
  waterSecurity: 'd0000000-0000-0000-0000-000000000001',
  wasteZero: 'd0000000-0000-0000-0000-000000000002',
  mentalHealth: 'd0000000-0000-0000-0000-000000000003',
} as const;

// Sector tag UUIDs — 31000000 prefix to avoid collision with approved-tags (30000000).
const SECTOR_TAG = {
  startup: '31000000-0000-0000-0000-000000000001',
  faith: '31000000-0000-0000-0000-000000000002',
} as const;

// Approved tag UUIDs from approved-tags seed (30000000 prefix).
const tid = (n: number) => `30000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const APPROVED_TAG = {
  noDrinkingWater: tid(8), // no-drinking-water
  contaminatedWater: tid(9), // contaminated-water
  garbageNotCollected: tid(17), // garbage-not-collected
  illegalDumping: tid(18), // illegal-dumping
  mentalHealthCrisis: tid(31), // mental-health-crisis
} as const;

// Demo NGO stakeholder — a1100000 prefix (hex-valid).
const DEMO_NGO_STAKEHOLDER_ID = 'a1100000-0000-0000-0000-000000000001';

// fund_committed endorsement UUID — deterministic.
const FUND_ENDORSEMENT_ID = 'e4000000-0000-0000-0000-000000000001';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);
  let rowCount = 0;

  try {
    // -------------------------------------------------------------------------
    // 1. Sector tags
    // -------------------------------------------------------------------------
    const sectorTags = [
      {
        id: SECTOR_TAG.startup,
        slug: 'sector:startup',
        en: 'Startup',
        hi: 'स्टार्टअप',
      },
      {
        id: SECTOR_TAG.faith,
        slug: 'sector:faith',
        en: 'Spiritual / Faith',
        hi: 'आध्यात्मिक / धार्मिक',
      },
    ];

    for (const tag of sectorTags) {
      await sql`
        insert into public.tags (id, canonical_tag, aliases, category, status)
        values (${tag.id}, ${tag.slug}, '{}', 'sector', 'approved')
        on conflict (canonical_tag) do nothing
      `;
      await sql`
        insert into public.tags_i18n (tag_id, locale, label, source)
        values (${tag.id}, 'en', ${tag.en}, 'human')
        on conflict (tag_id, locale) do nothing
      `;
      await sql`
        insert into public.tags_i18n (tag_id, locale, label, source)
        values (${tag.id}, 'hi', ${tag.hi}, 'human')
        on conflict (tag_id, locale) do nothing
      `;
      console.info(`[seed] sector tag upserted: ${tag.slug}`);
      rowCount++;
    }

    // -------------------------------------------------------------------------
    // 2. entity_tags — attach topic tags to demo missions.
    //    Zero Waste gets sector:startup (to demo the sector facet).
    //    Mental Health gets sector:faith (same reason).
    // -------------------------------------------------------------------------
    type EntityTagRow = { entity_id: string; tag_id: string };
    const entityTagRows: EntityTagRow[] = [
      // Water Security ← no-drinking-water, contaminated-water
      { entity_id: MISSION.waterSecurity, tag_id: APPROVED_TAG.noDrinkingWater },
      { entity_id: MISSION.waterSecurity, tag_id: APPROVED_TAG.contaminatedWater },
      // Zero Waste ← garbage-not-collected, illegal-dumping, sector:startup
      { entity_id: MISSION.wasteZero, tag_id: APPROVED_TAG.garbageNotCollected },
      { entity_id: MISSION.wasteZero, tag_id: APPROVED_TAG.illegalDumping },
      { entity_id: MISSION.wasteZero, tag_id: SECTOR_TAG.startup },
      // Mental Health ← mental-health-crisis, sector:faith
      { entity_id: MISSION.mentalHealth, tag_id: APPROVED_TAG.mentalHealthCrisis },
      { entity_id: MISSION.mentalHealth, tag_id: SECTOR_TAG.faith },
    ];

    for (const et of entityTagRows) {
      await sql`
        insert into public.entity_tags (entity_type, entity_id, tag_id, added_by)
        values ('mission', ${et.entity_id}::uuid, ${et.tag_id}::uuid, ${EDITORIAL_AUTHOR_ID}::uuid)
        on conflict (entity_type, entity_id, tag_id) do nothing
      `;
      rowCount++;
    }
    console.info(`[seed] ${entityTagRows.length} entity_tags rows upserted`);

    // -------------------------------------------------------------------------
    // 3. Update missions.tags_cache from entity_tags (idempotent).
    // -------------------------------------------------------------------------
    const missionIds = [MISSION.waterSecurity, MISSION.wasteZero, MISSION.mentalHealth];
    for (const mId of missionIds) {
      await sql`
        update public.missions
        set tags_cache = (
          select coalesce(array_agg(t.canonical_tag order by t.canonical_tag), '{}')
          from public.entity_tags et
          join public.tags t on t.id = et.tag_id
          where et.entity_type = 'mission'
            and et.entity_id = ${mId}::uuid
        )
        where id = ${mId}::uuid
      `;
    }
    console.info('[seed] missions.tags_cache updated from entity_tags');

    // -------------------------------------------------------------------------
    // 4. Demo NGO stakeholder (for Fund CTA + entity_stakeholders)
    // -------------------------------------------------------------------------
    await sql`
      insert into public.stakeholders (id, slug, name, kind, created_by, verified)
      values (
        ${DEMO_NGO_STAKEHOLDER_ID}::uuid,
        'sevapremi-demo-ngo',
        'SevaPremi Demo NGO (Seed)',
        'ngo',
        ${EDITORIAL_AUTHOR_ID}::uuid,
        true
      )
      on conflict (slug) do nothing
    `;
    console.info('[seed] demo NGO stakeholder upserted');
    rowCount++;

    // -------------------------------------------------------------------------
    // 5. entity_stakeholders — link all 3 demo missions to the NGO stakeholder
    // -------------------------------------------------------------------------
    for (const mId of missionIds) {
      await sql`
        insert into public.entity_stakeholders
          (entity_type, entity_id, stakeholder_id, relation, added_by)
        values (
          'mission',
          ${mId}::uuid,
          ${DEMO_NGO_STAKEHOLDER_ID}::uuid,
          'responsible',
          ${EDITORIAL_AUTHOR_ID}::uuid
        )
        on conflict (entity_type, entity_id, stakeholder_id, relation) do nothing
      `;
      rowCount++;
    }
    console.info('[seed] entity_stakeholders (mission→NGO) upserted for 3 demo missions');

    // -------------------------------------------------------------------------
    // 6. fund_committed endorsement on Water Security mission
    //    (exercises the funding-open badge + filter)
    // -------------------------------------------------------------------------
    await sql`
      insert into public.endorsements
        (id, entity_type, entity_id, user_id, kind, weight)
      values (
        ${FUND_ENDORSEMENT_ID}::uuid,
        'mission',
        ${MISSION.waterSecurity}::uuid,
        ${EDITORIAL_AUTHOR_ID}::uuid,
        'fund_committed',
        1.0
      )
      on conflict (id) do nothing
    `;
    console.info('[seed] fund_committed endorsement upserted for Water Security mission');
    rowCount++;

    // -------------------------------------------------------------------------
    // 7. Seed run record
    // -------------------------------------------------------------------------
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

    // -------------------------------------------------------------------------
    // 8. Write manifest
    // -------------------------------------------------------------------------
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
          sectorTags: sectorTags.map((t) => t.slug),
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
