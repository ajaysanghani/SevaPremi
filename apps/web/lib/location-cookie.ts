import 'server-only';
import { cookies } from 'next/headers';
import {
  LOCATION_COOKIE,
  selectedLocationSchema,
  type SelectedLocation,
} from './location-cookie-shared';

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function getSelectedLocation(): Promise<SelectedLocation | null> {
  const store = await cookies();
  const raw = store.get(LOCATION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = selectedLocationSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function setSelectedLocation(loc: SelectedLocation): Promise<void> {
  const store = await cookies();
  store.set(LOCATION_COOKIE, JSON.stringify(loc), {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
    httpOnly: false,
  });
}

export { LOCATION_COOKIE, selectedLocationSchema };
export type { SelectedLocation };
