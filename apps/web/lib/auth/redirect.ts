/**
 * Centralized OAuth + magic-link redirect URL builder.
 *
 * Why this exists: callers used to hand-roll
 *   `${window.location.origin}/auth/callback`
 * which silently lands users on the wrong domain when Supabase's
 * "Site URL" allow-list doesn't include the current origin.
 * That caused the welcome-page bug (P2.8 plan) where users on
 * sevapremi.com bounced to a stale Vercel preview URL after
 * Google OAuth. Centralising the logic here means:
 *
 *   1. Production reads `NEXT_PUBLIC_APP_URL` (set per Vercel env)
 *      so the canonical domain is always the source of truth.
 *   2. Vercel previews and local dev fall back to
 *      `window.location.origin` ONLY when no env var is set —
 *      which is fine because Supabase's Additional-Redirect-URLs
 *      allow-list explicitly whitelists those origins.
 *   3. The ESLint rule in apps/web/.eslintrc.json blocks any new
 *      use of `window.location.origin` outside this file.
 *
 * Operational pairing: see docs/runbook.md → "Auth & redirects"
 * for the Supabase dashboard configuration that has to match.
 */

const CALLBACK_PATH = '/auth/callback';

function readPublicAppUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL;
  if (!raw) return null;
  // Strip trailing slash if any — we always append paths.
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

function readClientOrigin(): string | null {
  if (typeof window === 'undefined') return null;
  return window.location.origin;
}

/**
 * Returns the canonical origin to use for auth redirects.
 *
 * - Server: returns NEXT_PUBLIC_APP_URL or throws (server-side
 *   auth callbacks without a configured APP_URL is a config error).
 * - Client: prefers NEXT_PUBLIC_APP_URL when set, otherwise
 *   falls back to window.location.origin (dev / preview).
 */
function authOrigin(): string {
  const fromEnv = readPublicAppUrl();
  if (fromEnv) return fromEnv;

  const fromClient = readClientOrigin();
  if (fromClient) return fromClient;

  throw new Error(
    'NEXT_PUBLIC_APP_URL is not set and no window context — cannot build auth redirect URL.',
  );
}

/**
 * Returns true if `next` is a same-origin path we'd be willing to
 * pass through the OAuth callback. Rejects absolute URLs to a
 * different origin (open-redirect protection).
 */
function isSafeNextPath(next: string): boolean {
  if (next.startsWith('//')) return false; // protocol-relative
  if (next.startsWith('/')) return true; // same-origin path
  // Reject everything else (absolute URLs, javascript:, data:, etc.)
  return false;
}

export type BuildAuthCallbackUrlOpts = {
  /** Same-origin path to pass through after the auth exchange. */
  next?: string;
};

/**
 * Build the canonical OAuth callback URL.
 *
 * @example
 *   buildAuthCallbackUrl()
 *   // → "https://sevapremi.com/auth/callback"
 *
 *   buildAuthCallbackUrl({ next: '/welcome' })
 *   // → "https://sevapremi.com/auth/callback?next=/welcome"
 */
export function buildAuthCallbackUrl(opts: BuildAuthCallbackUrlOpts = {}): string {
  const origin = authOrigin();
  const base = `${origin}${CALLBACK_PATH}`;

  if (!opts.next) return base;
  if (!isSafeNextPath(opts.next)) return base;

  const params = new URLSearchParams({ next: opts.next });
  return `${base}?${params.toString()}`;
}
