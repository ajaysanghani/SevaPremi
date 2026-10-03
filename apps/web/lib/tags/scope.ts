import { STATES_BY_ZONE, type ZoneKey } from '@/lib/geo/zones';

export type ViewerLocation = {
  primary_locality_id: string | null;
  lat: number | null;
  lng: number | null;
};

export type LocalityRow = {
  id: string;
  name: string;
  type: string;
  parent_id: string | null;
  lat: number | null;
  lng: number | null;
};

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sa =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(sa)));
}

export function localitiesWithinRadiusKm(
  origin: { lat: number; lng: number },
  radiusKm: number,
  rows: readonly LocalityRow[],
): string[] {
  const ids: string[] = [];
  for (const row of rows) {
    if (row.lat == null || row.lng == null) continue;
    const d = haversineKm(origin, { lat: row.lat, lng: row.lng });
    if (d <= radiusKm) ids.push(row.id);
  }
  return ids;
}

export function ancestorOfType(
  startId: string,
  targetType: string,
  rows: readonly LocalityRow[],
): LocalityRow | null {
  const byId = new Map(rows.map((r) => [r.id, r]));
  let cursor: LocalityRow | undefined = byId.get(startId);
  let depth = 0;
  while (cursor && depth < 12) {
    if (cursor.type === targetType) return cursor;
    if (!cursor.parent_id) return null;
    cursor = byId.get(cursor.parent_id);
    depth += 1;
  }
  return null;
}

export function localitiesInZone(zone: ZoneKey, rows: readonly LocalityRow[]): string[] {
  const states = new Set(STATES_BY_ZONE[zone]);
  return rows.filter((r) => r.type === 'state' && states.has(r.name)).map((r) => r.id);
}
