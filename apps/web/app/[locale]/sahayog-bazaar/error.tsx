'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Button } from '@sevapremi/ui';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('comingSoon.sevashop');

  useEffect(() => {
    console.error('[sevashop] render error', error);
  }, [error]);

  return (
    <main className="bg-surface pb-20">
      <section
        role="alert"
        aria-labelledby="sevashop-error-heading"
        className="border-border bg-surface-raised mx-auto mt-20 max-w-xl rounded-2xl border px-6 py-10 text-center shadow-sm sm:px-10"
      >
        <span
          className="bg-surface-sunken text-ink-muted mx-auto grid h-12 w-12 place-items-center rounded-full"
          aria-hidden="true"
        >
          <AlertCircle className="h-6 w-6" />
        </span>
        <h1
          id="sevashop-error-heading"
          className="text-ink font-display text-title mt-5 font-bold tracking-tight"
        >
          {t('errorTitle')}
        </h1>
        <p className="text-ink-muted mt-3 text-sm leading-relaxed">{t('errorBody')}</p>
        {error.digest ? (
          <p className="text-ink-muted mt-2 font-mono text-xs">{error.digest}</p>
        ) : null}
        <div className="mt-6 flex justify-center">
          <Button onClick={() => reset()}>
            <RefreshCcw className="h-4 w-4" aria-hidden="true" />
            {t('errorRetry')}
          </Button>
        </div>
      </section>
    </main>
  );
}
