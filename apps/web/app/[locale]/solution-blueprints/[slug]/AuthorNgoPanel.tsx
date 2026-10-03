'use client';

import { useTransition, useState } from 'react';
import { X, Search, Building2 } from 'lucide-react';
import { type BlueprintNgoOptionPublic, type VerifiedNgoResult } from '@sevapremi/validators';
import { addNgoOption, removeNgoOption, searchVerifiedNgos } from './ngo-actions';

type Props = {
  blueprintContentId: string;
  blueprintSlug: string;
  locale: string;
  ngoOptions: BlueprintNgoOptionPublic[];
};

export function AuthorNgoPanel({ blueprintContentId, blueprintSlug, locale, ngoOptions }: Props) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VerifiedNgoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  function clearFeedback() {
    setFeedback(null);
  }

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const found = await searchVerifiedNgos(q);
    setResults(found);
    setSearching(false);
  }

  function handleAdd(stakeholderId: string) {
    clearFeedback();
    startTransition(async () => {
      const res = await addNgoOption(blueprintContentId, blueprintSlug, locale, stakeholderId);
      if (!res.ok) {
        setFeedback({ ok: false, msg: res.error });
      } else {
        setFeedback({ ok: true, msg: 'NGO added.' });
        setQuery('');
        setResults([]);
      }
    });
  }

  function handleRemove(stakeholderId: string) {
    clearFeedback();
    startTransition(async () => {
      const res = await removeNgoOption(blueprintContentId, blueprintSlug, locale, stakeholderId);
      if (!res.ok) {
        setFeedback({ ok: false, msg: res.error });
      } else {
        setFeedback({ ok: true, msg: 'NGO removed.' });
      }
    });
  }

  const designatedIds = new Set(ngoOptions.map((n) => n.stakeholder_id));
  const filteredResults = results.filter((r) => !designatedIds.has(r.id));

  return (
    <div className="mb-8 rounded-lg border border-gray-200 bg-gray-50/60 p-5">
      <h3 className="mb-1 text-sm font-semibold text-gray-800">NGO Designations</h3>
      <p className="mb-4 text-xs text-gray-500">
        Choose verified NGOs that buyers may direct their NGO revenue share toward. If you leave
        this empty, SevaPremi's default NGO partner receives the NGO share.
      </p>

      {/* Current designations */}
      {ngoOptions.length > 0 ? (
        <ul className="mb-4 space-y-2">
          {ngoOptions.map((n) => (
            <li
              key={n.stakeholder_id}
              className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="truncate text-sm text-gray-800">{n.name}</span>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(n.stakeholder_id)}
                disabled={isPending}
                aria-label={`Remove ${n.name}`}
                className="ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded text-gray-400 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 rounded-md border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-400">
          No NGOs designated — SevaPremi default applies.
        </p>
      )}

      {/* Search and add */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search verified NGOs…"
          className="w-full rounded-md border border-gray-300 bg-white py-2 pl-8 pr-3 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {searching && <p className="mt-2 text-xs text-gray-400">Searching…</p>}

      {filteredResults.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-md border border-gray-200 bg-white p-1 shadow-sm">
          {filteredResults.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => handleAdd(r.id)}
                disabled={isPending}
                className="flex w-full items-start gap-2 rounded px-3 py-2 text-left text-sm text-gray-800 hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
              >
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  {(r.state ?? r.district) && (
                    <p className="text-xs text-gray-400">
                      {[r.district, r.state].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {query.trim().length >= 2 && !searching && filteredResults.length === 0 && (
        <p className="mt-2 text-xs text-gray-400">No verified NGOs found matching "{query}".</p>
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
