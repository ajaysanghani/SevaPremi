'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Re-fetches the server component when the global location selector changes,
 * so the near→far chapter list re-sorts without a manual reload. Mirrors the
 * 'sevapremi:location-changed' contract used by EventsDiscovery.
 */
export function LocationRefresh() {
  const router = useRouter();
  useEffect(() => {
    function onChange() {
      router.refresh();
    }
    window.addEventListener('sevapremi:location-changed', onChange);
    return () => window.removeEventListener('sevapremi:location-changed', onChange);
  }, [router]);
  return null;
}
