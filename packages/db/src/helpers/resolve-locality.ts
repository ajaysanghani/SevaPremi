/**
 * Server-side helpers that call the PostGIS resolver functions.
 * Each helper accepts a postgres.js Sql client so callers control pooling.
 *
 * In apps/web server actions, construct the client once per request and pass
 * it in.  For Supabase JS client usage, call supabase.rpc('resolve_locality',
 * { p_lat, p_lng }) directly from the edge.
 */

import postgres from 'postgres';

type SqlClient = ReturnType<typeof postgres>;

export interface LocalityHierarchyRow {
  locality_id: string;
  layer: string;
  name: string;
  depth: number;
}

export interface LocalityNearbyRow {
  id: string;
  slug: string;
  layer: string;
  name: string;
  name_local: string | null;
  center: unknown;
}

/**
 * Returns the UUID of the finest locality whose boundary contains the point.
 * Falls back to nearest-center KNN if no boundary covers it.
 * Returns null if the localities table is empty.
 */
export async function resolveLocality(
  sql: SqlClient,
  lat: number,
  lng: number,
): Promise<string | null> {
  const rows = await (sql as postgres.Sql)`
    select resolve_locality(${lat}::float8, ${lng}::float8) as locality_id
  `;
  return (rows[0] as { locality_id: string | null } | undefined)?.locality_id ?? null;
}

/**
 * Returns all locality layers whose boundary contains the point, finest first.
 * Useful for breadcrumbs, multi-layer feed personalisation, and hierarchy display.
 * Returns an empty array if no boundaries cover the point.
 */
export async function resolveLocalityHierarchy(
  sql: SqlClient,
  lat: number,
  lng: number,
): Promise<LocalityHierarchyRow[]> {
  return (sql as postgres.Sql)`
    select locality_id, layer, name, depth
    from resolve_locality_hierarchy(${lat}::float8, ${lng}::float8)
  ` as unknown as Promise<LocalityHierarchyRow[]>;
}

/**
 * Returns localities whose center is within p_meters of the given point,
 * sorted nearest first.  Uses the GIST index on localities.center.
 */
export async function localitiesWithinRadius(
  sql: SqlClient,
  lat: number,
  lng: number,
  meters: number,
): Promise<LocalityNearbyRow[]> {
  return (sql as postgres.Sql)`
    select id, slug, layer, name, name_local, center
    from localities_within_radius(${lat}::float8, ${lng}::float8, ${meters}::int)
  ` as unknown as Promise<LocalityNearbyRow[]>;
}
