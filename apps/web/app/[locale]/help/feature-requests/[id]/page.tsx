import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import type { FeatureRequestStatus } from '@sevapremi/validators';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export const personas = PERSONA_KEYS;
import { VoteButton } from './vote-button';

type Params = { locale: string; id: string };

const STATUS_COLORS: Record<FeatureRequestStatus, string> = {
  new: 'bg-gray-100 text-gray-700',
  triaged: 'bg-amber-50 text-amber-700',
  planned: 'bg-blue-50 text-blue-700',
  shipped: 'bg-green-50 text-green-700',
  declined: 'bg-red-50 text-red-700',
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, id } = await params;
  const supabase = await createClient();
  const { data: req } = await supabase
    .from('feature_requests')
    .select('title')
    .eq('id', id)
    .maybeSingle();

  if (!req) return { title: 'Feature Request' };

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return {
    title: `${req.title} · Feature Requests · SevaPremi Help`,
    alternates: {
      canonical: `${base}/${locale}/help/feature-requests/${id}`,
      languages: {
        en: `${base}/en/help/feature-requests/${id}`,
        hi: `${base}/hi/help/feature-requests/${id}`,
      },
    },
    openGraph: {
      title: req.title,
      type: 'article',
    },
  };
}

export default async function FeatureRequestDetailPage({ params }: { params: Promise<Params> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'help.featureRequestsPage' });

  const supabase = await createClient();

  const [{ data: req }, { data: { user } = { user: null } }] = await Promise.all([
    supabase
      .from('feature_requests')
      .select('id, title, body, status, vote_count, created_at')
      .eq('id', id)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (!req) notFound();

  // Check if the current user has already voted
  let hasVoted = false;
  if (user) {
    const { data: vote } = await supabase
      .from('feature_request_votes')
      .select('feature_request_id')
      .eq('feature_request_id', id)
      .eq('user_id', user.id)
      .maybeSingle();
    hasVoted = !!vote;
  }

  const dateLabel = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(req.created_at));

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: req.title,
    description: req.body.slice(0, 200),
    datePublished: req.created_at,
    url: `${base}/${locale}/help/feature-requests/${req.id}`,
    inLanguage: locale,
    isPartOf: {
      '@type': 'CollectionPage',
      url: `${base}/${locale}/help/feature-requests`,
    },
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link
        href="/help/feature-requests"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('detailPage.backToBoard')}
      </Link>

      <article>
        <header className="mb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${STATUS_COLORS[req.status as FeatureRequestStatus]}`}
            >
              {t(`status.${req.status as FeatureRequestStatus}`)}
            </span>
            <span className="text-xs text-gray-400">{dateLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{req.title}</h1>
        </header>

        <div className="mb-6 border-t border-gray-100 pt-6">
          <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">{req.body}</p>
        </div>

        {/* Vote */}
        <div className="mb-10">
          <VoteButton
            featureRequestId={req.id}
            initialCount={req.vote_count}
            initialVoted={hasVoted}
            isSignedIn={!!user}
            voteLabel={t('detailPage.vote')}
            votedLabel={t('detailPage.voted')}
          />
        </div>
      </article>

      {/* Comments placeholder */}
      <section aria-label={t('detailPage.commentsTitle')}>
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-400">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          {t('detailPage.commentsTitle')}
        </h2>
        <div className="rounded-lg border border-dashed border-gray-200 px-6 py-8 text-center">
          <p className="text-sm text-gray-400">{t('detailPage.commentsComingSoon')}</p>
        </div>
      </section>
    </div>
  );
}
