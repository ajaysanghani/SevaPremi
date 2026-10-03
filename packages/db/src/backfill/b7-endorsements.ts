/**
 * B7 · post_verifications → endorsements
 *
 * One endorsement per verification:
 *   entity_type = 'content'
 *   kind        = 'verify_local'
 *   evidence    from photo_url (as storage triple)
 *   comment     from note
 *   geo_lat/lng carried as-is
 *   weight      computed from endorser's authority_credentials via formula_version=1
 *   granted_at  = created_at (original timestamp)
 *
 * Additive — originals remain readable in post_verifications until cutover verified.
 * Idempotent: skips rows where (entity_type, entity_id, user_id, kind) already exists.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

function parsePhotoUrl(
  url: string | null,
): { bucket: string; key: string; visibility: string } | null {
  if (!url) return null;
  const match = url.match(/\/storage\/v1\/object\/(public|sign)\/([\w-]+)\/(.+)$/);
  if (match) {
    const [, , bucket, key] = match;
    return { bucket: bucket!, key: key!, visibility: 'public' };
  }
  return null;
}

async function computeWeight(profileId: string): Promise<number> {
  // formula_version=1: base weight 1.0; +0.5 per verified badge (capped at 3.0)
  const rows = await sql<{ badge_count: string }[]>`
    select count(*)::text as badge_count
    from public.authority_credentials
    where user_id = ${profileId}::uuid
      and revoked_at is null
      and verified_at is not null
  `;
  const badge_count = rows[0]?.badge_count ?? '0';
  const count = parseInt(badge_count ?? '0');
  return Math.min(1.0 + count * 0.5, 3.0);
}

async function run() {
  console.log('[B7] Starting endorsements backfill from post_verifications...');

  const rows = await sql<
    {
      id: string;
      post_id: string;
      user_id: string;
      photo_url: string | null;
      note: string | null;
      geo_lat: number | null;
      geo_lng: number | null;
      created_at: string;
    }[]
  >`
    select id, post_id, user_id, photo_url, note, geo_lat, geo_lng, created_at
    from public.post_verifications
  `;
  console.log(`[B7] Found ${rows.length} post_verifications rows`);

  let inserted = 0;
  let skipped = 0;
  for (const row of rows) {
    const photo = parsePhotoUrl(row.photo_url);
    const weight = await computeWeight(row.user_id);

    const already = await sql<{ exists: boolean }[]>`
      select exists(
        select 1 from public.endorsements
        where entity_type = 'content'
          and entity_id   = ${row.post_id}::uuid
          and user_id     = ${row.user_id}::uuid
          and kind        = 'verify_local'
      ) as exists
    `;
    if (already[0]?.exists) {
      skipped++;
      continue;
    }

    await sql`
      insert into public.endorsements (
        entity_type, entity_id, user_id, kind,
        evidence_bucket, evidence_key, evidence_visibility,
        comment, geo_lat, geo_lng,
        weight,
        granted_at, created_at
      ) values (
        'content', ${row.post_id}::uuid, ${row.user_id}::uuid, 'verify_local',
        ${photo?.bucket ?? null}, ${photo?.key ?? null}, ${photo?.visibility ?? null},
        ${row.note ?? null}, ${row.geo_lat ?? null}, ${row.geo_lng ?? null},
        ${weight},
        ${row.created_at}, ${row.created_at}
      )
    `;
    inserted++;
  }

  console.log(`[B7] Done. Inserted: ${inserted}, skipped (already existed): ${skipped}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B7] Fatal:', err);
  process.exit(1);
});
