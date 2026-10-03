'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function MembersError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('members.error');
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <h1 className="text-lg font-semibold text-[rgb(var(--foreground))]">{t('title')}</h1>
      <p className="max-w-md text-sm text-[rgb(var(--muted-foreground))]">{t('body')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center rounded-full border border-[rgb(var(--border))] px-5 py-2 text-sm hover:bg-[rgb(var(--muted))]"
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
