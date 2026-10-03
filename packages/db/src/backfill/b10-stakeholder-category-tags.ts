/**
 * B10 · stakeholders.category (A–J) → entity_tags rows (additive, D5 hybrid)
 *
 * For each stakeholder, maps its A–J category letter to the matching sector
 * categories/tags slug, then inserts an entity_tags row (entity_type='stakeholder').
 *
 * Non-destructive: the original category column is retained as a legacy mirror.
 * Idempotent: ON CONFLICT (entity_type, entity_id, tag_id) DO NOTHING.
 *
 * Category → slug map (10 buckets):
 *   A → government
 *   B → ngo-nonprofit
 *   C → community-group
 *   D → educational-institution
 *   E → healthcare
 *   F → media-press
 *   G → corporate-csr
 *   H → legal-advocacy
 *   I → religious-cultural
 *   J → international-body
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

const CATEGORY_TO_SLUG: Record<string, string> = {
  A: 'government',
  B: 'ngo-nonprofit',
  C: 'community-group',
  D: 'educational-institution',
  E: 'healthcare',
  F: 'media-press',
  G: 'corporate-csr',
  H: 'legal-advocacy',
  I: 'religious-cultural',
  J: 'international-body',
};

async function run() {
  console.log('[B10] Starting stakeholder category → entity_tags backfill...');

  // Resolve tag ids for the 10 slugs upfront
  const tagMap: Record<string, string> = {};
  for (const [letter, slug] of Object.entries(CATEGORY_TO_SLUG)) {
    const [row] = await sql<{ id: string }[]>`
      select id from public.tags where canonical_tag = ${slug} limit 1
    `;
    if (!row) {
      console.warn(
        `[B10] Tag slug "${slug}" (category ${letter}) not found in tags table — skipping`,
      );
      continue;
    }
    tagMap[letter] = row.id;
  }

  const rows = await sql<{ id: string; category: string | null }[]>`
    select id, category from public.stakeholders
    where category is not null
  `;
  console.log(`[B10] Found ${rows.length} stakeholders with a category`);

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    const letter = row.category?.toUpperCase();
    if (!letter) continue;

    const tagId = tagMap[letter];
    if (!tagId) {
      skipped++;
      continue;
    }

    await sql`
      insert into public.entity_tags (entity_type, entity_id, tag_id, added_by)
      values ('stakeholder', ${row.id}::uuid, ${tagId}::uuid,
              'e0000000-0000-0000-0000-000000000001'::uuid)
      on conflict (entity_type, entity_id, tag_id) do nothing
    `;
    inserted++;
  }

  console.log(`[B10] Done. Inserted: ${inserted}, skipped (no tag): ${skipped}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B10] Fatal:', err);
  process.exit(1);
});
