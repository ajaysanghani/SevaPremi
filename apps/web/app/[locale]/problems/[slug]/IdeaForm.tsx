'use client';

import { useState, useTransition, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { HelpAnchor, buttonVariants } from '@sevapremi/ui';
import { submitIdeaSchema, type SubmitIdea } from '@sevapremi/validators';
import { submitIdea } from './actions';
import { createClient } from '@/lib/supabase/client';

export function IdeaForm({ parentProblemId, locale }: { parentProblemId: string; locale: string }) {
  const t = useTranslations('idea');
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!cancelled) setIsAuthenticated(!!data.session);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubmitIdea>({
    resolver: zodResolver(submitIdeaSchema),
    defaultValues: { parentProblemId, summaryMd: '' },
  });

  if (isAuthenticated === null) return null;
  if (!isAuthenticated) {
    // Post-mount only (session check is client-side), so window is available.
    const next = encodeURIComponent(`${window.location.pathname}#idea-form`);
    return (
      <a
        href={`/${locale}/login?next=${next}`}
        className={buttonVariants({ variant: 'link', tone: 'primary' })}
      >
        {t('formLoginPrompt')}
      </a>
    );
  }

  if (submitted) {
    return (
      <p className="bg-success/10 text-success rounded-2xl px-4 py-3 text-sm">{t('formSuccess')}</p>
    );
  }

  function onSubmit(values: SubmitIdea) {
    setServerError(null);
    startTransition(async () => {
      const result = await submitIdea(values, locale);
      if (result.ok) {
        reset();
        setSubmitted(true);
      } else {
        setServerError(
          result.error === 'auth_required'
            ? t('formLoginPrompt')
            : result.error === 'problem_not_found'
              ? t('formErrorProblemNotFound')
              : t('formError'),
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <input type="hidden" {...register('parentProblemId')} />

      <label className="text-ink mb-1.5 block text-sm font-medium" htmlFor="summaryMd">
        <HelpAnchor slug="idea">{t('summaryLabel')}</HelpAnchor>
      </label>

      <textarea
        id="summaryMd"
        rows={5}
        placeholder={t('summaryPlaceholder')}
        className="border-border bg-surface text-ink placeholder:text-ink-muted focus:ring-ring w-full resize-y rounded-lg border px-3 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2"
        aria-describedby="summaryMd-hint summaryMd-error"
        aria-invalid={!!errors.summaryMd}
        {...register('summaryMd')}
      />

      <div className="mt-1 flex items-center justify-between gap-2">
        <span id="summaryMd-hint" className="text-ink-muted text-xs">
          {t('summaryHint')}
        </span>
        {errors.summaryMd && (
          <span id="summaryMd-error" role="alert" className="text-danger text-xs">
            {errors.summaryMd.message}
          </span>
        )}
      </div>

      {serverError && (
        <p role="alert" className="text-danger mt-2 text-sm">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={`${buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })} mt-4`}
      >
        {isPending ? t('formSubmitting') : t('formSubmit')}
      </button>
    </form>
  );
}
