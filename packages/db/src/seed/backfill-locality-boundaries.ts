/**
 * Backfill locality boundary polygons from Nominatim / OpenStreetMap.
 *
 * For each locality that has a center (lat/lng) but no boundary polygon,
 * this script:
 *   1. Calls the Nominatim search API with polygon_geojson=1 to get the
 *      administrative boundary for that locality name in India.
 *   2. Stores the resulting GeoJSON directly into localities.boundary via
 *      ST_GeomFromGeoJSON(...)::geography.
 *
 * Rate-limited to 1 req / second per the Nominatim usage policy.
 * Skips localities that already have a boundary or where Nominatim returns
 * no administrative boundary (logs as SKIP for manual follow-up).
 *
 * Run:
 *   pnpm --filter @sevapremi/db backfill:locality-boundaries          (Test)
 *   pnpm --filter @sevapremi/db backfill:locality-boundaries:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
// Nominatim requires a meaningful User-Agent identifying your project.
const USER_AGENT = 'SevaPremi/1.0 (sevapremi.com; ajay@10xgrowth.com)';

interface LocalityRow {
  id: string;
  slug: string;
  name: string;
  layer: string;
}

interface NominatimResult {
  osm_type: string;
  osm_id: string;
  display_name: string;
  class: string;
  type: string;
  geojson?: {
    type: string;
    coordinates: unknown;
  };
}

async function nominatimSearch(name: string): Promise<NominatimResult | null> {
  const url = new URL(`${NOMINATIM_BASE}/search`);
  url.searchParams.set('q', name);
  url.searchParams.set('countrycodes', 'in');
  url.searchParams.set('format', 'json');
  url.searchParams.set('polygon_geojson', '1');
  url.searchParams.set('limit', '5');

  const res = await fetch(url.toString(), {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
  });

  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status} for "${name}"`);

  const results = (await res.json()) as NominatimResult[];

  // Prefer administrative boundary results; fall back to first result with geojson.
  const admin = results.find(
    (r) => r.class === 'boundary' && r.type === 'administrative' && r.geojson,
  );
  const withGeo = results.find((r) => r.geojson);

  return admin ?? withGeo ?? null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);

  const results = {
    updated: [] as string[],
    skipped: [] as string[],
    failed: [] as string[],
  };

  try {
    const rows = await sql<LocalityRow[]>`
      select id, slug, name, layer
      from public.localities
      where boundary is null
        and center is not null
      order by layer, name
    `;

    console.info(`[backfill] ${rows.length} localities need boundaries`);

    for (const loc of rows) {
      try {
        // Nominatim rate limit: 1 req / second.
        await sleep(1100);

        const result = await nominatimSearch(loc.name);

        if (!result?.geojson) {
          console.warn(`[backfill] SKIP  ${loc.slug} — no geometry from Nominatim`);
          results.skipped.push(loc.slug);
          continue;
        }

        const geojsonStr = JSON.stringify(result.geojson);

        await sql`
          update public.localities
          set boundary = st_geomfromgeojson(${geojsonStr})::geography
          where id = ${loc.id}
        `;

        console.info(
          `[backfill] OK    ${loc.slug} (${result.geojson.type}, OSM ${result.osm_type}/${result.osm_id})`,
        );
        results.updated.push(loc.slug);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[backfill] ERROR ${loc.slug}: ${msg}`);
        results.failed.push(loc.slug);
      }
    }

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    const gitSha = execSync('git rev-parse HEAD', {
      cwd: process.cwd(),
      encoding: 'utf-8',
    }).trim();

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(
      manifestDir,
      `backfill-locality-boundaries.${env}.${gitSha}.json`,
    );
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ env, gitSha, ...results, ranAt: new Date().toISOString() }, null, 2),
    );

    console.info(
      `[backfill] done — updated: ${results.updated.length}, skipped: ${results.skipped.length}, failed: ${results.failed.length}`,
    );
    if (results.skipped.length) {
      console.info(`[backfill] Skipped (manual follow-up): ${results.skipped.join(', ')}`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
