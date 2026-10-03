'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, RefreshCcw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('comingSoon.swaVikas');

  useEffect(() => {
    console.error('[swa-vikas] render error', error);
  }, [error]);

  return (
    <main className="bg-gradient-to-b from-emerald-50/60 via-white to-white pb-20">
      <section
        role="alert"
        aria-labelledby="swa-vikas-error-heading"
        className="mx-auto mt-20 max-w-xl rounded-2xl border border-amber-100 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <span
          className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-700"
          aria-hidden="true"
        >
          <AlertCircle className="h-6 w-6" />
        </span>
        <h1
          id="swa-vikas-error-heading"
          className="mt-5 text-2xl font-semibold tracking-tight text-gray-900"
        >
          {t('errorTitle')}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{t('errorBody')}</p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs text-gray-400">{error.digest}</p>
        ) : null}
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          {t('errorRetry')}
        </button>
      </section>
    </main>
  );
}
