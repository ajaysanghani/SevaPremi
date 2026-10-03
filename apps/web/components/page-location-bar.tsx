'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { MapPin } from 'lucide-react';
import { readLocationCookieClient, type SelectedLocation } from '@/lib/location-cookie.client';
import { LocationPicker } from '@/components/location-picker';

/**
 * Drop-in location bar shown at the top of every top-nav section.
 *
 * Reads the shared `sp_loc` cookie that {@link LocationPicker} writes, and
 * subscribes to `sevapremi:location-changed` so picking a city anywhere on
 * the site updates this bar without a navigation.
 *
 * Pages that filter on location (EventsDiscovery, etc.) keep their own
 * cookie listener — this component is purely the presentation surface so
 * users always see what locality the current page is scoped to.
 */
export function PageLocationBar() {
  const t = useTranslations('common.locationBar');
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

  return (
    <section
      aria-label={t('label')}
      className="mt-6 flex flex-col gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          {t('label')}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[rgb(var(--foreground))]">
          <MapPin size={14} className="text-[rgb(var(--brand-600))]" aria-hidden="true" />
          {location ? location.label : t('none')}
        </p>
        {location?.breadcrumb && (
          <p className="mt-0.5 truncate text-xs text-[rgb(var(--muted-foreground))]">
            {location.breadcrumb}
          </p>
        )}
      </div>
      <div className="shrink-0">
        <LocationPicker />
      </div>
    </section>
  );
}
