'use client';

import { useState, useTransition } from 'react';
import { X, Search, FileText } from 'lucide-react';
import {
  addCollectionItem,
  removeCollectionItem,
  searchBlueprintsForCollection,
  type BlueprintSearchResult,
} from '../collection-actions';

export type CollectionItem = { content_id: string; slug: string; title: string };

export function CollectionItemsManager({
  locale,
  collectionId,
  initialItems,
}: {
  locale: string;
  collectionId: string;
  initialItems: CollectionItem[];
}) {
  const [items, setItems] = useState<CollectionItem[]>(initialItems);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BlueprintSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    setResults(await searchBlueprintsForCollection(q));
    setSearching(false);
  }

  function handleAdd(r: BlueprintSearchResult) {
    setFeedback(null);
    startTransition(async () => {
      const res = await addCollectionItem(collectionId, r.content_id, locale);
      if (res.ok) {
        setItems((prev) => [...prev, { content_id: r.content_id, slug: r.slug, title: r.title }]);
        setQuery('');
        setResults([]);
        setFeedback({ ok: true, msg: 'Added.' });
      } else {
        setFeedback({ ok: false, msg: res.error });
      }
    });
  }

  function handleRemove(contentId: string, title: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await removeCollectionItem(collectionId, contentId, locale);
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.content_id !== contentId));
        setFeedback({ ok: true, msg: `${title} removed.` });
      } else {
        setFeedback({ ok: false, msg: res.error });
      }
    });
  }

  const presentIds = new Set(items.map((i) => i.content_id));
  const filteredResults = results.filter((r) => !presentIds.has(r.content_id));

  return (
    <section
      aria-labelledby="items-heading"
      className="mt-6 rounded-2xl border border-[rgb(var(--border))] p-5"
    >
      <h2 id="items-heading" className="text-base font-semibold text-[rgb(var(--foreground))]">
        Blueprints in this collection
      </h2>
      <p className="mb-3 mt-1 text-xs text-[rgb(var(--muted-foreground))]">
        Added in this order. Only published blueprints render on the public collection page.
      </p>

      {items.length > 0 ? (
        <ul className="mb-4 space-y-2">
          {items.map((it) => (
            <li
              key={it.content_id}
              className="flex items-center justify-between rounded-md border border-[rgb(var(--border))] px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="truncate text-sm text-[rgb(var(--foreground))]">{it.title}</span>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(it.content_id, it.title)}
                disabled={pending}
                aria-label={`Remove ${it.title}`}
                className="ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded text-gray-400 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 rounded-md border border-dashed border-[rgb(var(--border))] px-3 py-2 text-xs text-[rgb(var(--muted-foreground))]">
          No blueprints yet — search below to add.
        </p>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <label htmlFor="blueprint-search" className="sr-only">
          Search blueprints by title
        </label>
        <input
          id="blueprint-search"
          type="search"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search blueprints by title…"
          className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] py-2 pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
        />
      </div>

      {searching && <p className="mt-2 text-xs text-gray-400">Searching…</p>}

      {filteredResults.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-md border border-[rgb(var(--border))] p-1">
          {filteredResults.map((r) => (
            <li key={r.content_id}>
              <button
                type="button"
                onClick={() => handleAdd(r)}
                disabled={pending}
                className="flex w-full items-start gap-2 rounded px-3 py-2 text-left text-sm text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.title}</span>
                  <span className="block truncate font-mono text-xs text-gray-400">/{r.slug}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {query.trim().length >= 2 && !searching && filteredResults.length === 0 && (
        <p className="mt-2 text-xs text-gray-400">No blueprints match “{query}”.</p>
      )}

      {feedback && (
        <p
          className={`mt-3 text-xs font-medium ${feedback.ok ? 'text-green-700' : 'text-red-600'}`}
          role="status"
        >
          {feedback.msg}
        </p>
      )}
    </section>
  );
}
