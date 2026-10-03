'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function ProfileViewError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('profile.error');
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <h1 className="text-ink text-lg font-semibold">{t('title')}</h1>
      <p className="text-ink-muted max-w-md text-sm">{t('body')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="text-ink border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center rounded-full border px-5 py-2 text-sm"
        >
          {t('tryAgain')}
        </button>
        <Link
          href="/"
          className="bg-brand-700 inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-sm font-semibold text-white"
        >
          {t('home')}
        </Link>
      </div>
    </div>
  );
}
