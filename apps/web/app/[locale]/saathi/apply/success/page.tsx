import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';

export const personas: PersonaKey[] = ['leader', 'connector'];

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function SaathiApplySuccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiApplication.success' });

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-8 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-600" aria-hidden="true" />
        <h1 className="mb-3 text-2xl font-bold tracking-tight text-emerald-900 sm:text-3xl">
          {t('title')}
        </h1>
        <p className="mb-8 text-base text-gray-700">{t('body')}</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
          <Link
            href="/saathi/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            {t('dashboardCta')}
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-200 px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t('homeCta')}
          </Link>
        </div>
      </div>
    </div>
  );
}
