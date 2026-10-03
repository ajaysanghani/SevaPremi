/**
 * B6 · problem_stakeholders.relevance → entity_stakeholders.relation
 *
 * Value map (migration-map Part 2):
 *   owner     → responsible
 *   notified  → contributor
 *   follower  → supporter
 *   (no legacy source for 'affected' — new value, no backfill needed)
 *
 * entity_type is fixed to 'content' for all migrated rows.
 * post_id → entity_id rename is handled in the v2 table DDL.
 *
 * Idempotent: ON CONFLICT (entity_type, entity_id, stakeholder_id) DO NOTHING.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

const RELEVANCE_TO_RELATION: Record<string, string> = {
  owner: 'responsible',
  notified: 'contributor',
  follower: 'supporter',
};

async function run() {
  console.log('[B6] Starting entity_stakeholders backfill from problem_stakeholders...');

  const rows = await sql<
    {
      post_id: string;
      stakeholder_id: string;
      relevance: string;
      added_by: string;
      created_at: string;
    }[]
  >`
    select post_id, stakeholder_id, relevance, added_by, added_at as created_at
    from public.problem_stakeholders
  `;
  console.log(`[B6] Found ${rows.length} problem_stakeholders rows`);

  let inserted = 0;
  let unmapped = 0;

  for (const row of rows) {
    const relation = RELEVANCE_TO_RELATION[row.relevance];
    if (!relation) {
      console.warn(
        `[B6] Unknown relevance="${row.relevance}" for post=${row.post_id} stakeholder=${row.stakeholder_id} — skipping`,
      );
      unmapped++;
      continue;
    }

    await sql`
      insert into public.entity_stakeholders
        (entity_type, entity_id, stakeholder_id, relation, added_by, created_at)
      values
        ('content', ${row.post_id}::uuid, ${row.stakeholder_id}::uuid, ${relation},
         ${row.added_by}::uuid, ${row.created_at})
      on conflict (entity_type, entity_id, stakeholder_id) do nothing
    `;
    inserted++;
  }

  console.log(`[B6] Done. Inserted: ${inserted}, unmapped: ${unmapped}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B6] Fatal:', err);
  process.exit(1);
});
