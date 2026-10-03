'use client';

/**
 * LocationCapture — inline "pick a point" control for forms.
 *
 * Three ways in, one way out: tap "Use my current location" (GPS), search a
 * place, or tap/drag on the map. Each resolves to { lat, lng, geocode } via
 * reverse-geocode and fires onPick. Reuses the MapLibre <LocationMap> and the
 * shared geocode helpers. Unlike the global nav LocationPicker this renders
 * inline (no modal) so it sits naturally inside the profile builder.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  forwardGeocode,
  reverseGeocode,
  type ForwardResult,
  type GeocodeResult,
} from '@/lib/geo/geocode.client';

const LocationMap = dynamic(() => import('./location-map').then((m) => m.LocationMap), {
  ssr: false,
  loading: () => (
    <div className="bg-surface-sunken flex h-full w-full items-center justify-center">
      <Loader2 className="text-ink-muted size-5 animate-spin" aria-hidden />
    </div>
  ),
});

const INDIA_CENTER = { lat: 22.9734, lng: 78.6569 };

export type PickedLocation = {
  lat: number;
  lng: number;
  geocode: GeocodeResult | null;
};

export function LocationCapture({
  marker,
  onPick,
  label,
  breadcrumb,
}: {
  marker: { lat: number; lng: number } | null;
  onPick: (picked: PickedLocation) => void;
  label?: string | null;
  breadcrumb?: string | null;
}) {
  const [center, setCenter] = useState<{ lat: number; lng: number }>(marker ?? INDIA_CENTER);
  const [busy, setBusy] = useState<null | 'locate' | 'geocode'>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ForwardResult[]>([]);
  const [searching, setSearching] = useState(false);

  const resolve = useCallback(
    async (lat: number, lng: number) => {
      setBusy('geocode');
      const geocode = await reverseGeocode(lat, lng);
      setBusy(null);
      onPick({ lat, lng, geocode });
    },
    [onPick],
  );

  const handleMapPick = useCallback(
    (p: { lat: number; lng: number }) => {
      setError(null);
      setCenter(p);
      void resolve(p.lat, p.lng);
    },
    [resolve],
  );

  function useMyLocation() {
    setError(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setError('Location isn’t available here — search or tap the map instead.');
      return;
    }
    setBusy('locate');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setCenter({ lat, lng });
        void resolve(lat, lng);
      },
      (err) => {
        setBusy(null);
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied — search or tap the map instead.'
            : 'Couldn’t get your location — search or tap the map instead.',
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  // Debounced forward-geocode search.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      setResults(await forwardGeocode(q));
      setSearching(false);
    }, 400);
    return () => clearTimeout(t);
  }, [query]);

  const pickSearchResult = useCallback(
    (r: ForwardResult) => {
      setQuery('');
      setResults([]);
      setCenter({ lat: r.lat, lng: r.lng });
      void resolve(r.lat, r.lng);
    },
    [resolve],
  );

  const locating = busy === 'locate';
  const geocoding = busy === 'geocode';

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={useMyLocation}
        disabled={busy !== null}
        className="border-brand-600 text-brand-800 hover:bg-brand-50 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 sm:w-auto"
      >
        {locating || geocoding ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <LocateFixed className="size-4" aria-hidden />
        )}
        {locating ? 'Finding you…' : geocoding ? 'Naming the spot…' : 'Use my current location'}
      </button>

      <div className="relative">
        <Search
          className="text-ink-muted pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2"
          aria-hidden
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Or search a place in India…"
          aria-label="Search for a place"
          className="bg-surface border-border focus:border-accent-saffron focus:ring-ring/30 min-h-[44px] w-full rounded-xl border py-2.5 pl-9 pr-9 text-sm outline-none transition focus:ring-2"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="text-ink-muted hover:text-ink absolute right-3 top-1/2 -translate-y-1/2"
            aria-label="Clear search"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
        {searching ? (
          <Loader2
            className="text-ink-muted absolute right-9 top-1/2 size-4 -translate-y-1/2 animate-spin"
            aria-hidden
          />
        ) : null}
        {results.length > 0 ? (
          <ul className="bg-surface border-border absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border shadow-lg">
            {results.map((r) => (
              <li key={r.placeId}>
                <button
                  type="button"
                  onClick={() => pickSearchResult(r)}
                  className="hover:bg-surface-sunken flex min-h-[44px] w-full flex-col px-4 py-2 text-left"
                >
                  <span className="text-ink text-sm font-medium">{r.label}</span>
                  {r.context ? <span className="text-ink-muted text-xs">{r.context}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="border-border h-60 w-full overflow-hidden rounded-xl border">
        <LocationMap
          center={center}
          marker={marker}
          zoom={marker ? 14 : 4}
          onPick={handleMapPick}
        />
      </div>

      {label ? (
        <p className="text-ink flex items-start gap-1.5 text-sm">
          <MapPin className="text-brand-600 mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-medium">{label}</span>
            {breadcrumb ? <span className="text-ink-muted block text-xs">{breadcrumb}</span> : null}
          </span>
        </p>
      ) : (
        <p className="text-ink-muted text-xs">
          Tap the map to drop a pin, or use the buttons above.
        </p>
      )}

      {error ? (
        <p role="alert" className="text-danger text-xs" aria-live="polite">
          {error}
        </p>
      ) : null}
    </div>
  );
}
