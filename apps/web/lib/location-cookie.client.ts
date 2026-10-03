'use client';

import {
  LOCATION_COOKIE,
  selectedLocationSchema,
  type SelectedLocation,
} from './location-cookie-shared';

const ONE_YEAR = 60 * 60 * 24 * 365;

export function readLocationCookieClient(): SelectedLocation | null {
  if (typeof document === 'undefined') return null;
  const row = document.cookie.split('; ').find((r) => r.startsWith(`${LOCATION_COOKIE}=`));
  if (!row) return null;
  try {
    const value = decodeURIComponent(row.split('=')[1] ?? '');
    const parsed = selectedLocationSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeLocationCookieClient(loc: SelectedLocation): void {
  if (typeof document === 'undefined') return;
  const value = encodeURIComponent(JSON.stringify(loc));
  document.cookie = `${LOCATION_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

export { selectedLocationSchema };
export type { SelectedLocation };
