'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LOCATION_COOKIE, selectedLocationSchema } from '@/lib/location-cookie-shared';

const ALL_INDIA_LABEL = 'All India';

function readLocalityLabel(): string | null {
  const raw = document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${LOCATION_COOKIE}=`))
    ?.slice(LOCATION_COOKIE.length + 1);
  if (!raw) return null;
  try {
    const parsed = selectedLocationSchema.safeParse(JSON.parse(decodeURIComponent(raw)));
    return parsed.success ? parsed.data.label : null;
  } catch {
    return null;
  }
}

/**
 * Bridges the cookie-free server render with the user's saved locality.
 * The /problems page no longer reads the sp_loc cookie on the server (so the
 * bare URL can prerender). This component reads it client-side and navigates
 * to ?locality=<label> so the filtered view renders.
 *
 * No visual output.
 */
export function LocalityCookieRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    function applyLocality(label: string) {
      const params = new URLSearchParams(searchParams.toString());
      if (label && label !== ALL_INDIA_LABEL) {
        if (params.get('locality') === label) return;
        params.set('locality', label);
      } else {
        if (!params.has('locality')) return;
        params.delete('locality');
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    }

    // On mount: URL param is authoritative; only apply the cookie when absent.
    if (!searchParams.has('locality')) {
      const label = readLocalityLabel();
      if (label) applyLocality(label);
    }

    // On picker change: always reflect the new cookie value.
    const handler = () => applyLocality(readLocalityLabel() ?? '');
    window.addEventListener('sevapremi:location-changed', handler);
    return () => window.removeEventListener('sevapremi:location-changed', handler);
  }, [router, pathname, searchParams]);

  return null;
}
