/**
 * Meter settings reader.
 *
 * Reads `public.meter.*` rows from `app_settings` via a single PostgREST fetch
 * with the anon key (RLS exposes `public.%` keys to anon). Cached in-module for
 * 60s so a warm Fluid-Compute instance serves many requests per fetch — the
 * middleware does ZERO per-request DB round-trips.
 *
 * Fail-safe: any error → metering OFF (never wall a real user because settings
 * couldn't load). Local verification: set METER_FORCE_ENABLED=true to flip the
 * kill-switch on without touching the database (uses the seeded defaults).
 */
import type { MeterSettings } from '@sevapremi/validators';

const TTL_MS = 60_000;

// Mirrors the migration seed (20260611000005). Used as the base that fetched
// rows overlay, and as the fallback when the table/fetch is unavailable.
export const DEFAULT_METER_SETTINGS: MeterSettings = {
  enabled: false,
  limits: {
    guest: { daily: 10, per_class: 3 },
    registered: { daily: 20, per_class: 5 },
    paid: { daily: 100, per_class: null },
  },
  page_classes: ['hub', 'profile', 'content', 'action', 'event', 'directory'],
  exempt_paths: [
    '/',
    '/dashboard',
    '/membership',
    '/admin',
    '/login',
    '/signup',
    '/auth',
    '/help',
    '/legal',
  ],
};

let cache: { at: number; value: MeterSettings } | null = null;

function applyForceFlag(settings: MeterSettings): MeterSettings {
  if (process.env.METER_FORCE_ENABLED === 'true') return { ...settings, enabled: true };
  if (process.env.METER_FORCE_ENABLED === 'false') return { ...settings, enabled: false };
  return settings;
}

async function fetchSettings(): Promise<MeterSettings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return DEFAULT_METER_SETTINGS;

  const endpoint = `${url}/rest/v1/app_settings?select=key,value&key=like.public.meter.*`;
  const res = await fetch(endpoint, {
    headers: { apikey: anon, Authorization: `Bearer ${anon}` },
    // Never let Next cache this at the fetch layer — we manage our own TTL.
    cache: 'no-store',
  });
  if (!res.ok) return DEFAULT_METER_SETTINGS;

  const rows = (await res.json()) as { key: string; value: unknown }[];
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const merged: MeterSettings = {
    ...DEFAULT_METER_SETTINGS,
    enabled:
      typeof map.get('public.meter.enabled') === 'boolean'
        ? (map.get('public.meter.enabled') as boolean)
        : DEFAULT_METER_SETTINGS.enabled,
    limits:
      (map.get('public.meter.limits') as MeterSettings['limits'] | undefined) ??
      DEFAULT_METER_SETTINGS.limits,
    page_classes:
      (map.get('public.meter.page_classes') as MeterSettings['page_classes'] | undefined) ??
      DEFAULT_METER_SETTINGS.page_classes,
    exempt_paths:
      (map.get('public.meter.exempt_paths') as string[] | undefined) ??
      DEFAULT_METER_SETTINGS.exempt_paths,
  };
  return merged;
}

/** Get current meter settings (60s cached). Always resolves; never throws. */
export async function getMeterSettings(): Promise<MeterSettings> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return applyForceFlag(cache.value);

  let value = DEFAULT_METER_SETTINGS;
  try {
    value = await fetchSettings();
  } catch {
    value = DEFAULT_METER_SETTINGS;
  }
  cache = { at: now, value };
  return applyForceFlag(value);
}

/** Test/dev hook — drop the cache so the next read re-fetches. */
export function clearMeterSettingsCache(): void {
  cache = null;
}
