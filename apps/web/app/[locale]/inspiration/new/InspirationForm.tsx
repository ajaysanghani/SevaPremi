'use client';

import { useState, useTransition } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { ExternalLink, Loader2 } from 'lucide-react';
import { HelpAnchor } from '@sevapremi/ui';
import {
  submitInspirationSchema,
  SOURCE_PLATFORMS,
  LOCALITY_TYPES,
  PROBLEM_CATEGORIES,
  type InspirationExtractResult,
} from '@sevapremi/validators';

// RHF must use the INPUT shape (fields optional before zod transforms apply defaults)
type InspirationFormValues = z.input<typeof submitInspirationSchema>;
import { extractInspirationUrl, submitInspiration } from './actions';

const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  sanitation: 'Sanitation',
  health: 'Health',
  education: 'Education',
  public_safety: 'Public Safety',
  transport: 'Transport',
  energy: 'Energy',
  housing: 'Housing',
  livelihood: 'Livelihood',
  environment: 'Environment',
  women_safety: 'Women Safety',
  child_welfare: 'Child Welfare',
  governance: 'Governance',
  other: 'Other',
};

type Step = 'url' | 'details' | 'success';

export function InspirationForm({ locale }: { locale: string }) {
  const t = useTranslations('inspiration.new');
  const router = useRouter();

  const [step, setStep] = useState<Step>('url');
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState('');
  const [extracted, setExtracted] = useState<InspirationExtractResult | null>(null);
  const [successSlug, setSuccessSlug] = useState('');
  const [serverError, setServerError] = useState('');
  const [isExtracting, startExtracting] = useTransition();
  const [isSubmitting, startSubmitting] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InspirationFormValues>({
    resolver: zodResolver(submitInspirationSchema),
    defaultValues: {
      source_lang: locale.split('-')[0] ?? 'en',
      applicable_categories: [],
      applicable_locality_types: [],
    },
  });

  const watchedCategories = watch('applicable_categories') ?? [];
  const watchedLocalityTypes = watch('applicable_locality_types') ?? [];

  function handleExtract() {
    setUrlError('');
    try {
      new URL(urlInput);
    } catch {
      setUrlError('Please enter a valid URL.');
      return;
    }

    startExtracting(async () => {
      const result = await extractInspirationUrl(urlInput);
      if (!result.ok) {
        // Non-blocking: fill in defaults and proceed anyway
        setExtracted({ source_platform: 'other' });
      } else {
        setExtracted(result.data);
        if (result.data.source_creator_handle) {
          setValue('source_creator_handle', result.data.source_creator_handle);
        }
        if (result.data.source_language) {
          setValue('source_language', result.data.source_language);
        }
        if (result.data.source_thumbnail_url) {
          setValue('source_thumbnail_url', result.data.source_thumbnail_url);
        }
        setValue('source_platform', result.data.source_platform);
      }
      setValue('source_url', urlInput);
      setStep('details');
    });
  }

  function onSubmit(data: InspirationFormValues) {
    setServerError('');
    startSubmitting(async () => {
      const result = await submitInspiration(data);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      setSuccessSlug(result.slug);
      setStep('success');
    });
  }

  function toggleCategory(cat: string) {
    const cats = [...watchedCategories];
    const idx = cats.indexOf(cat as (typeof PROBLEM_CATEGORIES)[number]);
    if (idx >= 0) cats.splice(idx, 1);
    else cats.push(cat as (typeof PROBLEM_CATEGORIES)[number]);
    setValue('applicable_categories', cats as (typeof PROBLEM_CATEGORIES)[number][], {
      shouldValidate: true,
    });
  }

  function toggleLocalityType(lt: string) {
    const lts = [...watchedLocalityTypes];
    const idx = lts.indexOf(lt as (typeof LOCALITY_TYPES)[number]);
    if (idx >= 0) lts.splice(idx, 1);
    else lts.push(lt as (typeof LOCALITY_TYPES)[number]);
    setValue('applicable_locality_types', lts as (typeof LOCALITY_TYPES)[number][], {
      shouldValidate: true,
    });
  }

  // ── Success ────────────────────────────────────────────────────────────────

  if (step === 'success') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <div className="mb-4 text-4xl">✓</div>
        <h1 className="mb-2 text-xl font-semibold text-gray-900">{t('successTitle')}</h1>
        <p className="mb-8 text-sm text-gray-500">{t('successBody')}</p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/inspiration/${successSlug}`)}
            className="rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            View submission
          </button>
          <button
            type="button"
            onClick={() => router.push(`/${locale}/inspiration`)}
            className="rounded-md border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t('backToList')}
          </button>
        </div>
      </div>
    );
  }

  // ── Step 1: URL input ──────────────────────────────────────────────────────

  if (step === 'url') {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
          Step 1 of 2
        </p>
        <h1 className="mb-1 text-2xl font-semibold text-gray-900">{t('step1Title')}</h1>
        <p className="mb-8 text-sm text-gray-500">{t('description')}</p>

        <label htmlFor="source_url" className="mb-1 block text-sm font-medium text-gray-700">
          {t('urlLabel')}
        </label>
        <div className="flex gap-2">
          <input
            id="source_url"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleExtract();
              }
            }}
            placeholder={t('urlPlaceholder')}
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            aria-describedby={urlError ? 'url-error' : undefined}
          />
          <button
            type="button"
            onClick={handleExtract}
            disabled={isExtracting || !urlInput.trim()}
            className="flex min-w-[120px] items-center justify-center gap-1.5 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t('extracting')}
              </>
            ) : (
              t('extractButton')
            )}
          </button>
        </div>
        {urlError && (
          <p id="url-error" role="alert" className="mt-1.5 text-xs text-red-600">
            {urlError}
          </p>
        )}
        <p className="mt-4 text-xs text-gray-400">{t('inReviewNote')}</p>
      </div>
    );
  }

  // ── Step 2: Details form ───────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">Step 2 of 2</p>
      <h1 className="mb-1 text-2xl font-semibold text-gray-900">{t('step2Title')}</h1>

      {extracted?.source_thumbnail_url && (
        <div className="mb-6 overflow-hidden rounded-lg border border-gray-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={extracted.source_thumbnail_url}
            alt="Source thumbnail"
            className="h-40 w-full object-cover"
          />
        </div>
      )}

      <div className="mb-3 flex items-center gap-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-500">
        <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
        <span className="truncate">{urlInput}</span>
        <button
          type="button"
          onClick={() => setStep('url')}
          className="ml-auto flex-shrink-0 text-indigo-600 hover:underline"
        >
          Change
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {/* Title */}
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-gray-700">
            {t('titleLabel')}
          </label>
          <input
            id="title"
            {...register('title')}
            placeholder={t('titlePlaceholder')}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {errors.title && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.title.message}
            </p>
          )}
        </div>

        {/* Commentary */}
        <div>
          <label htmlFor="commentary" className="mb-1 block text-sm font-medium text-gray-700">
            {t('commentaryLabel')}
          </label>
          <textarea
            id="commentary"
            {...register('commentary')}
            placeholder={t('commentaryPlaceholder')}
            rows={4}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {errors.commentary && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.commentary.message}
            </p>
          )}
        </div>

        {/* Platform */}
        <div>
          <label htmlFor="source_platform" className="mb-1 block text-sm font-medium text-gray-700">
            {t('platformLabel')}
          </label>
          <select
            id="source_platform"
            {...register('source_platform')}
            defaultValue={extracted?.source_platform ?? 'other'}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {SOURCE_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Creator handle */}
        <div>
          <label
            htmlFor="source_creator_handle"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t('creatorHandleLabel')}
          </label>
          <input
            id="source_creator_handle"
            {...register('source_creator_handle')}
            placeholder="@handle"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Categories */}
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">
            <HelpAnchor slug="applicable-locality-type">{t('categoriesLabel')}</HelpAnchor>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('categoriesLabel')}>
            {PROBLEM_CATEGORIES.map((cat) => {
              const active = watchedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  aria-pressed={active}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                    active
                      ? 'bg-indigo-900 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {CATEGORY_LABELS[cat] ?? cat}
                </button>
              );
            })}
          </div>
          {errors.applicable_categories && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.applicable_categories.message}
            </p>
          )}
        </div>

        {/* Locality types */}
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">
            <HelpAnchor slug="applicable-locality-type">{t('localityTypesLabel')}</HelpAnchor>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('localityTypesLabel')}>
            {LOCALITY_TYPES.map((lt) => {
              const active = watchedLocalityTypes.includes(lt);
              return (
                <button
                  key={lt}
                  type="button"
                  onClick={() => toggleLocalityType(lt)}
                  aria-pressed={active}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                    active
                      ? 'bg-indigo-900 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {lt.replace(/_/g, ' ')}
                </button>
              );
            })}
          </div>
          {errors.applicable_locality_types && (
            <p role="alert" className="mt-1 text-xs text-red-600">
              {errors.applicable_locality_types.message}
            </p>
          )}
        </div>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-w-[160px] items-center justify-center gap-1.5 rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t('submitting')}
              </>
            ) : (
              t('submit')
            )}
          </button>
          <button
            type="button"
            onClick={() => setStep('url')}
            className="rounded-md border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Back
          </button>
        </div>
      </form>
    </div>
  );
}
