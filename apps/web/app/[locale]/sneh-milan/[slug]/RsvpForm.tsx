'use client';

import { useTransition, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toggleRsvp } from './actions';

type Props = {
  eventId: string;
  locale: string;
  initialRsvped: boolean;
  disabled?: boolean;
};

// Client toggle for RSVP / un-RSVP. Optimistic UX via useTransition — the
// Server Action revalidates the `events-list` tag so the surrounding RSC
// re-renders with the fresh count on the next navigation. `disabled` is set
// for cancelled / completed events.
export function RsvpForm({ eventId, locale, initialRsvped, disabled }: Props) {
  const t = useTranslations('events.detail');
  const [rsvped, setRsvped] = useState(initialRsvped);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onClick() {
    if (disabled) return;
    setError(null);
    startTransition(async () => {
      const result = await toggleRsvp({ event_id: eventId }, locale);
      if (!result.ok) {
        setError(rsvped ? t('unrsvpError') : t('rsvpError'));
        return;
      }
      setRsvped(result.rsvped);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || isPending}
        aria-pressed={rsvped}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {rsvped ? t('unrsvpButton') : t('rsvpButton')}
      </button>
      {rsvped && !error ? (
        <p className="mt-2 text-xs font-medium text-emerald-700" role="status">
          {t('rsvpedBadge')}
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
