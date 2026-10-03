import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft, ChevronUp, Plus } from 'lucide-react';
import type { FeatureRequestStatus } from '@sevapremi/validators';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export const personas = PERSONA_KEYS;

type Params = { locale: string };
type SearchParams = { status?: string; sort?: string };

const STATUS_COLORS: Record<FeatureRequestStatus, string> = {
  new: 'bg-gray-100 text-gray-700',
  triaged: 'bg-amber-50 text-amber-700',
  planned: 'bg-blue-50 text-blue-700',
  shipped: 'bg-green-50 text-green-700',
  declined: 'bg-red-50 text-red-700',
};

const FILTER_STATUSES = ['all', 'new', 'triaged', 'planned', 'shipped', 'declined'] as const;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'help.featureRequestsPage' });
  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: `${base}/${locale}/help/feature-requests`,
      languages: {
        en: `${base}/en/help/feature-requests`,
        hi: `${base}/hi/help/feature-requests`,
      },
    },
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      type: 'website',
    },
  };
}

export default async function FeatureRequestsPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  const { status = 'all', sort = 'votes' } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help.featureRequestsPage' });
  const tHelp = await getTranslations({ locale, namespace: 'help' });

  const supabase = await createClient();
  let query = supabase
    .from('feature_requests')
    .select('id, title, body, status, vote_count, created_at');

  if (status !== 'all') {
    query = query.eq('status', status);
  }

  if (sort === 'votes') {
    query = query.order('vote_count', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data: requests } = await query;
  const filtered = requests ?? [];

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t('title'),
    description: t('metaDescription'),
    url: `${base}/${locale}/help/feature-requests`,
    inLanguage: locale,
    isPartOf: { '@type': 'WebSite', url: base },
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Back */}
      <Link
        href="/help"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {tHelp('backToHelp')}
      </Link>

      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('body')}</p>
        </div>
        <Link
          href="/help/feature-requests/new"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <Plus className="h-4 w-4" />
          {t('submit')}
        </Link>
      </div>

      {/* Filters + sort */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {FILTER_STATUSES.map((s) => {
            const isActive = status === s;
            return (
              <Link
                key={s}
                href={`/help/feature-requests?status=${s}&sort=${sort}`}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {t(`filters.${s}`)}
              </Link>
            );
          })}
        </div>
        <div className="flex gap-2" role="group" aria-label="Sort order">
          {(['votes', 'recent'] as const).map((s) => (
            <Link
              key={s}
              href={`/help/feature-requests?status=${status}&sort=${s}`}
              aria-current={sort === s ? 'page' : undefined}
              className={`text-xs font-medium transition-colors ${
                sort === s ? 'text-blue-700 underline' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t(`sort.${s}`)}
            </Link>
          ))}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-gray-100 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-gray-500">{t('empty')}</p>
          <Link
            href="/help/feature-requests/new"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('submit')}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {filtered.map((req) => (
            <li key={req.id}>
              <Link
                href={`/help/feature-requests/${req.id}`}
                className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-gray-50"
              >
                {/* Vote count */}
                <div className="flex min-w-[3rem] flex-col items-center gap-0.5 pt-0.5">
                  <ChevronUp className="h-4 w-4 text-gray-400" />
                  <span className="text-sm font-semibold text-gray-700">{req.vote_count}</span>
                  <span className="text-[10px] leading-none text-gray-400">
                    {t('votes', { count: req.vote_count })}
                  </span>
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_COLORS[req.status as FeatureRequestStatus]}`}
                    >
                      {t(`status.${req.status as FeatureRequestStatus}`)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-900">{req.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{req.body}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
