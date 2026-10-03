// Great-circle distance between two lat/lng points using the haversine
// formula. Returns distance in kilometres. Good enough for our scale (India
// at ~6 km granularity); for shorter-range or higher-precision work, swap
// in PostGIS or Vincenty later.
//
// Inputs accept null coords (Drizzle returns numeric columns as strings, so
// callers parse first and may pass null when a locality has no coords yet).

export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const x = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(x)));
}

// Parse a Postgres numeric (string) into a LatLng — returns null if either
// side is missing/invalid, so callers can skip events whose locality has no
// coordinates without a separate null check at every site.
export function parseLatLng(
  lat: string | number | null | undefined,
  lng: string | number | null | undefined,
): LatLng | null {
  if (lat == null || lng == null) return null;
  const latN = typeof lat === 'string' ? Number(lat) : lat;
  const lngN = typeof lng === 'string' ? Number(lng) : lng;
  if (!Number.isFinite(latN) || !Number.isFinite(lngN)) return null;
  if (latN < -90 || latN > 90 || lngN < -180 || lngN > 180) return null;
  return { lat: latN, lng: lngN };
}

// Pretty-print a distance for display. Under 1 km → "750 m". Otherwise
// round to one decimal up to 10 km, then to the nearest whole km.
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}
