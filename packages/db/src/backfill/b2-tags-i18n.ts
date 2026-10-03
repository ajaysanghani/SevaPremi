/**
 * B2 · tag_registry.display_label_i18n jsonb → tags_i18n rows
 *
 * Explodes the jsonb map { locale: label } into one tags_i18n row per locale.
 * source='human'. Idempotent: ON CONFLICT (tag_id, locale) DO UPDATE label.
 *
 * Run after B1 (tags table must be populated with ids).
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

async function run() {
  console.log('[B2] Starting tags_i18n backfill from tag_registry.display_label_i18n...');

  // tag_registry was renamed to tags; display_label_i18n is the old column
  const rows = await sql<{ id: string; display_label_i18n: Record<string, string> }[]>`
    select t.id, tr.display_label_i18n
    from public.tag_registry tr
    join public.tags t on t.canonical_tag = tr.canonical_tag
    where tr.display_label_i18n is not null
      and tr.display_label_i18n != '{}'::jsonb
  `;
  console.log(`[B2] Found ${rows.length} tags with i18n labels`);

  let inserted = 0;
  for (const row of rows) {
    const labels = row.display_label_i18n;
    for (const [locale, label] of Object.entries(labels)) {
      if (!label?.trim()) continue;
      await sql`
        insert into public.tags_i18n (tag_id, locale, label, source)
        values (${row.id}::uuid, ${locale}, ${label.trim()}, 'human')
        on conflict (tag_id, locale) do update set label = excluded.label
      `;
      inserted++;
    }
  }

  console.log(`[B2] Done. Inserted/updated: ${inserted}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B2] Fatal:', err);
  process.exit(1);
});
