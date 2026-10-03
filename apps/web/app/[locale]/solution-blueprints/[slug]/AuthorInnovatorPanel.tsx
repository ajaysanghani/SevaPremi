'use client';

import { useTransition, useState } from 'react';
import { X, Search, Lightbulb } from 'lucide-react';
import { type BlueprintInnovatorPublic, type ListedInnovatorResult } from '@sevapremi/validators';
import { addInnovator, removeInnovator, searchListedInnovators } from './innovator-actions';

type Props = {
  blueprintContentId: string;
  blueprintSlug: string;
  locale: string;
  innovators: BlueprintInnovatorPublic[];
};

export function AuthorInnovatorPanel({
  blueprintContentId,
  blueprintSlug,
  locale,
  innovators,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ListedInnovatorResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const found = await searchListedInnovators(q);
    setResults(found);
    setSearching(false);
  }

  function handleAdd(profileId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await addInnovator(blueprintContentId, blueprintSlug, locale, profileId);
      if (!res.ok) {
        setFeedback({ ok: false, msg: res.error });
      } else {
        setFeedback({ ok: true, msg: 'Innovator credited.' });
        setQuery('');
        setResults([]);
      }
    });
  }

  function handleRemove(profileId: string, name: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await removeInnovator(blueprintContentId, blueprintSlug, locale, profileId);
      if (!res.ok) {
        setFeedback({ ok: false, msg: res.error });
      } else {
        setFeedback({ ok: true, msg: `${name} removed.` });
      }
    });
  }

  const creditedIds = new Set(innovators.map((n) => n.innovator_profile_id));
  const filteredResults = results.filter((r) => !creditedIds.has(r.profile_id));

  return (
    <div className="mb-8 rounded-lg border border-gray-200 bg-gray-50/60 p-5">
      <h3 className="mb-1 text-sm font-semibold text-gray-800">Powered by (innovators)</h3>
      <p className="mb-4 text-xs text-gray-500">
        Credit the innovators whose technology powers this blueprint. Only members with a listed
        innovator profile can be credited.
      </p>

      {innovators.length > 0 ? (
        <ul className="mb-4 space-y-2">
          {innovators.map((n) => {
            const name = n.venture_name?.trim() || n.display_name?.trim() || n.username;
            return (
              <li
                key={n.innovator_profile_id}
                className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                  <span className="truncate text-sm text-gray-800">{name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(n.innovator_profile_id, name)}
                  disabled={isPending}
                  aria-label={`Remove ${name}`}
                  className="ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded text-gray-400 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mb-4 rounded-md border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-400">
          No innovators credited yet.
        </p>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <label htmlFor="innovator-search" className="sr-only">
          Search listed innovators
        </label>
        <input
          id="innovator-search"
          type="search"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search listed innovators…"
          className="min-h-[44px] w-full rounded-md border border-gray-300 bg-white py-2 pl-8 pr-3 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
        />
      </div>

      {searching && <p className="mt-2 text-xs text-gray-400">Searching…</p>}

      {filteredResults.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-md border border-gray-200 bg-white p-1 shadow-sm">
          {filteredResults.map((r) => {
            const name = r.display_name?.trim() || r.username;
            return (
              <li key={r.profile_id}>
                <button
                  type="button"
                  onClick={() => handleAdd(r.profile_id)}
                  disabled={isPending}
                  className="flex w-full items-start gap-2 rounded px-3 py-2 text-left text-sm text-gray-800 hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
                >
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{name}</p>
                    {(r.venture_name ?? r.headline) && (
                      <p className="truncate text-xs text-gray-400">
                        {r.venture_name ?? r.headline}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {query.trim().length >= 2 && !searching && filteredResults.length === 0 && (
        <p className="mt-2 text-xs text-gray-400">No listed innovators match “{query}”.</p>
      )}

      {feedback && (
        <p
          className={`mt-3 text-xs ${feedback.ok ? 'text-green-700' : 'text-red-600'}`}
          role="status"
        >
          {feedback.msg}
        </p>
      )}
    </div>
  );
}
