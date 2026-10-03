'use client';

import { useEffect } from 'react';
import { refreshTierCookie } from '@/lib/meter/actions';

/**
 * Invisible helper that re-derives the signed sp_tier cookie from the DB.
 * Server Components can't set cookies, so we trigger the server action from a
 * mounted client island. Runs once per browser session unless `force` is set
 * (e.g. right after a membership purchase, or when the hint is stale >24h).
 */
export function TierSync({ force = false }: { force?: boolean }) {
  useEffect(() => {
    const KEY = 'sp_tier_synced';
    if (!force && sessionStorage.getItem(KEY)) return;
    void refreshTierCookie().finally(() => {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {
        // sessionStorage may be unavailable (private mode) — non-fatal.
      }
    });
  }, [force]);

  return null;
}
