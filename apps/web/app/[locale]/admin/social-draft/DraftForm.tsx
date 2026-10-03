'use client';

import { useState, useTransition } from 'react';
import { triggerSocialDraft } from './actions';

type Props = { locale: string };

export function DraftForm({ locale }: Props) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    ok: boolean;
    suggestion_id?: string;
    cost_usd?: number;
    error?: string;
  } | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setResult(null);
    startTransition(async () => {
      const res = await triggerSocialDraft({
        story_post_id: (fd.get('story_post_id') as string) || undefined,
        story_title: fd.get('story_title') as string,
        story_body_md: fd.get('story_body_md') as string,
        locale,
      });
      setResult(res);
    });
  }

  if (result?.ok) {
    return (
      <div className="rounded-lg border border-green-100 bg-green-50 px-5 py-6">
        <p className="font-semibold text-green-800">Social drafts generated.</p>
        <p className="mt-1 text-sm text-green-700">
          Saved to Editorial Inbox as suggestion{' '}
          <span className="font-mono">{result.suggestion_id?.slice(0, 8)}…</span>. Cost:{' '}
          <span className="font-mono">${result.cost_usd?.toFixed(6)}</span>.
        </p>
        <a
          href="../inbox"
          className="mt-3 inline-block text-sm font-medium text-indigo-700 underline"
        >
          Open Editorial Inbox →
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="sd-title" className="mb-1 block text-sm font-medium text-gray-700">
          Story title <span aria-hidden="true">*</span>
        </label>
        <input
          id="sd-title"
          name="story_title"
          type="text"
          required
          minLength={3}
          maxLength={200}
          placeholder="e.g. How Auroville residents fixed their water supply in 60 days"
          className="w-full rounded-md border border-gray-200 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label htmlFor="sd-body" className="mb-1 block text-sm font-medium text-gray-700">
          Story body (markdown) <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="sd-body"
          name="story_body_md"
          required
          minLength={20}
          maxLength={20000}
          rows={10}
          placeholder="Paste the full story in markdown…"
          className="w-full resize-y rounded-md border border-gray-200 px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label htmlFor="sd-post-id" className="mb-1 block text-sm font-medium text-gray-700">
          Story post ID{' '}
          <span className="font-normal text-gray-400">(optional — paste UUID if available)</span>
        </label>
        <input
          id="sd-post-id"
          name="story_post_id"
          type="text"
          pattern="[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          className="w-full rounded-md border border-gray-200 px-4 py-2.5 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {result?.error && (
        <p role="alert" className="text-sm text-red-600">
          {result.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-indigo-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-60"
      >
        {isPending ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Generating with Haiku…
          </>
        ) : (
          'Generate social drafts'
        )}
      </button>

      <p className="text-xs text-gray-400">
        Uses Haiku 4.5 (~$0.002–0.005). Draft is saved to the Editorial Inbox for review before any
        publishing.
      </p>
    </form>
  );
}
