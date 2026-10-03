'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function BeASevaPremiError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('landing.beASevaPremi.error');
  return (
    <div className="bg-sevapremi-khadi text-sevapremi-indigoDeep flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="max-w-md text-base">{t('message')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="border-sevapremi-indigoDeep/20 hover:bg-sevapremi-indigoDeep/5 min-h-[44px] rounded-full border px-5 py-2 text-sm"
        >
          {t('tryAgain')}
        </button>
        <Link
          href="/"
          className="bg-sevapremi-indigoDeep inline-flex min-h-[44px] items-center rounded-full px-5 py-2 text-sm font-semibold text-white"
        >
          {t('home')}
        </Link>
      </div>
    </div>
  );
}
