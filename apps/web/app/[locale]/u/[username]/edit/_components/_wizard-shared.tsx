'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { Check, LocateFixed, Loader2, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
import { addInterest, removeInterest } from '../../actions';
import { addProfilePlace, updateProfilePlace, deleteProfilePlace } from '../actions';
import { AddTagDialog, AddLocalityDialog } from '@/components/taxonomy';
import { LocationCapture, type PickedLocation } from '@/components/location-capture';
import { reverseGeocode } from '@/lib/geo/geocode.client';

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

// Member-facing relations offered by the place editor (ADR 017). Legacy kinds
// (work/native/vacation) remain valid in the DB but are no longer offered.
export const PLACE_RELATION_LABELS: Record<string, string> = {
  home: 'I live here',
  other: 'I serve here',
  want_to_transform: 'I want to transform it',
  aspire_to_visit: 'I aspire to visit',
  volunteer_target: 'I want to volunteer here',
};

export type ProfilePlaceRow = {
  id: string;
  kind: string;
  title: string;
  lat: number | null;
  lng: number | null;
  localityId: string | null;
  localityName: string | null;
  isPrimary: boolean;
  isPublic: boolean;
  sortOrder: number;
};

export type CategoryOption = {
  id: string;
  label: string;
  icon: string | null;
};

export type TagFollow = {
  id: string;
  label: string;
};

export type LocalityFollow = {
  id: string;
  name: string;
};

export type WizardData = {
  tagline: string;
  bio: string;
  primaryLocalityId: string | null;
  primaryLocalityName: string | null;
};

type LocalityOption = {
  id: string;
  name: string;
  slug: string;
};

// ---------------------------------------------------------------------------
// LocalitySearch — name search with an optional "use my current location"
// assist (GPS → reverse-geocode → match a saved locality by name).
// ---------------------------------------------------------------------------

