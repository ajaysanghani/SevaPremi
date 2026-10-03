'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function FeatureRequestDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('help.featureRequestsPage.errorDetail');
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-gray-600">{t('message')}</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          {t('retry')}
        </button>
        <Link
          href="/help/feature-requests"
          className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {t('backToBoard')}
        </Link>
      </div>
    </div>
  );
}
