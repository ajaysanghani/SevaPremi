/**
 * B1 · posts.tags text[] → entity_tags rows
 *
 * For each post: explode tags[]; resolve aliases through tag_registry/tags;
 * insert (entity_type='content', entity_id, tag_id).
 * Also updates content.tags_cache text[] (denorm; source of truth = entity_tags).
 *
 * Idempotent: ON CONFLICT (entity_type, entity_id, tag_id) DO NOTHING.
 * Run Test first, then Live via the gated GitHub Actions workflow.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

async function run() {
  console.log('[B1] Starting entity_tags backfill from posts.tags[]...');

  const rows = await sql<{ id: string; author_id: string; tags: string[] }[]>`
    select p.id, p.author_id, p.tags
    from public.posts p
    where p.tags is not null and array_length(p.tags, 1) > 0
  `;
  console.log(`[B1] Found ${rows.length} posts with tags`);

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    for (const rawTag of row.tags) {
      const tag = rawTag.toLowerCase().trim();
      if (!tag) continue;

      // Resolve tag through tags table (v2 uses canonical_tag, not slug)
      const [resolved] = await sql<{ id: string }[]>`
        select id from public.tags
        where canonical_tag = ${tag}
           or ${tag} = any(aliases)
        limit 1
      `;

      if (!resolved) {
        console.warn(`[B1] No tag found for slug="${tag}" — skipping`);
        skipped++;
        continue;
      }

      await sql`
        insert into public.entity_tags (entity_type, entity_id, tag_id, added_by)
        values ('content', ${row.id}::uuid, ${resolved.id}::uuid, ${row.author_id}::uuid)
        on conflict (entity_type, entity_id, tag_id) do nothing
      `;
      inserted++;
    }

    // Rebuild the denorm cache on the content row (v2 tags uses canonical_tag, not slug)
    await sql`
      update public.content
      set tags_cache = array(
        select t.canonical_tag
        from public.entity_tags et
        join public.tags t on t.id = et.tag_id
        where et.entity_type = 'content' and et.entity_id = ${row.id}::uuid
        order by t.canonical_tag
      )
      where id = ${row.id}::uuid
    `;
  }

  console.log(`[B1] Done. Inserted: ${inserted}, skipped (unresolved): ${skipped}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B1] Fatal:', err);
  process.exit(1);
});
