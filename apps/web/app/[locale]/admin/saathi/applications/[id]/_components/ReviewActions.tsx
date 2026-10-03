'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Check, X, Eye, Award, RotateCcw } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import {
  startReviewSaathiApplication,
  approveSaathiApplication,
  rejectSaathiApplication,
  approveCompletionSaathiApplication,
  revertCompletionSaathiApplication,
} from '../../actions';

type Props = {
  applicationId: string;
  status: string;
  proposedDurationMonths: number;
  proposedHoursPerWeek: number;
  isMentor?: boolean;
  hoursLogged?: number;
};

export function ReviewActions({
  applicationId,
  status,
  proposedDurationMonths,
  proposedHoursPerWeek,
  isMentor = false,
  hoursLogged = 0,
}: Props) {
  const t = useTranslations('saathiAdminApplications.actions');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const [mode, setMode] = useState<'view' | 'approving' | 'rejecting'>('view');
  const [duration, setDuration] = useState(proposedDurationMonths);
  const [hours, setHours] = useState(proposedHoursPerWeek);
  const [reason, setReason] = useState('');

  function clearError() {
    setError('');
  }

  function onStartReview() {
    clearError();
    startTransition(async () => {
      const r = await startReviewSaathiApplication({ applicationId });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      router.refresh();
    });
  }

  function onApprove(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearError();
    startTransition(async () => {
      const r = await approveSaathiApplication({
        applicationId,
        approvedDurationMonths: duration,
        approvedHoursPerWeek: hours,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setMode('view');
      router.refresh();
    });
  }

  function onReject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    clearError();
    if (reason.trim().length < 10) {
      setError(t('rejectionTooShort'));
      return;
    }
    startTransition(async () => {
      const r = await rejectSaathiApplication({ applicationId, reason: reason.trim() });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setMode('view');
      router.refresh();
    });
  }

  // ── View per status ───────────────────────────────────────────────────
  if (status === 'submitted') {
    return (
      <section className="rounded-lg border border-blue-200 bg-blue-50 p-5">
        <h2 className="mb-1 text-sm font-semibold text-blue-900">{t('startReviewTitle')}</h2>
        <p className="mb-4 text-sm text-blue-900/80">{t('startReviewLead')}</p>
        <button
          type="button"
          onClick={onStartReview}
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
          {t('startReviewCta')}
        </button>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
      </section>
    );
  }

  if (status === 'under_review') {
    return (
      <section className="space-y-4">
        {/* Approve panel */}
        {mode !== 'rejecting' ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
            <h2 className="mb-1 text-sm font-semibold text-emerald-900">{t('approveTitle')}</h2>
            <p className="mb-4 text-sm text-emerald-900/80">{t('approveLead')}</p>
            {mode !== 'approving' ? (
              <button
                type="button"
                onClick={() => setMode('approving')}
                disabled={isPending}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('approveCta')}
              </button>
            ) : (
              <form onSubmit={onApprove} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ra-duration"
                      className="mb-1 block text-xs font-medium text-emerald-900"
                    >
                      {t('approveDurationLabel')}
                    </label>
                    <input
                      id="ra-duration"
                      type="number"
                      min={1}
                      max={12}
                      required
                      value={duration}
                      onChange={(e) => setDuration(Number(e.currentTarget.value))}
                      className="w-full rounded-md border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ra-hours"
                      className="mb-1 block text-xs font-medium text-emerald-900"
                    >
                      {t('approveHoursLabel')}
                    </label>
                    <input
                      id="ra-hours"
                      type="number"
                      min={5}
                      max={50}
                      required
                      value={hours}
                      onChange={(e) => setHours(Number(e.currentTarget.value))}
                      className="w-full rounded-md border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    )}
                    {t('approveConfirm')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('view');
                      clearError();
                    }}
                    disabled={isPending}
                    className="rounded-md border border-emerald-300 bg-white px-4 py-2 text-sm text-emerald-900 hover:bg-emerald-50"
                  >
                    {t('cancel')}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}

        {/* Reject panel */}
        {mode !== 'approving' ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-5">
            <h2 className="mb-1 text-sm font-semibold text-rose-900">{t('rejectTitle')}</h2>
            <p className="mb-4 text-sm text-rose-900/80">{t('rejectLead')}</p>
            {mode !== 'rejecting' ? (
              <button
                type="button"
                onClick={() => setMode('rejecting')}
                disabled={isPending}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t('rejectCta')}
              </button>
            ) : (
              <form onSubmit={onReject} className="space-y-3">
                <div>
                  <label
                    htmlFor="ra-reason"
                    className="mb-1 block text-xs font-medium text-rose-900"
                  >
                    {t('rejectReasonLabel')}
                  </label>
                  <textarea
                    id="ra-reason"
                    rows={4}
                    minLength={10}
                    maxLength={1000}
                    required
                    value={reason}
                    onChange={(e) => setReason(e.currentTarget.value)}
                    placeholder={t('rejectReasonPlaceholder')}
                    className="w-full rounded-md border border-rose-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  />
                  <p className="mt-1 text-xs text-rose-900/70">{t('rejectReasonHelp')}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4" aria-hidden="true" />
                    )}
                    {t('rejectConfirm')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('view');
                      clearError();
                    }}
                    disabled={isPending}
                    className="rounded-md border border-rose-300 bg-white px-4 py-2 text-sm text-rose-900 hover:bg-rose-50"
                  >
                    {t('cancel')}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        ) : null}
      </section>
    );
  }

  // Completion sign-off — only shown when the row is awaiting it AND the
  // viewer is the mentor for this application. SECURITY DEFINER function on
  // the server still enforces mentor_user_id = auth.uid(), so a UI bypass
  // attempt will get 'not the mentor' back; this prop just hides the button.
  if (status === 'completion_requested') {
    if (!isMentor) {
      return (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
          <h2 className="mb-1 text-sm font-semibold text-amber-900">
            {t('completionAwaitingMentorTitle')}
          </h2>
          <p className="text-sm text-amber-900/80">{t('completionAwaitingMentorBody')}</p>
        </section>
      );
    }
    return (
      <section className="space-y-4">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="mb-1 text-sm font-semibold text-emerald-900">
            {t('completionApproveTitle')}
          </h2>
          <p className="mb-2 text-sm text-emerald-900/80">
            {t('completionApproveLead', { hours: hoursLogged })}
          </p>
          <button
            type="button"
            onClick={() => {
              clearError();
              startTransition(async () => {
                const r = await approveCompletionSaathiApplication({ applicationId });
                if (!r.ok) {
                  setError(r.error);
                  return;
                }
                router.refresh();
              });
            }}
            disabled={isPending}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Award className="h-4 w-4" aria-hidden="true" />
            )}
            {t('completionApproveCta')}
          </button>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
          <h2 className="mb-1 text-sm font-semibold text-amber-900">
            {t('completionRevertTitle')}
          </h2>
          <p className="mb-2 text-sm text-amber-900/80">{t('completionRevertLead')}</p>
          <button
            type="button"
            onClick={() => {
              clearError();
              if (!confirm(t('completionRevertConfirm'))) return;
              startTransition(async () => {
                const r = await revertCompletionSaathiApplication({ applicationId });
                if (!r.ok) {
                  setError(r.error);
                  return;
                }
                router.refresh();
              });
            }}
            disabled={isPending}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            )}
            {t('completionRevertCta')}
          </button>
        </div>

        {error ? (
          <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        ) : null}
      </section>
    );
  }

  // Terminal states — informational only.
  return null;
}
