'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Clock, MapPin, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { formatDistance, haversineKm, parseLatLng } from '@/lib/events/geo-distance';
import { readLocationCookieClient, type SelectedLocation } from '@/lib/location-cookie.client';
import { PageLocationBar } from '@/components/page-location-bar';
import type { PublicEvent } from '@/lib/events/get-public-events';

type RadiusKm = 1 | 5 | 30 | null;
type DateRange = 'week' | 'month' | null;

type FilteredEvent = PublicEvent & { _distanceKm?: number };

function parseRadius(raw: string | null): RadiusKm {
  if (raw === '1' || raw === '5' || raw === '30') return Number(raw) as 1 | 5 | 30;
  return null;
}

function parseDateRange(raw: string | null): DateRange {
  if (raw === 'week' || raw === 'month') return raw;
  return null;
}

export function EventsDiscovery({ events, locale }: { events: PublicEvent[]; locale: string }) {
  const t = useTranslations('events.discovery');
  const tList = useTranslations('events');
  const router = useRouter();
  const searchParams = useSearchParams();

  const [radiusKm, setRadiusKm] = useState<RadiusKm>(parseRadius(searchParams.get('radius')));
  const [dateRange, setDateRange] = useState<DateRange>(parseDateRange(searchParams.get('date')));

  // Single source of truth for location: the shared `sp_loc` cookie that
  // the global LocationPicker writes. Reading on mount + subscribing to
  // `sevapremi:location-changed` means picking a city on this page (or
  // anywhere else on the site) is durable across page reloads and
  // navigation away and back.
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  useEffect(() => {
    setLocation(readLocationCookieClient());
    function onLocationChange(e: Event) {
      const detail = (e as CustomEvent).detail as SelectedLocation | undefined;
      if (detail) setLocation(detail);
    }
    window.addEventListener('sevapremi:location-changed', onLocationChange);
    return () => window.removeEventListener('sevapremi:location-changed', onLocationChange);
  }, []);

  // When a location is set but the user hasn't yet picked a radius, default
  // to 30 km so the filter is immediately useful instead of showing the
  // unfiltered list. Only auto-applies once per location change.
  useEffect(() => {
    if (location && radiusKm === null && !searchParams.get('radius')) {
      setRadiusKm(30);
    }
  }, [location, radiusKm, searchParams]);

  // Sync radius/date into the URL so the filters survive a share. The
  // location lives in the cookie and is not URL-shared (the cookie is
  // per-device).
  useEffect(() => {
    const params = new URLSearchParams();
    if (radiusKm != null) params.set('radius', String(radiusKm));
    if (dateRange != null) params.set('date', dateRange);
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : '?', { scroll: false });
  }, [radiusKm, dateRange, router]);

  const filtered: FilteredEvent[] = useMemo(() => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const cutoff =
      dateRange === 'week' ? now + 7 * day : dateRange === 'month' ? now + 30 * day : Infinity;

    let list: FilteredEvent[] = events.filter((ev) => {
      const start = new Date(ev.starts_at).getTime();
      return start <= cutoff;
    });

    if (location && radiusKm != null) {
      const center = { lat: location.lat, lng: location.lng };
      const maxKm = radiusKm;
      list = list
        .map((ev) => {
          const c = parseLatLng(ev.locality.lat, ev.locality.lng);
          if (!c) return null;
          const distanceKm = haversineKm(center, c);
          if (distanceKm > maxKm) return null;
          return { ...ev, _distanceKm: distanceKm } as FilteredEvent;
        })
        .filter((x): x is FilteredEvent => x !== null)
        .sort((a, b) => (a._distanceKm ?? 0) - (b._distanceKm ?? 0));
    }

    return list;
  }, [events, dateRange, radiusKm, location]);

  // Group by locality only when no radius filter is active.
  const grouped = useMemo(() => {
    if (location && radiusKm != null) return null;
    const byLocality = new Map<string, { name: string; rows: FilteredEvent[] }>();
    for (const ev of filtered) {
      const entry = byLocality.get(ev.locality.slug) ?? { name: ev.locality.name, rows: [] };
      entry.rows.push(ev);
      byLocality.set(ev.locality.slug, entry);
    }
    return [...byLocality.entries()];
  }, [filtered, location, radiusKm]);

  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const radiusDisabled = !location;

  return (
    <>
      <PageLocationBar />

      {/* ── Filter pills ── */}
      <section className="mt-4 flex flex-wrap gap-3" aria-labelledby="discovery-filters-heading">
        <h2 id="discovery-filters-heading" className="sr-only">
          {t('filters.label')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
            {t('filters.radius')}
          </span>
          <Pill
            active={radiusKm === 1}
            disabled={radiusDisabled}
            onClick={() => setRadiusKm(1)}
            label={t('radius.km1')}
          />
          <Pill
            active={radiusKm === 5}
            disabled={radiusDisabled}
            onClick={() => setRadiusKm(5)}
            label={t('radius.km5')}
          />
          <Pill
            active={radiusKm === 30}
            disabled={radiusDisabled}
            onClick={() => setRadiusKm(30)}
            label={t('radius.km30')}
          />
          <Pill
            active={radiusKm === null}
            onClick={() => setRadiusKm(null)}
            label={t('radius.all')}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
            {t('filters.date')}
          </span>
          <Pill
            active={dateRange === 'week'}
            onClick={() => setDateRange('week')}
            label={t('date.week')}
          />
          <Pill
            active={dateRange === 'month'}
            onClick={() => setDateRange('month')}
            label={t('date.month')}
          />
          <Pill
            active={dateRange === null}
            onClick={() => setDateRange(null)}
            label={t('date.all')}
          />
        </div>
      </section>

      {/* ── Results ── */}
      <section className="mt-6" aria-labelledby="discovery-results-heading">
        <h2 id="discovery-results-heading" className="sr-only">
          {t('results.heading')}
        </h2>
        <p className="text-sm text-[rgb(var(--muted-foreground))]">
          {t('results.count', { count: filtered.length })}
        </p>

        {filtered.length === 0 ? (
          <p className="mt-6 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
            {t('results.empty')}
          </p>
        ) : grouped ? (
          <div className="mt-4 space-y-8">
            {grouped.map(([slug, { name, rows }]) => (
              <div key={slug}>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[rgb(var(--muted-foreground))]">
                  <MapPin size={14} aria-hidden="true" />
                  {name}
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {rows.map((ev) => (
                    <EventListItem key={ev.id} ev={ev} dateFmt={dateFmt} tList={tList} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ev) => (
              <EventListItem key={ev.id} ev={ev} dateFmt={dateFmt} tList={tList} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Pill({
  active,
  disabled,
  onClick,
  label,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={[
        'inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm transition',
        active
          ? 'border-emerald-700 bg-emerald-700 text-white'
          : 'border-[rgb(var(--border))] bg-[rgb(var(--background))] text-gray-900 hover:bg-emerald-50 dark:text-gray-100 dark:hover:bg-emerald-950/30',
        disabled ? 'cursor-not-allowed opacity-50 hover:bg-[rgb(var(--background))]' : '',
      ].join(' ')}
    >
      {label}
    </button>
  );
}

function EventListItem({
  ev,
  dateFmt,
  tList,
}: {
  ev: FilteredEvent;
  dateFmt: Intl.DateTimeFormat;
  // The cards inside the discovery view share copy with the parent index, so
  // we accept the same translator namespace ('events') rather than spinning
  // up a new one per card.
  tList: ReturnType<typeof useTranslations<'events'>>;
}) {
  return (
    <li className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4">
      <Link
        href={`/sneh-milan/${ev.slug}` as never}
        className="block rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand-600))]"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {ev._distanceKm != null && (
            <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
              {formatDistance(ev._distanceKm)}
            </span>
          )}
        </div>
        <p className="mt-2 font-medium leading-snug">{ev.title}</p>
        <dl className="mt-3 space-y-1.5 text-xs text-[rgb(var(--muted-foreground))]">
          <div className="flex items-center gap-1.5">
            <Clock size={13} aria-hidden="true" />
            <dd>{dateFmt.format(new Date(ev.starts_at))}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin size={13} aria-hidden="true" />
            <dd>{tList('venueLine', { venue: ev.venue, locality: ev.locality.name })}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Users size={13} aria-hidden="true" />
            <dd>{tList('going', { count: ev.rsvp_count })}</dd>
          </div>
        </dl>
      </Link>
    </li>
  );
}
