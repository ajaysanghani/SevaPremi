import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const schema = z.object({
  lat: z.number().gte(-90).lte(90),
  lng: z.number().gte(-180).lte(180),
});

type CacheEntry = { value: ResolvedLocation; expires: number };
type ResolvedLocation = {
  label: string;
  kind:
    | 'neighbourhood'
    | 'suburb'
    | 'village'
    | 'hamlet'
    | 'town'
    | 'city'
    | 'county'
    | 'state_district'
    | 'state'
    | 'unknown';
  breadcrumb: string;
  city?: string;
  district?: string;
  state?: string;
  postcode?: string;
  country?: string;
  raw: Record<string, string | undefined>;
};

const CACHE_MAX = 500;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

let lastCallAt = 0;
const MIN_GAP_MS = 1100;

function cacheKey(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function cacheGet(key: string): ResolvedLocation | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  cache.delete(key);
  cache.set(key, hit);
  return hit.value;
}

function cacheSet(key: string, value: ResolvedLocation) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
}

async function throttle() {
  const now = Date.now();
  const wait = Math.max(0, lastCallAt + MIN_GAP_MS - now);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallAt = Date.now();
}

function pickLabel(
  address: Record<string, string | undefined>,
  displayName: string,
): { label: string; kind: ResolvedLocation['kind'] } {
  const order: Array<[ResolvedLocation['kind'], string]> = [
    ['neighbourhood', address.neighbourhood ?? ''],
    ['neighbourhood', address.quarter ?? ''],
    ['suburb', address.suburb ?? ''],
    ['village', address.village ?? ''],
    ['hamlet', address.hamlet ?? ''],
    ['town', address.town ?? ''],
    ['city', address.city ?? ''],
    ['county', address.county ?? ''],
    ['state_district', address.state_district ?? ''],
    ['state', address.state ?? ''],
  ];
  for (const [kind, value] of order) {
    if (value) return { label: value, kind };
  }
  return {
    label: displayName.split(',')[0]?.trim() || 'Unknown location',
    kind: 'unknown',
  };
}

function buildBreadcrumb(parts: Array<string | undefined>): string {
  return parts.filter((p): p is string => Boolean(p && p.length > 0)).join(' · ');
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  }
  const { lat, lng } = parsed.data;
  const key = cacheKey(lat, lng);

  const cached = cacheGet(key);
  if (cached) return NextResponse.json(cached);

  const base = process.env.NOMINATIM_URL ?? 'https://nominatim.openstreetmap.org';
  const email = process.env.NOMINATIM_CONTACT_EMAIL ?? '';
  const url = new URL('/reverse', base);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('zoom', '15');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'en');
  if (email) url.searchParams.set('email', email);

  await throttle();

  let resp: Response;
  try {
    resp = await fetch(url.toString(), {
      headers: {
        'User-Agent': `SevaPremi/0.1 (${email || 'no-contact'})`,
        Referer: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
      },
    });
  } catch {
    return NextResponse.json({ error: 'upstream_unreachable' }, { status: 502 });
  }

  if (!resp.ok) {
    return NextResponse.json({ error: 'upstream_error', status: resp.status }, { status: 502 });
  }

  const data = (await resp.json()) as {
    display_name?: string;
    address?: Record<string, string | undefined>;
  };
  const address = data.address ?? {};
  const { label, kind } = pickLabel(address, data.display_name ?? '');
  const city = address.city ?? address.town ?? address.village ?? address.hamlet;
  const district = address.county ?? address.state_district;
  const breadcrumb = buildBreadcrumb([
    label,
    city && city !== label ? city : undefined,
    district && district !== city && district !== label ? district : undefined,
    address.state,
    address.postcode,
  ]);
  const resolved: ResolvedLocation = {
    label,
    kind,
    breadcrumb,
    city,
    district,
    state: address.state,
    postcode: address.postcode,
    country: address.country,
    raw: address,
  };

  cacheSet(key, resolved);
  return NextResponse.json(resolved);
}
