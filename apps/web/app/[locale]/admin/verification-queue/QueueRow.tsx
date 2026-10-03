'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Check, Loader2, X } from 'lucide-react';
import { approveTemplate, rejectTemplate } from './actions';

type Mode = 'idle' | 'approve' | 'reject';

export function QueueRow({
  postId,
  slug: _slug,
  locale,
}: {
  postId: string;
  slug: string;
  locale: string;
}) {
  const t = useTranslations('solutions.adminQueue');
  const router = useRouter();

  const [mode, setMode] = useState<Mode>('idle');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isWorking, startWorking] = useTransition();

  function reset() {
    setMode('idle');
    setNotes('');
    setError('');
  }

  function submitApprove() {
    setError('');
    startWorking(async () => {
      const result = await approveTemplate(postId, notes.trim() || undefined, locale);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function submitReject() {
    setError('');
    if (notes.trim().length < 10) {
      setError(t('rejectNotesRequired'));
      return;
    }
    startWorking(async () => {
      const result = await rejectTemplate(postId, notes.trim(), locale);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (mode === 'idle') {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={() => setMode('approve')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {t('approve')}
        </button>
        <button
          type="button"
          onClick={() => setMode('reject')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          {t('reject')}
        </button>
      </div>
    );
  }

  const isApprove = mode === 'approve';
  const heading = isApprove ? t('approvePanelTitle') : t('rejectPanelTitle');
  const placeholder = isApprove ? t('approveNotesPlaceholder') : t('rejectNotesPlaceholder');
  const submitLabel = isApprove ? t('confirmApprove') : t('confirmReject');
  const onSubmit = isApprove ? submitApprove : submitReject;

  return (
    <div className="space-y-3 border-t border-gray-100 pt-3">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-900">{heading}</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder={placeholder}
          className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <span className="mt-1 block text-xs text-gray-500">
          {t('notesHelp', { remaining: 500 - notes.length })}
        </span>
      </label>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isWorking}
          className={
            'inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-5 py-2.5 text-sm font-medium text-white focus-visible:outline focus-visible:outline-2 disabled:opacity-50 ' +
            (isApprove
              ? 'bg-emerald-700 hover:bg-emerald-800 focus-visible:outline-emerald-400'
              : 'bg-rose-700 hover:bg-rose-800 focus-visible:outline-rose-400')
          }
        >
          {isWorking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={isWorking}
          className="inline-flex min-h-[44px] items-center rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
        >
          {t('cancel')}
        </button>
      </div>
    </div>
  );
}
