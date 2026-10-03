'use client';

/**
 * Client-side geocoding helpers shared by the location pickers.
 * Thin wrappers over the app's Nominatim-backed API routes — never call
 * Nominatim directly from the browser (rate limits + CORS).
 */

export type GeocodeResult = {
  label: string;
  kind: string;
  breadcrumb: string;
  city?: string;
  district?: string;
  state?: string;
  postcode?: string;
};

export type ForwardResult = {
  label: string;
  context: string;
  lat: number;
  lng: number;
  placeId: number;
};

/** lat/lng → place label + breadcrumb (reverse geocode). */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  try {
    const resp = await fetch('/api/geocode/reverse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });
    if (!resp.ok) return null;
    return (await resp.json()) as GeocodeResult;
  } catch {
    return null;
  }
}

/** free-text query → candidate places with coordinates (forward geocode). */
export async function forwardGeocode(q: string): Promise<ForwardResult[]> {
  try {
    const resp = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`);
    if (!resp.ok) return [];
    return (await resp.json()) as ForwardResult[];
  } catch {
    return [];
  }
}
