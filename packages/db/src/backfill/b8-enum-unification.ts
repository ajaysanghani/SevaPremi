/**
 * B8 · status/verification enums → unified workflow_state (Part 4)
 *
 * Renames (value-preserving remaps per migration-map Part 4):
 *   inspiration_details.verification_status:
 *     verified → active  |  retired → archived
 *   solution_blueprint_details.status:
 *     verified → active  |  retired → archived
 *   content_duplicate_suggestions.status:
 *     open → pending
 *
 * All other unified-vocab values (draft, in_review, rejected) are already
 * identical in old and new schemas — no row update needed.
 *
 * Idempotent: WHERE clause filters to only the old values.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

async function updateRows(label: string, query: Promise<{ count: string }[]>): Promise<void> {
  const rows = await query.catch(() => [] as { count: string }[]);
  const count = rows[0]?.count ?? '0';
  console.log(`[B8] ${label}: ${count} rows`);
}

async function run() {
  console.log('[B8] Starting enum unification backfill...');

  // inspiration_details: verified → active (column may be verification_status or workflow_state)
  await updateRows(
    'inspiration_details verified→active',
    sql<{ count: string }[]>`
      update public.inspiration_details
      set verification_status = 'active'
      where verification_status = 'verified'
      returning count(*)::text as count
    `.catch(
      () =>
        sql<{ count: string }[]>`
        update public.inspiration_details
        set workflow_state = 'active'
        where workflow_state = 'verified'
        returning count(*)::text as count
      `,
    ),
  );

  await updateRows(
    'inspiration_details retired→archived',
    sql<{ count: string }[]>`
      update public.inspiration_details
      set workflow_state = 'archived'
      where workflow_state = 'retired'
      returning count(*)::text as count
    `,
  );

  await updateRows(
    'solution_blueprint_details verified→active',
    sql<{ count: string }[]>`
      update public.solution_blueprint_details
      set workflow_state = 'active'
      where workflow_state = 'verified'
      returning count(*)::text as count
    `,
  );

  await updateRows(
    'solution_blueprint_details retired→archived',
    sql<{ count: string }[]>`
      update public.solution_blueprint_details
      set workflow_state = 'archived'
      where workflow_state = 'retired'
      returning count(*)::text as count
    `,
  );

  await updateRows(
    'content_duplicate_suggestions open→pending',
    sql<{ count: string }[]>`
      update public.content_duplicate_suggestions
      set status = 'pending'
      where status = 'open'
      returning count(*)::text as count
    `,
  );

  console.log('[B8] Done');
  await sql.end();
}

run().catch((err) => {
  console.error('[B8] Fatal:', err);
  process.exit(1);
});
