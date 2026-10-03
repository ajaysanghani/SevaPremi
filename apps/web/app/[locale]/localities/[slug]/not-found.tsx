'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function LocalitySlugNotFound() {
  const t = useTranslations('localityHub.notFound');
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
        {t('eyebrow')}
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{t('title')}</h1>
      <p className="text-gray-600">{t('body')}</p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/localities"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
        >
          {t('browseCta')}
        </Link>
        <Link
          href="/be-a-sevapremi-saathi"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {t('saathiCta')}
        </Link>
      </div>
    </div>
  );
}