export function LocalitySearch({
  value,
  name,
  placeholder,
  onChange,
  onClear,
  enableGps = false,
}: {
  value: string;
  name: string | null;
  placeholder: string;
  onChange: (id: string, name: string) => void;
  onClear: () => void;
  enableGps?: boolean;
}) {
  const [query, setQuery] = useState(name ?? '');
  const [results, setResults] = useState<LocalityOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);

  useEffect(() => {
    if (!name) setQuery('');
    else setQuery(name);
  }, [name]);

  async function runSearch(q: string): Promise<LocalityOption[]> {
    try {
      const res = await fetch(`/api/localities/search?q=${encodeURIComponent(q)}&limit=8`);
      if (!res.ok) return [];
      const json = (await res.json()) as { localities: LocalityOption[] };
      return json.localities ?? [];
    } catch {
      return [];
    }
  }

  function handleInput(q: string) {
    setQuery(q);
    setGpsNote(null);
    if (value) onClear();
    if (timerRef.current) clearTimeout(timerRef.current);
    if (q.length < 2) {
      setResults([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      setResults(await runSearch(q));
      setSearching(false);
    }, 300);
  }

  function pick(opt: LocalityOption) {
    setQuery(opt.name);
    setResults([]);
    setGpsNote(null);
    onChange(opt.id, opt.name);
  }

  function clear() {
    setQuery('');
    setResults([]);
    setGpsNote(null);
    onClear();
  }

  function useMyLocation() {
    setGpsNote(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsNote('Location isn’t available here — search instead.');
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const g = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        // Most-specific name first so "Auroville" beats "Tamil Nadu".
        const candidates = [g?.city, g?.label, g?.district].filter(
          (s): s is string => !!s && s.length >= 2,
        );
        let handled = false;
        for (const cand of candidates) {
          const found = await runSearch(cand);
          if (found.length === 0) continue;
          const exact = found.find((o) => o.name.toLowerCase() === cand.toLowerCase());
          if (exact) {
            pick(exact);
          } else {
            // No exact saved locality — surface the matches for this name.
            setQuery(cand);
            setResults(found);
          }
          handled = true;
          break;
        }
        setGpsBusy(false);
        if (!handled) {
          setGpsNote(
            g?.label
              ? `Found you near ${g.label}, but it isn’t a saved area yet — search or add it below.`
              : 'Couldn’t match your area — search below.',
          );
        }
      },
      (err) => {
        setGpsBusy(false);
        setGpsNote(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied — search instead.'
            : 'Couldn’t get your location — search instead.',
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <div className="space-y-2">
      {enableGps ? (
        <button
          type="button"
          onClick={useMyLocation}
          disabled={gpsBusy}
          className="border-brand-600 text-brand-800 hover:bg-brand-50 inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-60"
        >
          {gpsBusy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-4" aria-hidden="true" />
          )}
          {gpsBusy ? 'Finding your area…' : 'Use my current location'}
        </button>
      ) : null}

      <div className="relative">
        <div className="relative flex items-center">
          <Search
            size={14}
            className="text-ink-muted pointer-events-none absolute left-3"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            placeholder={placeholder}
            className="bg-surface border-border w-full rounded-xl border py-3 pl-9 pr-9 text-sm"
          />
          {(value || query) && (
            <button
              type="button"
              onClick={clear}
              className="text-ink-muted hover:text-ink absolute right-3"
              aria-label="Clear location"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {searching && <p className="text-ink-muted mt-1 text-xs">Searching…</p>}
        {results.length > 0 && (
          <ul className="bg-surface border-border absolute z-10 mt-1 w-full rounded-xl border shadow-lg">
            {results.map((opt) => (
              <li key={opt.id}>
                <button
                  type="button"
                  onClick={() => pick(opt)}
                  className="hover:bg-surface-sunken flex min-h-[44px] w-full items-center gap-2 px-4 py-2 text-left text-sm"
                >
                  <MapPin size={12} aria-hidden="true" className="text-ink-muted shrink-0" />
                  {opt.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {!searching && query.length >= 2 && !value && results.length === 0 && (
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-ink-muted text-xs">No results for &ldquo;{query}&rdquo;.</span>
            <AddLocalityDialog
              prefillName={query}
              triggerLabel="Add it"
              triggerClassName="inline-flex items-center gap-1 rounded-full border border-emerald-600 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              onAdded={(res) => {
                onChange(res.id, res.label);
                setQuery(res.label);
                setResults([]);
              }}
            />
          </div>
        )}
        {gpsNote ? (
          <p className="text-ink-muted mt-1.5 text-xs" role="status">
            {gpsNote}
          </p>
        ) : null}
        {value && (
          <p className="text-ink-muted mt-1.5 flex items-center gap-1.5 text-xs">
            <Check size={11} className="text-brand-600" aria-hidden="true" />
            Selected
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PlaceForm — capture a place on the map (GPS / search / tap) and save its
// precise lat/lng. Title is suggested from the reverse-geocoded label.
// ---------------------------------------------------------------------------

type PlaceFormProps = {
  initial: Partial<ProfilePlaceRow>;
  isFirstPlace: boolean;
  onSave: (data: Omit<ProfilePlaceRow, 'id'> & { id?: string }) => Promise<void>;
  onCancel: () => void;
};

export function PlaceForm({ initial, isFirstPlace, onSave, onCancel }: PlaceFormProps) {
  const [lat, setLat] = useState<number | null>(initial.lat ?? null);
  const [lng, setLng] = useState<number | null>(initial.lng ?? null);
  const [title, setTitle] = useState(initial.title ?? '');
  const [breadcrumb, setBreadcrumb] = useState<string | null>(null);
  const [kind, setKind] = useState<string>(
    initial.kind && PLACE_RELATION_LABELS[initial.kind] ? initial.kind : 'other',
  );
  const [isPublic, setIsPublic] = useState(initial.isPublic ?? false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const titleEdited = useRef(Boolean(initial.title));

  const handlePick = useCallback((p: PickedLocation) => {
    setLat(p.lat);
    setLng(p.lng);
    setBreadcrumb(p.geocode?.breadcrumb ?? null);
    setError(null);
    // Auto-fill the label from the reverse geocode, unless the user typed one.
    if (!titleEdited.current && p.geocode?.label) setTitle(p.geocode.label);
  }, []);

  function handleSubmit() {
    if (lat === null || lng === null) {
      setError('Pick your location on the map, or use your current location.');
      return;
    }
    if (!title.trim()) {
      setError('Add a short label for this place.');
      return;
    }
    startTransition(async () => {
      await onSave({
        id: initial.id,
        kind,
        title: title.trim(),
        lat,
        lng,
        localityId: initial.localityId ?? null,
        localityName: initial.localityName ?? null,
        isPublic,
        isPrimary: initial.isPrimary ?? isFirstPlace,
        sortOrder: initial.sortOrder ?? 0,
      });
    });
  }

  return (
    <div className="border-border bg-surface-sunken/20 space-y-4 rounded-xl border p-4">
      <LocationCapture
        marker={lat !== null && lng !== null ? { lat, lng } : null}
        onPick={handlePick}
        label={title || null}
        breadcrumb={breadcrumb}
      />

      <div>
        <label htmlFor="place-title" className="text-ink-muted mb-1 block text-xs font-medium">
          Label for this place
        </label>
        <input
          id="place-title"
          type="text"
          value={title}
          maxLength={100}
          onChange={(e) => {
            titleEdited.current = true;
            setTitle(e.target.value);
          }}
          placeholder="e.g. Home, My ward, Grandparents’ village"
          className="bg-surface border-border w-full rounded-xl border px-4 py-2.5 text-sm"
        />
      </div>

      <div>
        <p className="text-ink-muted mb-2 text-xs font-medium">How do you relate to this place?</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PLACE_RELATION_LABELS).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={[
                'rounded-full border px-4 py-1.5 text-sm font-medium transition',
                kind === k
                  ? 'border-brand-600 bg-brand-50 text-brand-800'
                  : 'hover:border-ink-muted border-border',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded"
        />
        <span>
          Show this place on my public profile
          <span className="text-ink-muted block text-xs">
            Only an approximate area (~1&nbsp;km) is ever shown publicly — never your exact pin.
          </span>
        </span>
      </label>

      {error && (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={pending}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Save place'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center rounded-full border px-5 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PlacesPanel
// ---------------------------------------------------------------------------

export function PlacesPanel({
  initialPlaces,
  targetProfileId,
}: {
  initialPlaces: ProfilePlaceRow[];
  targetProfileId?: string;
}) {
  const [places, setPlaces] = useState<ProfilePlaceRow[]>(initialPlaces);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleAdd(data: Omit<ProfilePlaceRow, 'id'> & { id?: string }) {
    setActionError(null);
    const result = await addProfilePlace(
      {
        kind: data.kind,
        title: data.title,
        lat: data.lat,
        lng: data.lng,
        localityId: data.localityId ?? null,
        isPrimary: places.length === 0,
        isPublic: data.isPublic,
        sortOrder: places.length,
      },
      targetProfileId,
    );
    if (!result.ok || !result.id) {
      setActionError(result.ok ? 'Could not add location.' : result.error);
      return;
    }
    const newPlace: ProfilePlaceRow = {
      id: result.id,
      kind: data.kind,
      title: data.title,
      lat: data.lat,
      lng: data.lng,
      localityId: data.localityId ?? null,
      localityName: data.localityName ?? null,
      isPrimary: places.length === 0,
      isPublic: data.isPublic,
      sortOrder: places.length,
    };
    setPlaces((prev) => [...prev, newPlace]);
    setAdding(false);
  }

  async function handleUpdate(data: Omit<ProfilePlaceRow, 'id'> & { id?: string }) {
    if (!data.id) return;
    setActionError(null);
    const result = await updateProfilePlace(
      {
        id: data.id,
        kind: data.kind,
        title: data.title,
        lat: data.lat,
        lng: data.lng,
        localityId: data.localityId ?? null,
        isPrimary: data.isPrimary,
        isPublic: data.isPublic,
        sortOrder: data.sortOrder ?? 0,
      },
      targetProfileId,
    );
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setPlaces((prev) =>
      prev.map((p) =>
        p.id === data.id
          ? {
              ...p,
              kind: data.kind,
              title: data.title,
              lat: data.lat,
              lng: data.lng,
              localityId: data.localityId ?? null,
              localityName: data.localityName ?? null,
              isPublic: data.isPublic,
            }
          : p,
      ),
    );
    setEditingId(null);
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setActionError(null);
    const result = await deleteProfilePlace(id, targetProfileId);
    setDeletingId(null);
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    setPlaces((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-3">
      {places.length === 0 && !adding && (
        <p className="text-ink-muted text-sm">No places added yet.</p>
      )}

      {places.map((place) =>
        editingId === place.id ? (
          <PlaceForm
            key={place.id}
            initial={place}
            isFirstPlace={false}
            onSave={handleUpdate}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <div
            key={place.id}
            className="bg-surface border-border flex items-center gap-3 rounded-xl border px-4 py-3"
          >
            <MapPin size={16} className="text-ink-muted shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-ink truncate text-sm font-medium">{place.title}</p>
              <p className="text-ink-muted text-xs">
                {PLACE_RELATION_LABELS[place.kind] ?? 'I serve here'}
                {place.isPrimary && ' · Primary'}
                {place.isPublic && ' · Shown on profile'}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => setEditingId(place.id)}
                aria-label={`Edit ${place.title}`}
                className="text-ink-muted hover:text-ink inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg"
              >
                <span className="text-xs">Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(place.id)}
                disabled={deletingId === place.id}
                aria-label={`Remove ${place.title}`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-red-500 hover:text-red-700 disabled:opacity-40"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ),
      )}

      {adding && (
        <PlaceForm
          initial={{}}
          isFirstPlace={places.length === 0}
          onSave={handleAdd}
          onCancel={() => setAdding(false)}
        />
      )}

      {actionError && (
        <p className="text-sm text-red-600" role="alert">
          {actionError}
        </p>
      )}

      {!adding && (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="text-ink-muted hover:border-ink hover:text-ink border-border inline-flex min-h-[44px] items-center gap-2 rounded-full border border-dashed px-4 py-2 text-sm"
        >
          <Plus size={14} aria-hidden="true" />
          Add a place
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TagSearchPicker
// ---------------------------------------------------------------------------

export function TagSearchPicker({ initialFollows }: { initialFollows: TagFollow[] }) {
  const [followed, setFollowed] = useState<TagFollow[]>(initialFollows);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TagFollow[]>([]);
  const [searching, setSearching] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const followedIds = new Set(followed.map((f) => f.id));

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/tags/search?q=${encodeURIComponent(query)}&limit=8`);
        if (res.ok) {
          const json = (await res.json()) as { tags: TagFollow[] };
          setResults((json.tags ?? []).filter((t) => !followedIds.has(t.id)));
        }
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    // followedIds intentionally omitted — re-filter in pick/remove instead
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function addTag(tag: TagFollow) {
    if (followedIds.has(tag.id)) return;
    startTransition(async () => {
      setError(null);
      const res = await addInterest({ entityType: 'tag', entityId: tag.id });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFollowed((prev) => [...prev, tag]);
      setResults((prev) => prev.filter((r) => r.id !== tag.id));
      setQuery('');
    });
  }

  function removeTag(id: string) {
    startTransition(async () => {
      setError(null);
      const res = await removeInterest({ entityType: 'tag', entityId: id });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFollowed((prev) => prev.filter((f) => f.id !== id));
    });
  }

  return (
    <div className="space-y-3">
      {followed.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {followed.map((tag) => (
            <li
              key={tag.id}
              className="bg-surface-sunken inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium"
            >
              #{tag.label}
              <button
                type="button"
                onClick={() => removeTag(tag.id)}
                disabled={pending}
                aria-label={`Remove #${tag.label}`}
                className="text-ink-muted hover:bg-surface hover:text-ink -mr-1 rounded-full p-0.5 disabled:opacity-50"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <div className="relative flex items-center">
          <Search
            size={14}
            className="text-ink-muted pointer-events-none absolute left-3"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, e.g. water, youth, waste…"
            className="bg-surface border-border w-full rounded-xl border py-3 pl-9 pr-4 text-sm"
            aria-label="Search tags"
          />
        </div>
        {searching && <p className="text-ink-muted mt-1 text-xs">Searching…</p>}
        {results.length > 0 && (
          <ul className="bg-surface border-border absolute z-10 mt-1 w-full rounded-xl border shadow-lg">
            {results.map((tag) => (
              <li key={tag.id}>
                <button
                  type="button"
                  onClick={() => addTag(tag)}
                  disabled={pending}
                  className="hover:bg-surface-sunken flex min-h-[44px] w-full items-center gap-2 px-4 py-2 text-left text-sm disabled:opacity-50"
                >
                  <Plus size={12} aria-hidden="true" className="text-ink-muted shrink-0" />#
                  {tag.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        {!searching && query.length >= 2 && results.length === 0 && (
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-ink-muted text-xs">No results for &ldquo;{query}&rdquo;.</span>
            <AddTagDialog
              prefillLabel={query}
              triggerLabel="Add it"
              triggerClassName="inline-flex items-center gap-1 rounded-full border border-emerald-600 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              onAdded={(res) => {
                addTag({ id: res.id, label: res.label });
              }}
            />
          </div>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// LocalityInterestPicker — follow the places where you want these problems
// fixed. Writes user_follows entity_type='locality' (owner-managed), the same
// store the public profile reads back through the profile_interests view.
// ---------------------------------------------------------------------------

export function LocalityInterestPicker({
  initialFollows,
  primaryLocalityName,
}: {
  initialFollows: LocalityFollow[];
  primaryLocalityName: string | null;
}) {
  const [followed, setFollowed] = useState<LocalityFollow[]>(initialFollows);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocalityOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const followedIds = new Set(followed.map((f) => f.id));

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/localities/search?q=${encodeURIComponent(query)}&limit=8`);
        if (res.ok) {
          const json = (await res.json()) as { localities: LocalityOption[] };
          setResults((json.localities ?? []).filter((l) => !followedIds.has(l.id)));
        }
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    // followedIds intentionally omitted — re-filter in add/remove instead
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function addLocality(loc: LocalityFollow) {
    if (followedIds.has(loc.id)) return;
    startTransition(async () => {
      setError(null);
      const res = await addInterest({ entityType: 'locality', entityId: loc.id });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFollowed((prev) => [...prev, loc]);
      setResults((prev) => prev.filter((r) => r.id !== loc.id));
      setQuery('');
    });
  }

  function removeLocality(id: string) {
    startTransition(async () => {
      setError(null);
      const res = await removeInterest({ entityType: 'locality', entityId: id });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFollowed((prev) => prev.filter((f) => f.id !== id));
    });
  }

  return (
    <div className="space-y-3">
      {followed.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {followed.map((loc) => (
            <li
              key={loc.id}
              className="bg-surface-sunken inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium"
            >
              <MapPin size={12} aria-hidden="true" className="text-ink-muted shrink-0" />
              {loc.name}
              <button
                type="button"
                onClick={() => removeLocality(loc.id)}
                disabled={pending}
                aria-label={`Remove ${loc.name}`}
                className="text-ink-muted hover:bg-surface hover:text-ink -mr-1 rounded-full p-0.5 disabled:opacity-50"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {followed.length === 0 && primaryLocalityName && (
        <p className="text-ink-muted text-xs">
          We&apos;ll start with where you live — {primaryLocalityName}. Add more areas you want
          fixed below.
        </p>
      )}

      <div className="relative">
        <div className="relative flex items-center">
          <Search
            size={14}
            className="text-ink-muted pointer-events-none absolute left-3"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a ward, town or city…"
            className="bg-surface border-border w-full rounded-xl border py-3 pl-9 pr-4 text-sm"
            aria-label="Search localities"
          />
        </div>
        {searching && <p className="text-ink-muted mt-1 text-xs">Searching…</p>}
        {results.length > 0 && (
          <ul className="bg-surface border-border absolute z-10 mt-1 w-full rounded-xl border shadow-lg">
            {results.map((loc) => (
              <li key={loc.id}>
                <button
                  type="button"
                  onClick={() => addLocality({ id: loc.id, name: loc.name })}
                  disabled={pending}
                  className="hover:bg-surface-sunken flex min-h-[44px] w-full items-center gap-2 px-4 py-2 text-left text-sm disabled:opacity-50"
                >
                  <Plus size={12} aria-hidden="true" className="text-ink-muted shrink-0" />
                  {loc.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {!searching && query.length >= 2 && results.length === 0 && (
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-ink-muted text-xs">No results for &ldquo;{query}&rdquo;.</span>
            <AddLocalityDialog
              prefillName={query}
              triggerLabel="Add it"
              triggerClassName="inline-flex items-center gap-1 rounded-full border border-emerald-600 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              onAdded={(res) => {
                addLocality({ id: res.id, name: res.label });
              }}
            />
          </div>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CategoryChips
// ---------------------------------------------------------------------------

export function CategoryChips({
  categories,
  initialFollowedIds,
}: {
  categories: CategoryOption[];
  initialFollowedIds: string[];
}) {
  const [followedIds, setFollowedIds] = useState<Set<string>>(new Set(initialFollowedIds));
  const [pending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggle(cat: CategoryOption) {
    const isFollowed = followedIds.has(cat.id);
    setPendingId(cat.id);
    startTransition(async () => {
      setError(null);
      const res = isFollowed
        ? await removeInterest({ entityType: 'category', entityId: cat.id })
        : await addInterest({ entityType: 'category', entityId: cat.id });
      setPendingId(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setFollowedIds((prev) => {
        const next = new Set(prev);
        if (isFollowed) next.delete(cat.id);
        else next.add(cat.id);
        return next;
      });
    });
  }

  if (categories.length === 0) {
    return <p className="text-ink-muted text-sm">No categories available.</p>;
  }

  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const isSelected = followedIds.has(cat.id);
          const isPending = pending && pendingId === cat.id;
          return (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => toggle(cat)}
                disabled={isPending}
                aria-pressed={isSelected}
                className={[
                  'inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:opacity-60',
                  isSelected
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'hover:border-ink-muted border-border',
                ].join(' ')}
              >
                {cat.icon && <span aria-hidden="true">{cat.icon}</span>}
                {cat.label}
                {isSelected && <Check size={13} strokeWidth={3} aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
