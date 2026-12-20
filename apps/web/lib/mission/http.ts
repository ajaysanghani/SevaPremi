import 'server-only';

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: NO_STORE });

export const fail = (error: string, status: number) => json({ error }, status);

/** Logs the reason without request content, and answers with a retryable error. */
export function upstreamFailure(where: string, error: unknown) {
  console.error(`[mission] ${where}`, error instanceof Error ? error.message : 'unknown error');
  return fail('upstream', 502);
}

const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, { count: number; resetAt: number }>();

/** Best-effort limit per server instance: slows casual abuse, not a distributed attack. */
function isRateLimited(key: string, limit: number, now = Date.now()): boolean {
  if (hits.size > 5000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

/** Same-origin JSON from our own page: returns the body, or the Response that rejects it. */
export async function readRequest(
  request: Request,
  route: string,
  limit: number,
): Promise<{ body: Record<string, unknown> } | { rejected: Response }> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host || !URL.canParse(origin) || new URL(origin).host !== host)
    return { rejected: fail('origin', 403) };

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (isRateLimited(`${route}:${ip}`, limit)) return { rejected: fail('rate_limited', 429) };

  const raw = await request.text();
  if (raw.length > 40_000) return { rejected: fail('too_large', 413) };
  try {
    const body: unknown = JSON.parse(raw);
    if (body && typeof body === 'object' && !Array.isArray(body))
      return { body: body as Record<string, unknown> };
  } catch {
    // Falls through to the rejection below.
  }
  return { rejected: fail('invalid', 400) };
}
