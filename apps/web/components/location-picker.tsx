'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, MapPin, ChevronDown, Map, X, Loader2, Search } from 'lucide-react';
import {
  readLocationCookieClient,
  writeLocationCookieClient,
  type SelectedLocation,
} from '@/lib/location-cookie.client';

const LocationMap = dynamic(() => import('./location-map').then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

type Preset = {
  label: string;
  value: string;
  lat: number;
  lng: number;
  kind: 'country' | 'city' | 'town' | 'block';
};

const PRESETS: Preset[] = [
  { label: 'All India', value: 'india', lat: 22.9734, lng: 78.6569, kind: 'country' },
  { label: 'Auroville', value: 'auroville', lat: 12.0052, lng: 79.8105, kind: 'town' },
  { label: 'Tiruvannamalai', value: 'tiruvannamalai', lat: 12.2253, lng: 79.0747, kind: 'city' },
  { label: 'Dharamshala', value: 'dharamshala', lat: 32.219, lng: 76.3234, kind: 'city' },
  { label: 'Bir', value: 'bir', lat: 32.0421, lng: 76.7236, kind: 'town' },
  { label: 'Guwahati', value: 'guwahati', lat: 26.1445, lng: 91.7362, kind: 'city' },
  { label: 'Patdi Block', value: 'patdi', lat: 23.1667, lng: 71.7333, kind: 'block' },
  { label: 'Bangalore', value: 'bangalore', lat: 12.9716, lng: 77.5946, kind: 'city' },
  { label: 'Pune', value: 'pune', lat: 18.5204, lng: 73.8567, kind: 'city' },
  { label: 'Mumbai', value: 'mumbai', lat: 19.076, lng: 72.8777, kind: 'city' },
];

type GeocodeResult = {
  label: string;
  kind: string;
  breadcrumb: string;
  city?: string;
  district?: string;
  state?: string;
  postcode?: string;
};

type SearchResult = {
  label: string;
  context: string;
  lat: number;
  lng: number;
  placeId: number;
};

async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  try {
    const resp = await fetch('/api/geocode/reverse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });
    if (!resp.ok) return null;
    return (await resp.json()) as GeocodeResult;
  } catch {
    return null;
  }
}

async function forwardGeocode(q: string): Promise<SearchResult[]> {
  try {
    const resp = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`);
    if (!resp.ok) return [];
    return (await resp.json()) as SearchResult[];
  } catch {
    return [];
  }
}

function MapSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[rgb(var(--muted))]">
      <Loader2 size={24} className="animate-spin text-[rgb(var(--muted-foreground))]" />
    </div>
  );
}

export function LocationPicker() {
  const [selected, setSelected] = useState<SelectedLocation>(() => ({
    label: PRESETS[0]!.label,
    kind: PRESETS[0]!.kind,
    lat: PRESETS[0]!.lat,
    lng: PRESETS[0]!.lng,
    source: 'preset',
  }));
  const [isOpen, setIsOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [busy, setBusy] = useState<null | 'locate' | 'geocode'>(null);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: selected.lat,
    lng: selected.lng,
  });
  const [mapMarker, setMapMarker] = useState<{ lat: number; lng: number } | null>({
    lat: selected.lat,
    lng: selected.lng,
  });
  const [mapBreadcrumb, setMapBreadcrumb] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchBusy, setSearchBusy] = useState(false);

  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = readLocationCookieClient();
    if (stored) {
      setSelected(stored);
      setMapCenter({ lat: stored.lat, lng: stored.lng });
      setMapMarker({ lat: stored.lat, lng: stored.lng });
      setMapBreadcrumb(stored.breadcrumb ?? null);
    }
    // Keep every LocationPicker instance on the page in sync. When one
    // instance commits a new location it dispatches the event below;
    // siblings (e.g. nav + hero) re-read the cookie so the chip label
    // updates everywhere without a reload.
    function onLocationChange(e: Event) {
      const detail = (e as CustomEvent).detail as SelectedLocation | undefined;
      if (!detail) return;
      setSelected(detail);
      setMapCenter({ lat: detail.lat, lng: detail.lng });
      setMapMarker({ lat: detail.lat, lng: detail.lng });
      setMapBreadcrumb(detail.breadcrumb ?? null);
    }
    window.addEventListener('sevapremi:location-changed', onLocationChange);
    return () => window.removeEventListener('sevapremi:location-changed', onLocationChange);
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearchBusy(true);
    const timer = setTimeout(async () => {
      const results = await forwardGeocode(q);
      setSearchResults(results);
      setSearchBusy(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const commit = useCallback((loc: SelectedLocation) => {
    setSelected(loc);
    writeLocationCookieClient(loc);
    // Notify in-page subscribers (HeroIntent, MobileActionBar, etc.) so they
    // re-read the cookie without polling. The harness ignores the event in
    // SSR via the typeof window guard.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sevapremi:location-changed', { detail: loc }));
    }
  }, []);

  const pickPreset = (p: Preset) => {
    const loc: SelectedLocation = {
      label: p.label,
      kind: p.kind,
      lat: p.lat,
      lng: p.lng,
      source: 'preset',
    };
    commit(loc);
    setIsOpen(false);
  };

  const useMyLocation = async () => {
    setError(null);
    if (!('geolocation' in navigator)) {
      setError('Geolocation not supported in this browser.');
      return;
    }
    setBusy('locate');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setBusy('geocode');
        const g = await reverseGeocode(lat, lng);
        setBusy(null);
        if (!g) {
          setError('Could not resolve your location. Try picking on the map.');
          return;
        }
        commit({
          label: g.label,
          kind: g.kind,
          breadcrumb: g.breadcrumb,
          lat,
          lng,
          source: 'geolocation',
        });
        setMapCenter({ lat, lng });
        setMapMarker({ lat, lng });
        setMapBreadcrumb(g.breadcrumb);
        setIsOpen(false);
      },
      (err) => {
        setBusy(null);
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Permission denied. Enable location or pick on the map.'
            : 'Could not get your location. Try picking on the map.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60_000 },
    );
  };

  const handleMapPick = useCallback(
    async (point: { lat: number; lng: number }) => {
      setMapMarker(point);
      setBusy('geocode');
      const g = await reverseGeocode(point.lat, point.lng);
      setBusy(null);
      if (!g) {
        setError('Could not resolve that point. Try another spot.');
        return;
      }
      setError(null);
      setMapBreadcrumb(g.breadcrumb);
      commit({
        label: g.label,
        kind: g.kind,
        breadcrumb: g.breadcrumb,
        lat: point.lat,
        lng: point.lng,
        source: 'map_click',
      });
    },
    [commit],
  );

  const pickSearchResult = useCallback(
    (r: SearchResult) => {
      setSearchQuery('');
      setSearchResults([]);
      const point = { lat: r.lat, lng: r.lng };
      setMapCenter(point);
      handleMapPick(point);
    },
    [handleMapPick],
  );

  return (
    <>
      <div ref={ref} className="relative">
        <button
          onClick={() => setIsOpen((p) => !p)}
          className="flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-1.5 text-sm hover:bg-[rgb(var(--muted))]"
          aria-label={`Current location: ${selected.label}`}
          title={selected.breadcrumb ?? selected.label}
        >
          <MapPin size={14} className="text-brand-700 dark:text-brand-300 shrink-0" />
          <span className="max-w-[120px] truncate">{selected.label}</span>
          <ChevronDown
            size={14}
            className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] shadow-lg">
            {selected.breadcrumb && (
              <div className="border-b border-[rgb(var(--border))] px-3 py-2 text-xs text-[rgb(var(--muted-foreground))]">
                {selected.breadcrumb}
              </div>
            )}
            <div className="border-b border-[rgb(var(--border))] p-1">
              <button
                onClick={useMyLocation}
                disabled={busy !== null}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[rgb(var(--muted))] disabled:opacity-60"
              >
                {busy === 'locate' || busy === 'geocode' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <LocateFixed size={14} className="text-brand-700 dark:text-brand-300" />
                )}
                {busy === 'locate'
                  ? 'Getting your location…'
                  : busy === 'geocode'
                    ? 'Resolving…'
                    : 'Use my location'}
              </button>
            </div>
            {error && (
              <div className="border-b border-[rgb(var(--border))] bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}
            <div className="max-h-56 overflow-y-auto py-1">
              {PRESETS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => pickPreset(p)}
                  className={[
                    'flex w-full items-center px-3 py-2 text-sm transition-colors hover:bg-[rgb(var(--muted))]',
                    selected.label === p.label && selected.source === 'preset'
                      ? 'text-brand-700 dark:text-brand-300 font-medium'
                      : '',
                  ].join(' ')}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="border-t border-[rgb(var(--border))] p-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowMap(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[rgb(var(--muted))]"
              >
                <Map size={14} />
                Select on map…
              </button>
            </div>
          </div>
        )}
      </div>

      {showMap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[rgb(var(--background))] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[rgb(var(--border))] px-5 py-3">
              <div>
                <h2 className="text-base font-semibold">Select your location</h2>
                <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                  Click the map to drop a pin, or use your current location.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowMap(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="rounded-lg p-1.5 hover:bg-[rgb(var(--muted))]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div
              ref={searchRef}
              className="relative border-b border-[rgb(var(--border))] px-3 py-2"
            >
              <div className="relative flex items-center">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 text-[rgb(var(--muted-foreground))]"
                />
                <input
                  type="text"
                  placeholder="Search for a place in India…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="focus:border-brand-700 dark:focus:border-brand-400 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] py-2 pl-8 pr-8 text-sm outline-none"
                />
                {searchBusy && (
                  <Loader2
                    size={14}
                    className="absolute right-3 animate-spin text-[rgb(var(--muted-foreground))]"
                  />
                )}
                {searchQuery && !searchBusy && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    className="absolute right-3 text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {searchResults.length > 0 && (
                <div className="absolute left-3 right-3 top-full z-50 mt-0.5 overflow-hidden rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] shadow-lg">
                  {searchResults.map((r) => (
                    <button
                      key={r.placeId}
                      onClick={() => pickSearchResult(r)}
                      className="flex w-full flex-col px-3 py-2 text-left transition-colors hover:bg-[rgb(var(--muted))]"
                    >
                      <span className="text-sm font-medium">{r.label}</span>
                      {r.context && (
                        <span className="text-xs text-[rgb(var(--muted-foreground))]">
                          {r.context}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-[380px] w-full">
              <LocationMap
                center={mapCenter}
                marker={mapMarker}
                zoom={selected.source === 'preset' ? 10 : 13}
                onPick={handleMapPick}
              />
            </div>

            <div className="flex flex-col gap-2 border-t border-[rgb(var(--border))] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-sm">
                <div className="truncate font-medium">{selected.label}</div>
                {(mapBreadcrumb ?? selected.breadcrumb) && (
                  <div className="truncate text-xs text-[rgb(var(--muted-foreground))]">
                    {mapBreadcrumb ?? selected.breadcrumb}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={useMyLocation}
                  disabled={busy !== null}
                  className="flex items-center gap-1.5 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-sm hover:bg-[rgb(var(--muted))] disabled:opacity-60"
                >
                  {busy === 'locate' || busy === 'geocode' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <LocateFixed size={14} />
                  )}
                  Use my location
                </button>
                <button
                  onClick={() => {
                    setShowMap(false);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="bg-brand-700 hover:bg-brand-800 rounded-full px-4 py-1.5 text-sm font-medium text-white"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
