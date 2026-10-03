'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export type WizardStepContext<TData> = {
  data: TData;
  patch: (partial: Partial<TData>) => void;
  error: string | null;
};

export type WizardStep<TData> = {
  id: string;
  title: string;
  /** When true, Next is allowed even if validate is omitted/returns a message. */
  optional?: boolean;
  /** Return null when valid, or an error message to block advancing. */
  validate?: (data: TData) => string | null;
  render: (ctx: WizardStepContext<TData>) => ReactNode;
};

export type StepWizardProps<TData> = {
  steps: ReadonlyArray<WizardStep<TData>>;
  initialData: TData;
  onComplete: (data: TData) => Promise<{ ok: boolean; error?: string }>;
  /** localStorage key for draft persistence. Omit to disable drafts. */
  persistKey?: string;
  /** Override the final-step submit label (already translated). */
  submitLabel?: string;
};

/**
 * Generic, mobile-first multi-step wizard. Powers the SevaSaathi
 * PersonaBuilder and the SevaOrganization OrgBuilder. Step content is
 * supplied (and translated) by the caller via `render`; only the wizard
 * chrome (Back / Next / progress) is owned here.
 */
export function StepWizard<TData>({
  steps,
  initialData,
  onComplete,
  persistKey,
  submitLabel,
}: StepWizardProps<TData>) {
  const t = useTranslations('wizard');
  const [current, setCurrent] = useState(0);
  const [data, setData] = useState<TData>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Restore a saved draft once on mount.
  useEffect(() => {
    if (!persistKey || typeof window === 'undefined') return;
    const raw = window.localStorage.getItem(persistKey);
    if (raw) {
      try {
        setData((prev) => ({ ...prev, ...(JSON.parse(raw) as Partial<TData>) }));
      } catch {
        /* ignore malformed draft */
      }
    }
  }, [persistKey]);

  const patch = useCallback(
    (partial: Partial<TData>) => {
      setError(null);
      setData((prev) => {
        const next = { ...prev, ...partial };
        if (persistKey && typeof window !== 'undefined') {
          window.localStorage.setItem(persistKey, JSON.stringify(next));
        }
        return next;
      });
    },
    [persistKey],
  );

  const isLast = current === steps.length - 1;
  const progress = useMemo(() => steps.map((s) => s.id), [steps]);

  const step = steps[current];
  if (!step) return null;
  const currentStep = step;

  function validateCurrent(): boolean {
    if (!currentStep.validate || currentStep.optional) return true;
    const msg = currentStep.validate(data);
    if (msg) {
      setError(msg);
      return false;
    }
    return true;
  }

  function handleBack() {
    setError(null);
    setCurrent((c) => Math.max(0, c - 1));
  }

  async function handleNext() {
    if (!validateCurrent()) return;
    if (!isLast) {
      setCurrent((c) => Math.min(steps.length - 1, c + 1));
      return;
    }
    setSubmitting(true);
    const result = await onComplete(data);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? t('error'));
      return;
    }
    if (persistKey && typeof window !== 'undefined') {
      window.localStorage.removeItem(persistKey);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      {/* Progress dots */}
      <ol className="mb-6 flex items-center gap-2" aria-label={t('progressLabel')}>
        {progress.map((id, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'todo';
          return (
            <li key={id} className="flex flex-1 items-center gap-2">
              <span
                aria-current={state === 'current' ? 'step' : undefined}
                className={[
                  'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition',
                  state === 'done'
                    ? 'bg-brand-700 text-white'
                    : state === 'current'
                      ? 'bg-brand-100 text-brand-900 ring-brand-600 ring-2'
                      : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
                ].join(' ')}
              >
                {state === 'done' ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : i + 1}
              </span>
              {i < progress.length - 1 && (
                <span
                  aria-hidden="true"
                  className={[
                    'h-px flex-1',
                    i < current ? 'bg-brand-600' : 'bg-[rgb(var(--border))]',
                  ].join(' ')}
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
          {t('stepCounter', { current: current + 1, total: steps.length })}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[rgb(var(--foreground))]">{step.title}</h2>

        <div className="mt-5">{step.render({ data, patch, error })}</div>

        {error && (
          <p className="mt-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={current === 0 || submitting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))] disabled:invisible"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t('back')}
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={submitting}
            className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('submitting') : isLast ? (submitLabel ?? t('finish')) : t('next')}
            {!isLast && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
