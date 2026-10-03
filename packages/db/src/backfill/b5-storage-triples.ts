/**
 * B5 · post_media.storage_path → (file_bucket, file_key, file_visibility) triple
 *
 * Parse the existing Supabase storage URL/path:
 *   bucket = extracted from URL prefix
 *   key    = the path portion after the bucket
 *   visibility = derived from bucket name (public-media → public, else private)
 *
 * Also handles: saathi_applications storage columns → triples.
 * Idempotent: skips rows where file_bucket IS NOT NULL.
 *
 * Note: physical bucket names are unchanged (R2 cutover is a separate phase).
 * See docs/db-v2/storage-r2-map.md for the full column inventory.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

function parseStoragePath(
  rawPath: string | null,
): { bucket: string; key: string; visibility: string } | null {
  if (!rawPath) return null;

  // Full Supabase storage URL
  const urlMatch = rawPath.match(
    /\/storage\/v1\/object\/(public|sign|authenticated)\/([\w-]+)\/(.+)$/,
  );
  if (urlMatch) {
    const [, _visibility, bucket, key] = urlMatch;
    const visibility =
      bucket?.startsWith('public') || bucket === 'user-uploads' ? 'public' : 'private';
    return { bucket: bucket!, key: key!, visibility };
  }

  // Bare path: "<bucket>/<key>"
  const slash = rawPath.indexOf('/');
  if (slash > 0) {
    const bucket = rawPath.slice(0, slash);
    const key = rawPath.slice(slash + 1);
    const visibility =
      bucket.startsWith('public') || bucket === 'user-uploads' ? 'public' : 'private';
    return { bucket, key, visibility };
  }

  // Cannot parse — log and skip
  console.warn(`[B5] Cannot parse storage path: "${rawPath}" — skipping`);
  return null;
}

async function run() {
  console.log('[B5] Starting storage triples backfill...');

  // media table (absorbed from post_media)
  // v2 clean-slate: media was created with file_bucket/key/visibility from the start,
  // so storage_path may not exist. Use .catch(() => []) for defensive handling.
  const mediaRows = await sql<{ id: string; storage_path: string | null }[]>`
    select id, storage_path from public.media
    where storage_path is not null and file_bucket is null
  `.catch(() => [] as { id: string; storage_path: string | null }[]);
  console.log(`[B5] media rows to migrate: ${mediaRows.length}`);

  for (const row of mediaRows) {
    const triple = parseStoragePath(row.storage_path);
    if (!triple) continue;
    await sql`
      update public.media
      set file_bucket     = ${triple.bucket},
          file_key        = ${triple.key},
          file_visibility = ${triple.visibility}
      where id = ${row.id}::uuid
    `;
  }

  // saathi_applications — offer_letter_url, completion_certificate_url, resume_url
  const saathiCols = ['offer_letter_url', 'completion_certificate_url', 'resume_url'] as const;
  for (const col of saathiCols) {
    const bucketCol = col.replace('_url', '_bucket');
    const keyCol = col.replace('_url', '_key');
    const visCol = col.replace('_url', '_visibility');

    // Only process if the triple columns exist (v2 schema must already be applied)
    const rows = await sql<{ id: string; url: string | null }[]>`
      select id, ${sql(col)} as url
      from public.saathi_applications
      where ${sql(col)} is not null
        and ${sql(bucketCol)} is null
    `.catch(() => [] as { id: string; url: string | null }[]);

    for (const row of rows) {
      const triple = parseStoragePath(row.url);
      if (!triple) continue;
      await sql`
        update public.saathi_applications
        set ${sql(bucketCol)} = ${triple.bucket},
            ${sql(keyCol)}    = ${triple.key},
            ${sql(visCol)}    = ${triple.visibility}
        where id = ${row.id}::uuid
      `;
    }
    if (rows.length) console.log(`[B5] saathi_applications.${col}: migrated ${rows.length} rows`);
  }

  console.log('[B5] Done');
  await sql.end();
}

run().catch((err) => {
  console.error('[B5] Fatal:', err);
  process.exit(1);
});
