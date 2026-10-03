/**
 * B4 · stakeholders.jurisdiction_scope (11 values) → jurisdiction_layer (9 ADR-004 layers)
 *
 * Map:
 *   household | street → neighbourhood
 *   locality | ward_or_panchayat → locality
 *   block → area_cluster
 *   city → city
 *   district → district
 *   state → state
 *   national → country
 *   multi_state → macro_region
 *   international → null (+ cross_border = true)
 *
 * Also migrates logo_url → (logo_bucket, logo_key, logo_visibility) triple.
 * Idempotent: skips rows where jurisdiction_layer IS NOT NULL and logo_bucket IS NOT NULL.
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

const SCOPE_TO_LAYER: Record<string, string | null> = {
  household: 'neighbourhood',
  street: 'neighbourhood',
  locality: 'locality',
  ward_or_panchayat: 'locality',
  block: 'area_cluster',
  city: 'city',
  district: 'district',
  state: 'state',
  national: 'country',
  multi_state: 'macro_region',
  international: null, // sets cross_border=true instead
};

function parseStoragePath(
  url: string | null,
): { bucket: string; key: string; visibility: string } | null {
  if (!url) return null;
  // Supabase storage URL pattern: .../storage/v1/object/public/<bucket>/<key>
  const match = url.match(/\/storage\/v1\/object\/(public|sign)\/([\w-]+)\/(.+)$/);
  if (match) {
    const [, visibility, bucket, key] = match;
    return {
      bucket: bucket!,
      key: key!,
      visibility: visibility === 'public' ? 'public' : 'private',
    };
  }
  // Fallback: treat as public-media bucket
  const slash = url.lastIndexOf('/');
  return { bucket: 'public-media', key: url.slice(slash + 1), visibility: 'public' };
}

async function run() {
  console.log('[B4] Starting stakeholders jurisdiction_scope → jurisdiction_layer backfill...');

  // v2 clean-slate: C7 dropped and recreated stakeholders without jurisdiction_scope/logo_url.
  const hasScopeCol = await sql<{ exists: boolean }[]>`
    select exists(
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'stakeholders' and column_name = 'jurisdiction_scope'
    ) as exists
  `;
  if (!hasScopeCol[0]?.exists) {
    console.log(
      '[B4] stakeholders.jurisdiction_scope not found (v2 clean-slate) — nothing to migrate',
    );
    await sql.end();
    return;
  }

  const rows = await sql<
    { id: string; jurisdiction_scope: string | null; logo_url: string | null }[]
  >`
    select id, jurisdiction_scope, logo_url
    from public.stakeholders
    where jurisdiction_layer is null
       or (logo_url is not null and logo_bucket is null)
  `;
  console.log(`[B4] Found ${rows.length} stakeholder rows to migrate`);

  let migrated = 0;
  for (const row of rows) {
    const scope = row.jurisdiction_scope;
    const newLayer = scope ? (SCOPE_TO_LAYER[scope] ?? 'locality') : null;
    const crossBorder = scope === 'international';

    const logoTriple = parseStoragePath(row.logo_url);

    await sql`
      update public.stakeholders set
        jurisdiction_layer = ${newLayer},
        cross_border       = ${crossBorder},
        logo_bucket        = ${logoTriple?.bucket ?? null},
        logo_key           = ${logoTriple?.key ?? null},
        logo_visibility    = ${logoTriple?.visibility ?? null}
      where id = ${row.id}::uuid
    `;
    migrated++;
  }

  console.log(`[B4] Done. Migrated: ${migrated}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B4] Fatal:', err);
  process.exit(1);
});
