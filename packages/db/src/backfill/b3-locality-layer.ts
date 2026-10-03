/**
 * B3 · localities.type → layer (ADR 004 remap)
 *
 * Remap:  city → locality|city (per-row judgment for the 12 pilots)
 *         state → state
 *         ward → locality
 *         taluka → area_cluster
 *         district → district
 *         pincode → special handling (see below)
 *
 * Also migrates: lat/lng → center geography(point); rebuilds path + canonical_url_path.
 *
 * Pincode rows: zero expected in the 12 pilots but specified for safety.
 *   (1) Append pincode to parent.pincodes[].
 *   (2) Retarget every FK pointing at the pincode row.
 *   (3) Assert zero rows remain referencing the pincode row, then delete it.
 *
 * Idempotent: skips rows where layer IS NOT NULL (already migrated).
 */
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

// Manual per-row overrides for ambiguous city rows (the 12 pilot sites).
// Key = locality slug, value = target layer.
const CITY_LAYER_OVERRIDES: Record<string, string> = {
  auroville: 'locality',
  tiruvannamalai: 'city',
  dharamshala: 'city',
  bir: 'locality',
  guwahati: 'city',
  shillong: 'city',
  kohima: 'city',
  patdi: 'locality',
};

const TYPE_TO_LAYER: Record<string, string> = {
  state: 'state',
  ward: 'locality',
  taluka: 'area_cluster',
  district: 'district',
  neighbourhood: 'neighbourhood',
};

// Tables with a localities FK that must be retargeted for pincode rows
const FK_TABLES = [
  { table: 'content', col: 'locality_id' },
  { table: 'profiles', col: 'primary_locality_id' },
  { table: 'stakeholders', col: 'locality_id' },
  { table: 'events', col: 'locality_id' },
  { table: 'digest_subscriptions', col: 'locality_id' },
  { table: 'crisis_events', col: 'locality_id' },
  { table: 'platform_roles', col: 'scope_locality_id' },
  { table: 'system_thresholds', col: 'scope_locality_id' },
];

async function run() {
  console.log('[B3] Starting localities layer + geo backfill...');

  // v2 clean-slate: C3 dropped and recreated localities with layer NOT NULL.
  // If localities.type doesn't exist, there is nothing to migrate.
  const hasTypeCol = await sql<{ exists: boolean }[]>`
    select exists(
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'localities' and column_name = 'type'
    ) as exists
  `;
  if (!hasTypeCol[0]?.exists) {
    console.log('[B3] localities.type not found (v2 clean-slate) — nothing to migrate');
    await sql.end();
    return;
  }

  // 1. Migrate non-pincode rows
  const rows = await sql<
    { id: string; slug: string; type: string; lat: number | null; lng: number | null }[]
  >`
    select id, slug, type, lat, lng
    from public.localities
    where layer is null and type != 'pincode'
  `;
  console.log(`[B3] Found ${rows.length} locality rows to migrate`);

  for (const row of rows) {
    let layer: string;
    if (row.type === 'city') {
      layer = CITY_LAYER_OVERRIDES[row.slug] ?? 'city';
    } else {
      layer = TYPE_TO_LAYER[row.type] ?? 'locality';
    }

    await sql`
      update public.localities
      set layer = ${layer},
          center = case
            when ${row.lat} is not null and ${row.lng} is not null
              then st_setsrid(st_makepoint(${row.lng ?? 0}, ${row.lat ?? 0}), 4326)::geography
            else null
          end
      where id = ${row.id}::uuid
    `;
  }
  console.log('[B3] Layer + geo migration done');

  // 2. Handle pincode rows (assert zero in pilot, but specify the procedure)
  const pincodesRows = await sql<{ id: string; slug: string; parent_id: string | null }[]>`
    select id, slug, parent_id from public.localities where type = 'pincode'
  `;

  if (pincodesRows.length > 0) {
    console.log(`[B3] WARNING: ${pincodesRows.length} pincode rows found — processing...`);
    for (const prow of pincodesRows) {
      // Append pincode value to parent
      if (prow.parent_id) {
        const pinVal = prow.slug.replace(/[^0-9]/g, '');
        await sql`
          update public.localities
          set pincodes = array_append(coalesce(pincodes, '{}'), ${pinVal})
          where id = ${prow.parent_id}::uuid
        `;
      }
      // Retarget FKs
      for (const fk of FK_TABLES) {
        const count = await sql<{ n: string }[]>`
          select count(*)::text as n from public.${sql(fk.table)}
          where ${sql(fk.col)} = ${prow.id}::uuid
        `;
        if (parseInt(count[0]!.n) > 0) {
          if (!prow.parent_id) {
            console.error(
              `[B3] ABORT: pincode row ${prow.id} has FK refs but no parent — cannot retarget`,
            );
            process.exit(1);
          }
          await sql`
            update public.${sql(fk.table)}
            set ${sql(fk.col)} = ${prow.parent_id}::uuid
            where ${sql(fk.col)} = ${prow.id}::uuid
          `;
        }
      }
      // Verify zero remaining references then delete
      for (const fk of FK_TABLES) {
        const rows = await sql<{ n: string }[]>`
          select count(*)::text as n from public.${sql(fk.table)}
          where ${sql(fk.col)} = ${prow.id}::uuid
        `;
        const n = rows[0]?.n ?? '0';
        if (parseInt(n) > 0) {
          console.error(
            `[B3] ABORT: still ${n} refs in ${fk.table}.${fk.col} for pincode ${prow.id}`,
          );
          process.exit(1);
        }
      }
      await sql`delete from public.localities where id = ${prow.id}::uuid`;
      console.log(`[B3] Pincode row ${prow.slug} merged into parent and deleted`);
    }
  }

  console.log('[B3] Done');
  await sql.end();
}

run().catch((err) => {
  console.error('[B3] Fatal:', err);
  process.exit(1);
});
