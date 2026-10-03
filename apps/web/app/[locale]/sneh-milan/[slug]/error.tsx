'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

export default function EventDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('events.error');

  useEffect(() => {
    console.error('[events/[slug]] route error', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">{t('heading')}</h1>
      <p className="mx-auto mt-3 max-w-prose text-sm text-gray-600">{t('body')}</p>
      <div className="mt-6">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          {t('retry')}
        </button>
      </div>
    </div>
  );
}
