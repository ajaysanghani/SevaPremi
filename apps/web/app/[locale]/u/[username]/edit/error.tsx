'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function ProfileEditError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('profile.error');
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="text-ink max-w-md text-base">{t('body')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center rounded-full border px-5 py-2 text-sm"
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
