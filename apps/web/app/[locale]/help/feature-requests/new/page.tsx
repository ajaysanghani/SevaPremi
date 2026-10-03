import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { FeatureRequestForm } from './feature-request-form';

export const personas = PERSONA_KEYS;

type Params = { locale: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'help.featureRequestsPage.newPage' });
  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return {
    title: t('metaTitle'),
    alternates: {
      canonical: `${base}/${locale}/help/feature-requests/new`,
      languages: {
        en: `${base}/en/help/feature-requests/new`,
        hi: `${base}/hi/help/feature-requests/new`,
      },
    },
  };
}

export default async function NewFeatureRequestPage({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help.featureRequestsPage' });

  const labels = {
    titleLabel: t('newPage.titleLabel'),
    titlePlaceholder: t('newPage.titlePlaceholder'),
    titleHint: t('newPage.titleHint'),
    bodyLabel: t('newPage.bodyLabel'),
    bodyPlaceholder: t('newPage.bodyPlaceholder'),
    bodyHint: t('newPage.bodyHint'),
    submit: t('newPage.submit'),
    cancel: t('newPage.cancel'),
    successTitle: t('newPage.successTitle'),
    successBody: t('newPage.successBody'),
    backToBoard: t('newPage.backToBoard'),
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link
        href="/help/feature-requests"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('detailPage.backToBoard')}
      </Link>

      <h1 className="mb-2 text-2xl font-bold text-gray-900">{t('newPage.title')}</h1>
      <p className="mb-8 text-sm text-gray-500">{t('newPage.body')}</p>

      <FeatureRequestForm labels={labels} />
    </div>
  );
}
