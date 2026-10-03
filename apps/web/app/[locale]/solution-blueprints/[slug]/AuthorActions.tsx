'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { submitForReview } from '../new/actions';

export function AuthorActions({
  postId,
  slug,
  status,
  locale,
}: {
  postId: string;
  slug: string;
  status: 'draft' | 'in_review' | 'rejected';
  locale: string;
}) {
  const t = useTranslations('solutions.detail.author');
  const router = useRouter();
  const [isSubmitting, startSubmitting] = useTransition();
  const [error, setError] = useState('');

  function handleSubmit() {
    setError('');
    startSubmitting(async () => {
      const result = await submitForReview(postId, locale);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/${locale}/solution-blueprints/new/success?slug=${result.slug}`);
    });
  }

  return (
    <div className="mb-8 rounded-lg border border-gray-100 bg-gray-50/50 p-4">
      <h2 className="mb-2 text-sm font-semibold text-gray-900">{t('panelTitle')}</h2>

      {status === 'draft' && (
        <>
          <p className="mb-4 text-sm text-gray-600">{t('draftHint')}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/solution-blueprints/new?edit=${slug}`}
              aria-disabled
              className="inline-flex min-h-[44px] items-center rounded-md border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              title={t('editComingInPR3plus')}
            >
              {t('edit')}
            </Link>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {t('submitForReview')}
            </button>
          </div>
        </>
      )}

      {status === 'in_review' && <p className="text-sm text-gray-600">{t('inReviewHint')}</p>}

      {status === 'rejected' && <p className="text-sm text-gray-600">{t('rejectedHint')}</p>}

      {error && (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
