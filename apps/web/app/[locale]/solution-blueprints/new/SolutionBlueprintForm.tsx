'use client';

import { useState, useTransition } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, X } from 'lucide-react';
import { HelpAnchor } from '@sevapremi/ui';
import {
  solutionBlueprintDraftInput,
  PROBLEM_CATEGORIES,
  LOCALITY_TYPES,
  BLUEPRINT_SECTION_ORDER,
  BLUEPRINT_SECTION_LABELS,
  isPremiumSectionDefault,
  type ProblemCategory,
  type ApplicableLocalityType,
} from '@sevapremi/validators';
import { createDraft, submitForReview } from './actions';

type FormValues = z.input<typeof solutionBlueprintDraftInput>;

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

const LOCALITY_TYPE_LABELS: Record<string, string> = {
  urban_ward: 'Urban ward',
  rural_village: 'Rural village',
  panchayat: 'Panchayat',
  taluka: 'Taluka',
  district: 'District',
  city: 'City',
  state: 'State',
  national: 'National',
};

export type InspirationPrefill = {
  postId: string;
  title: string;
  applicableCategories: ProblemCategory[];
  applicableLocalityTypes: ApplicableLocalityType[];
};

export function SolutionBlueprintForm({
  locale,
  prefill,
}: {
  locale: string;
  prefill: InspirationPrefill | null;
}) {
  const t = useTranslations('solutions.new');
  const router = useRouter();

  const [serverError, setServerError] = useState('');
  const [isSavingDraft, startSavingDraft] = useTransition();
  const [isSubmitting, startSubmitting] = useTransition();
  const [materialInput, setMaterialInput] = useState('');
  // The 7-part blueprint content model (P3.12 Slice 2). Kept in local state
  // (separate from the RHF draft schema) and passed to createDraft on submit.
  const [sectionBodies, setSectionBodies] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(solutionBlueprintDraftInput),
    mode: 'onBlur',
    defaultValues: {
      title: '',
      summary: '',
      methodology_md: '',
      materials_required: [],
      // Prefill from the source Inspiration (PR 6): inherit applicable
      // categories + locality types so the author can edit rather than
      // re-enter. The methodology + summary must still be the author's
      // contribution (hard rule 3 — AI/source never silently writes).
      applicable_categories: prefill?.applicableCategories ?? [],
      applicable_locality_types: prefill?.applicableLocalityTypes ?? [],
      inspired_by_post_id: prefill?.postId ?? undefined,
    },
  });

  const watchedMaterials = watch('materials_required') ?? [];
  const watchedCategories = watch('applicable_categories') ?? [];
  const watchedLocalityTypes = watch('applicable_locality_types') ?? [];

  function addMaterial() {
    const trimmed = materialInput.trim();
    if (!trimmed) return;
    if (watchedMaterials.includes(trimmed)) {
      setMaterialInput('');
      return;
    }
    setValue('materials_required', [...watchedMaterials, trimmed], { shouldValidate: true });
    setMaterialInput('');
  }

  function removeMaterial(m: string) {
    setValue(
      'materials_required',
      watchedMaterials.filter((x) => x !== m),
      { shouldValidate: true },
    );
  }

  function toggleCategory(cat: ProblemCategory) {
    if (watchedCategories.includes(cat)) {
      setValue(
        'applicable_categories',
        watchedCategories.filter((c) => c !== cat),
        { shouldValidate: true },
      );
    } else {
      setValue('applicable_categories', [...watchedCategories, cat], { shouldValidate: true });
    }
  }

  function toggleLocalityType(lt: ApplicableLocalityType) {
    if (watchedLocalityTypes.includes(lt)) {
      setValue(
        'applicable_locality_types',
        watchedLocalityTypes.filter((x) => x !== lt),
        { shouldValidate: true },
      );
    } else {
      setValue('applicable_locality_types', [...watchedLocalityTypes, lt], {
        shouldValidate: true,
      });
    }
  }

  function onSaveDraft(data: FormValues) {
    setServerError('');
    startSavingDraft(async () => {
      const result = await createDraft(data, locale, sectionBodies);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      router.push(`/${locale}/solution-blueprints/${result.slug}`);
    });
  }

  function onSubmitForReview(data: FormValues) {
    setServerError('');
    startSubmitting(async () => {
      const draft = await createDraft(data, locale, sectionBodies);
      if (!draft.ok) {
        setServerError(draft.error);
        return;
      }
      const submit = await submitForReview(draft.postId, locale);
      if (!submit.ok) {
        // Draft was saved but the flip failed — direct the user to the
        // detail page where they can retry the submit button.
        router.push(`/${locale}/solution-blueprints/${draft.slug}`);
        return;
      }
      router.push(`/${locale}/solution-blueprints/new/success?slug=${submit.slug}`);
    });
  }

  const isBusy = isSavingDraft || isSubmitting;
  const hasValidCategories = watchedCategories.length > 0;
  const hasValidLocalityTypes = watchedLocalityTypes.length > 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="mb-1 text-2xl font-semibold text-gray-900">
          <HelpAnchor slug="solution">{t('title')}</HelpAnchor>
        </h1>
        <p className="text-sm text-gray-500">{t('description')}</p>
      </div>

      {prefill && (
        <div className="mb-6 rounded-lg border border-indigo-100 bg-indigo-50/40 p-4 text-sm">
          <p className="text-indigo-900">
            {prefill.title
              ? t('inspiredByNoticeWithTitle', { title: prefill.title })
              : t('inspiredByNotice')}
          </p>
          {(prefill.applicableCategories.length > 0 ||
            prefill.applicableLocalityTypes.length > 0) && (
            <p className="mt-2 text-xs text-indigo-700/80">{t('prefilledHint')}</p>
          )}
        </div>
      )}

      <form className="space-y-8">
        {/* ─── Identity ─────────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t('section.identity')}
          </h2>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">{t('field.title')}</span>
            <input
              type="text"
              {...register('title')}
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={t('field.titlePlaceholder')}
              minLength={5}
              maxLength={300}
              required
            />
            {errors.title && (
              <span className="mt-1 block text-xs text-red-600">{errors.title.message}</span>
            )}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              {t('field.summary')}
            </span>
            <textarea
              {...register('summary')}
              rows={3}
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={t('field.summaryPlaceholder')}
              minLength={20}
              maxLength={1000}
              required
            />
            {errors.summary && (
              <span className="mt-1 block text-xs text-red-600">{errors.summary.message}</span>
            )}
          </label>
        </section>

        {/* ─── Methodology ──────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t('section.methodology')}
          </h2>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              {t('field.methodology')}
            </span>
            <textarea
              {...register('methodology_md')}
              rows={10}
              className="w-full rounded-md border border-gray-200 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={t('field.methodologyPlaceholder')}
              minLength={50}
              maxLength={20000}
              required
            />
            <span className="mt-1 block text-xs text-gray-500">{t('field.methodologyHint')}</span>
            {errors.methodology_md && (
              <span className="mt-1 block text-xs text-red-600">
                {errors.methodology_md.message}
              </span>
            )}
          </label>
        </section>

        {/* ─── Blueprint sections (7-part model) ────────────────────── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Blueprint sections
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              The full Solution Blueprint. The Problem Dossier and Solution Blueprint overview stay
              free; Playbook, SOPs and Tools are the paid unlock. All optional — fill what you can.
            </p>
          </div>

          {BLUEPRINT_SECTION_ORDER.map((kind) => {
            const premium = isPremiumSectionDefault(kind);
            return (
              <label key={kind} className="block">
                <span className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
                  {BLUEPRINT_SECTION_LABELS[kind]}
                  {premium && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                      Premium
                    </span>
                  )}
                </span>
                <textarea
                  value={sectionBodies[kind] ?? ''}
                  onChange={(e) =>
                    setSectionBodies((prev) => ({ ...prev, [kind]: e.target.value }))
                  }
                  rows={kind === 'roles' || kind === 'tools' || kind === 'metrics' ? 4 : 8}
                  maxLength={50000}
                  className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder={`${BLUEPRINT_SECTION_LABELS[kind]}…`}
                />
              </label>
            );
          })}
        </section>

        {/* ─── Materials ────────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t('section.materials')}
          </h2>
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="solutions-new-material-input">
              {t('field.materialAddLabel')}
            </label>
            <input
              id="solutions-new-material-input"
              type="text"
              value={materialInput}
              onChange={(e) => setMaterialInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMaterial();
                }
              }}
              className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={t('field.materialPlaceholder')}
              maxLength={200}
            />
            <button
              type="button"
              onClick={addMaterial}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('field.materialAdd')}
            </button>
          </div>
          {watchedMaterials.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" role="list">
              {watchedMaterials.map((m) => (
                <li key={m}>
                  <button
                    type="button"
                    onClick={() => removeMaterial(m)}
                    className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700 hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                    aria-label={t('field.materialRemove', { material: m })}
                  >
                    {m}
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ─── Estimates ────────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t('section.estimates')}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                {t('field.duration')}
              </span>
              <input
                type="number"
                min={1}
                max={3650}
                {...register('estimated_duration_days', {
                  setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
                })}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="e.g. 60"
              />
              {errors.estimated_duration_days && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.estimated_duration_days.message}
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                {t('field.volunteers')}
              </span>
              <input
                type="number"
                min={1}
                max={100000}
                {...register('estimated_volunteers_min', {
                  setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
                })}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="e.g. 4"
              />
              {errors.estimated_volunteers_min && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.estimated_volunteers_min.message}
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                {t('field.costMin')}
              </span>
              <input
                type="number"
                min={0}
                max={1000000000}
                {...register('estimated_cost_inr_min', {
                  setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
                })}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="e.g. 25000"
              />
              {errors.estimated_cost_inr_min && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.estimated_cost_inr_min.message}
                </span>
              )}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                {t('field.costMax')}
              </span>
              <input
                type="number"
                min={0}
                max={1000000000}
                {...register('estimated_cost_inr_max', {
                  setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
                })}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="e.g. 80000"
              />
              {errors.estimated_cost_inr_max && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.estimated_cost_inr_max.message}
                </span>
              )}
            </label>
          </div>
        </section>

        {/* ─── Applicability ────────────────────────────────────────── */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            {t('section.applicability')}
          </h2>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-gray-700">
              <HelpAnchor slug="applicable-categories">{t('field.categories')}</HelpAnchor>
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {PROBLEM_CATEGORIES.map((cat) => {
                const checked = watchedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleCategory(cat)}
                    className={
                      'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ' +
                      (checked
                        ? 'bg-indigo-900 text-white hover:bg-indigo-800'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200')
                    }
                  >
                    {CATEGORY_LABELS[cat] ?? cat}
                  </button>
                );
              })}
            </div>
            {!hasValidCategories && (
              <span className="mt-2 block text-xs text-gray-500">{t('field.categoriesHint')}</span>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-gray-700">
              <HelpAnchor slug="applicable-locality-type">{t('field.localityTypes')}</HelpAnchor>
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {LOCALITY_TYPES.map((lt) => {
                const checked = watchedLocalityTypes.includes(lt);
                return (
                  <button
                    key={lt}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleLocalityType(lt)}
                    className={
                      'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 ' +
                      (checked
                        ? 'bg-indigo-900 text-white hover:bg-indigo-800'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200')
                    }
                  >
                    {LOCALITY_TYPE_LABELS[lt] ?? lt.replace(/_/g, ' ')}
                  </button>
                );
              })}
            </div>
            {!hasValidLocalityTypes && (
              <span className="mt-2 block text-xs text-gray-500">
                {t('field.localityTypesHint')}
              </span>
            )}
          </fieldset>
        </section>

        {/* Hidden: inspired_by_post_id is server-resolved from the
            from_inspiration query param; we keep it in form state for
            createDraft. */}
        <input type="hidden" {...register('inspired_by_post_id')} />

        {/* Server error */}
        {serverError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </div>
        )}

        {/* Actions — sticky on mobile so they're always reachable. */}
        <div className="sticky bottom-4 z-10 flex flex-wrap gap-3 border-t border-gray-100 bg-white pt-4 sm:static sm:border-0 sm:pt-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleSubmit(onSaveDraft)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
          >
            {isSavingDraft && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {t('action.saveDraft')}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleSubmit(onSubmitForReview)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {t('action.submitForReview')}
          </button>
        </div>
        <p className="text-xs text-gray-500">{t('action.submitHint')}</p>
      </form>
    </div>
  );
}
