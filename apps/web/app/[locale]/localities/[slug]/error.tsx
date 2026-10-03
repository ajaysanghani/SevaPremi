'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function LocalitySlugError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('localityHub.error');
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-gray-600">{t('loadFailed')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          {t('retry')}
        </button>
        <Link
          href="/localities"
          className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {t('browseAll')}
        </Link>
      </div>
    </div>
  );
}
