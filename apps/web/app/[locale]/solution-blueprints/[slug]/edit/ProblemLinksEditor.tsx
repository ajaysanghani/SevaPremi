'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { attachProblemBlueprint, detachProblemBlueprint } from './actions';

type LinkedProblem = { problemContentId: string; slug: string; title: string; role: string };

// "Problems this blueprint addresses" curation (P3.13 Slice 5). Attach a problem by
// slug; detach from the list. RLS gates blueprint/problem author OR editorial.
export function ProblemLinksEditor({
  blueprintContentId,
  blueprintSlug,
  locale,
  initial,
}: {
  blueprintContentId: string;
  blueprintSlug: string;
  locale: string;
  initial: LinkedProblem[];
}) {
  const [slug, setSlug] = useState('');
  const [role, setRole] = useState<'addresses' | 'recommended'>('addresses');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function onAttach() {
    setError(null);
    const problemSlug = slug.trim();
    if (!problemSlug) return;
    startTransition(async () => {
      const res = await attachProblemBlueprint(
        { blueprintContentId, problemSlug, role },
        blueprintSlug,
        locale,
      );
      if (res.ok) {
        setSlug('');
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  function onDetach(problemContentId: string) {
    setError(null);
    startTransition(async () => {
      const res = await detachProblemBlueprint(
        { blueprintContentId, problemContentId },
        blueprintSlug,
        locale,
      );
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  }

  return (
    <section className="mt-10 rounded-xl border border-gray-200 p-4">
      <h2 className="text-sevapremi-ink text-sm font-semibold">
        Problems this blueprint addresses
      </h2>
      <p className="mt-1 text-xs text-gray-500">
        Link the problems this blueprint solves — they surface on both the blueprint and the problem
        page.
      </p>

      {initial.length > 0 && (
        <ul className="mt-3 space-y-2" role="list">
          {initial.map((p) => (
            <li
              key={p.problemContentId}
              className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2"
            >
              <span className="min-w-0 truncate text-sm text-gray-800">
                {p.title} <span className="text-xs text-gray-400">· {p.role}</span>
              </span>
              <button
                type="button"
                onClick={() => onDetach(p.problemContentId)}
                disabled={pending}
                aria-label={`Unlink ${p.title}`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="flex-1">
          <span className="mb-1 block text-xs font-medium text-gray-600">Problem slug</span>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. broken-streetlights-in-ward-12"
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-gray-600">Role</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'addresses' | 'recommended')}
            className="min-h-[40px] rounded-md border border-gray-200 px-2 py-1 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="addresses">Addresses</option>
            <option value="recommended">Recommended</option>
          </select>
        </label>
        <button
          type="button"
          onClick={onAttach}
          disabled={pending || !slug.trim()}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Link problem
        </button>
      </div>
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </section>
  );
}
