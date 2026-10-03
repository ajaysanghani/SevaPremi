/**
 * Meter cookies — HMAC-signed, runtime-agnostic (Web Crypto, works in the
 * edge middleware *and* in Node server components / route handlers).
 *
 * Two cookies, both signed with METER_SECRET:
 *   sp_m    — per-device daily tally: { d:'YYYY-MM-DD'(IST), t, c:{ class:n } }
 *   sp_tier — viewer tier hint:        { tier:'guest'|'registered'|'paid', ts }
 *
 * Per-device counting is acceptable for a nudge system — this is UX, not billing.
 * NO database is touched here; the middleware stays DB-free.
 */
import type { MeterPageClass, MeterTier } from '@sevapremi/validators';

export const METER_COOKIE = 'sp_m';
export const TIER_COOKIE = 'sp_tier';

// 36h: comfortably spans one IST day; the embedded date drives the real reset.
export const METER_COOKIE_MAX_AGE = 60 * 60 * 36;
// Tier hint is re-derived on login / purchase / stale visit; keep it a month.
export const TIER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const SECRET = process.env.METER_SECRET || 'dev-only-meter-secret-change-me-in-production';

export type MeterState = {
  d: string; // IST date 'YYYY-MM-DD'
  t: number; // total today
  c: Partial<Record<MeterPageClass, number>>;
};

export type TierState = {
  tier: MeterTier;
  ts: number; // epoch ms when derived
};

// ---------------------------------------------------------------------------
// IST date helpers — daily reset happens at IST midnight, anywhere on Earth.
// ---------------------------------------------------------------------------

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Current calendar date in IST as 'YYYY-MM-DD'. */
export function istDateString(now: number = Date.now()): string {
  const ist = new Date(now + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---------------------------------------------------------------------------
// base64url (no Buffer — works in edge + node)
// ---------------------------------------------------------------------------

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------------------------------------------------------------------------
// HMAC-SHA256 sign / verify (Web Crypto)
// ---------------------------------------------------------------------------

let keyPromise: Promise<CryptoKey> | null = null;
function getKey(): Promise<CryptoKey> {
  if (!keyPromise) {
    keyPromise = crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
  }
  return keyPromise;
}

async function sign(payload: string): Promise<string> {
  const key = await getKey();
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

/** Constant-time-ish equality on short signatures. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Pack an object into `payload.sig`. */
export async function packSigned(obj: unknown): Promise<string> {
  const json = JSON.stringify(obj);
  const payload = toBase64Url(new TextEncoder().encode(json));
  const sig = await sign(payload);
  return `${payload}.${sig}`;
}

/** Verify + parse `payload.sig`; null on tamper / malformed / missing. */
export async function unpackSigned<T>(value: string | undefined | null): Promise<T | null> {
  if (!value) return null;
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  const expected = await sign(payload);
  if (!safeEqual(sig, expected)) return null;
  try {
    const json = new TextDecoder().decode(fromBase64Url(payload));
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Typed wrappers
// ---------------------------------------------------------------------------

export const packMeter = (s: MeterState) => packSigned(s);

export async function unpackMeter(value: string | undefined | null): Promise<MeterState | null> {
  const s = await unpackSigned<MeterState>(value);
  if (!s || typeof s.d !== 'string' || typeof s.t !== 'number' || typeof s.c !== 'object') {
    return null;
  }
  return s;
}

export const packTier = (s: TierState) => packSigned(s);

export async function unpackTier(value: string | undefined | null): Promise<TierState | null> {
  const s = await unpackSigned<TierState>(value);
  if (!s || typeof s.tier !== 'string' || typeof s.ts !== 'number') return null;
  return s;
}

/** Shared cookie attributes for both meter cookies. */
export function meterCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}
