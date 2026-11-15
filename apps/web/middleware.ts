import { type NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { isAllowedPath, isBlockedPath, isRootMetadataPath } from './lib/routes';

const intlMiddleware = createMiddleware(routing);

const LOCALE_PREFIX = new RegExp(`^/(${(routing.locales as readonly string[]).join('|')})(?=/|$)`);

const NOT_FOUND_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found · SevaPremi</title></head><body><h1>Page not found</h1><p><a href="/">Go to SevaPremi home</a></p></body></html>';

function notFound(): NextResponse {
  return new NextResponse(NOT_FOUND_HTML, {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

/**
 * Allowlist edge gate. Blocked paths (admin/auth/api/probes) and unknown paths
 * 404 without rendering the app; known routes pass to next-intl.
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const bare = pathname.replace(LOCALE_PREFIX, '') || '/';

  if (isBlockedPath(bare)) return notFound();

  // skipTrailingSlashRedirect is on so probes 404 before this redirect.
  if (pathname.length > 1 && pathname.endsWith('/')) {
    // A plain URL: NextURL remembers the original trailing slash and re-adds it.
    const url = new URL(request.url);
    url.pathname = pathname.replace(/\/+$/, '') || '/';
    return NextResponse.redirect(url, 308);
  }

  // Public files, root metadata routes and the two API routes we keep.
  if (bare.startsWith('/api/') || /\.[a-z0-9]+$/i.test(bare) || isRootMetadataPath(pathname)) {
    return NextResponse.next();
  }

  if (!isAllowedPath(bare)) return notFound();

  // next-intl collapses /en/x to /x with a 307; the move is permanent.
  const response = intlMiddleware(request);
  const location = response.headers.get('location');
  if (response.status === 307 && location) return NextResponse.redirect(location, 308);
  return response;
}

export const config = {
  // Everything except Next internals and static asset types, which need no gate and
  // would otherwise bill one invocation each. Probe paths (.php, .env, …) still reach it.
  matcher: [
    '/((?!_next/static|_next/image|_vercel|.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico|gif|woff2?|webmanifest)$).*)',
  ],
};
