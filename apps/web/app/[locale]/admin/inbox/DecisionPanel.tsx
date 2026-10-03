'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { makeDecision } from './actions';

type AiSuggestion = {
  id: string;
  surface: string;
  kind: string;
  payload_jsonb: unknown;
  source_entity_type: string | null;
  source_entity_id: string | null;
  model: string | null;
  cost_usd: string | null;
  created_at: string;
};

const SURFACE_LABELS: Record<string, string> = {
  locality_pulse: 'Locality Pulse',
  charter_classifier: 'Charter Classifier',
  distress: 'Distress',
  social_drafter: 'Social Drafter',
};

export function DecisionPanel({ suggestion }: { suggestion: AiSuggestion }) {
  const t = useTranslations('editorialInbox');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [isPending, startTransition] = useTransition();

  function decide(decision: 'accept' | 'reject' | 'escalate' | 'need_info') {
    setStatus('idle');
    setErrorMsg('');
    startTransition(async () => {
      const result = await makeDecision({
        suggestionId: suggestion.id,
        decision,
        note: note || undefined,
      });
      if (result.ok) {
        setStatus('ok');
      } else {
        setStatus('error');
        setErrorMsg(result.error);
      }
    });
  }

  const createdAt = new Date(suggestion.created_at).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const surface = SURFACE_LABELS[suggestion.surface] ?? suggestion.surface;

  if (status === 'ok') {
    return (
      <div className="flex h-full items-center justify-center p-10">
        <div className="text-center">
          <p className="text-lg font-semibold text-green-700">{t('decisionRecorded')}</p>
          <p className="mt-1 text-sm text-gray-500">{t('decisionRecordedBody')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b px-6 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
            {surface}
          </span>
          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
            {suggestion.kind}
          </span>
          {suggestion.source_entity_type && (
            <span className="text-xs text-gray-400">
              {suggestion.source_entity_type}
              {suggestion.source_entity_id && (
                <span className="ml-1 font-mono">{suggestion.source_entity_id.slice(0, 8)}…</span>
              )}
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-400">
          <span>
            {t('model')}: <span className="font-mono text-gray-600">{suggestion.model ?? '—'}</span>
          </span>
          <span>
            {t('cost')}:{' '}
            <span className="font-mono text-gray-600">${suggestion.cost_usd ?? '—'}</span>
          </span>
          <span>
            {t('created')}: <span className="text-gray-600">{createdAt}</span>
          </span>
        </div>
      </div>

      {/* Payload */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
          {t('payload')}
        </p>
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-xs leading-relaxed text-gray-700">
          {JSON.stringify(suggestion.payload_jsonb, null, 2)}
        </pre>
      </div>

      {/* Decision */}
      <div className="border-t px-6 py-4">
        <label htmlFor="decision-note" className="mb-1 block text-xs font-medium text-gray-600">
          {t('decisionNote')}
        </label>
        <textarea
          id="decision-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('decisionNotePlaceholder')}
          rows={2}
          maxLength={1000}
          className="mb-3 w-full resize-none rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />

        {errorMsg && (
          <p role="alert" className="mb-2 text-xs text-red-600">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => decide('accept')}
            disabled={isPending}
            className="min-h-[44px] rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-60"
          >
            {isPending ? t('deciding') : t('decision.accept')}
          </button>
          <button
            type="button"
            onClick={() => decide('reject')}
            disabled={isPending}
            className="min-h-[44px] rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            {isPending ? t('deciding') : t('decision.reject')}
          </button>
          <button
            type="button"
            onClick={() => decide('escalate')}
            disabled={isPending}
            className="min-h-[44px] rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-800 hover:bg-orange-100 disabled:opacity-60"
          >
            {isPending ? t('deciding') : t('decision.escalate')}
          </button>
          <button
            type="button"
            onClick={() => decide('need_info')}
            disabled={isPending}
            className="min-h-[44px] rounded-md border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
          >
            {isPending ? t('deciding') : t('decision.need_info')}
          </button>
        </div>
      </div>
    </div>
  );
}
