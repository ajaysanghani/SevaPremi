'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type GeoState = 'idle' | 'prompting' | 'granted' | 'denied' | 'unsupported';

export type GeoCoords = { lat: number; lng: number };

type Snapshot = {
  state: GeoState;
  coords: GeoCoords | null;
  error: string | null;
};

const SESSION_KEY = 'sevapremi:geo';

function readSession(): Snapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Snapshot;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(snap: Snapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(snap));
  } catch {
    // Quota / private-mode failures are non-fatal.
  }
}

// Browser geolocation with a small state machine. The first call to
// `request()` triggers the system permission prompt; the result is cached
// in sessionStorage so navigations within the session don't re-prompt.
// Pages that want the coords on mount can pass `auto: true` to fire the
// request once the component renders. SSR-safe — the hook returns 'idle'
// on the server.
export function useGeolocation(opts: { auto?: boolean } = {}): {
  state: GeoState;
  coords: GeoCoords | null;
  error: string | null;
  request: () => void;
  reset: () => void;
} {
  const [snap, setSnap] = useState<Snapshot>(() => {
    return readSession() ?? { state: 'idle', coords: null, error: null };
  });
  const autoFiredRef = useRef(false);

  const setAndPersist = useCallback((next: Snapshot) => {
    setSnap(next);
    writeSession(next);
  }, []);

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setAndPersist({ state: 'unsupported', coords: null, error: null });
      return;
    }
    setAndPersist({ state: 'prompting', coords: null, error: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setAndPersist({
          state: 'granted',
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          error: null,
        });
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setAndPersist({
          state: denied ? 'denied' : 'unsupported',
          coords: null,
          error: err.message,
        });
      },
      { enableHighAccuracy: false, maximumAge: 5 * 60 * 1000, timeout: 10_000 },
    );
  }, [setAndPersist]);

  const reset = useCallback(() => {
    setAndPersist({ state: 'idle', coords: null, error: null });
  }, [setAndPersist]);

  useEffect(() => {
    if (!opts.auto) return;
    if (autoFiredRef.current) return;
    // Only auto-fire if we have no prior outcome cached.
    if (snap.state !== 'idle') return;
    autoFiredRef.current = true;
    request();
  }, [opts.auto, snap.state, request]);

  return { state: snap.state, coords: snap.coords, error: snap.error, request, reset };
}
