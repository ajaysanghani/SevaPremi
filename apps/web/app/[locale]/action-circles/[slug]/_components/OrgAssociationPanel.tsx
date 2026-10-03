'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Plus, X, Loader2, BadgeCheck, Search } from 'lucide-react';
import { attachOrganization, detachOrganization } from '../actions';

export type CircleOrg = {
  id: string;
  name: string;
  slug: string;
  kind: string | null;
  verified: boolean;
  relation: string;
};

type SearchHit = { id: string; name: string; slug: string; kind: string | null; verified: boolean };

const RELATIONS = [
  { value: 'contributor', label: 'Contributor' },
  { value: 'supporter', label: 'Supporter' },
  { value: 'funder', label: 'Funder' },
] as const;

const RELATION_LABELS: Record<string, string> = {
  contributor: 'Contributor',
  supporter: 'Supporter',
  funder: 'Funder',
  responsible: 'Responsible',
  affected: 'Affected',
};

export function OrgAssociationPanel({
  circleId,
  circleSlug,
  isLeader,
  orgs,
}: {
  circleId: string;
  circleSlug: string;
  isLeader: boolean;
  orgs: CircleOrg[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  // org picker state
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [selected, setSelected] = useState<SearchHit | null>(null);
  const [relation, setRelation] = useState<string>('contributor');
  const [searching, setSearching] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (selected) return; // don't search once a choice is locked in
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/stakeholders/search?q=${encodeURIComponent(q)}`);
        const json = (await res.json()) as { orgs: SearchHit[] };
        setHits(json.orgs ?? []);
      } catch {
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query, selected]);

  function associate() {
    if (!selected) return;
    setError('');
    startTransition(async () => {
      const result = await attachOrganization(circleId, circleSlug, {
        stakeholderId: selected.id,
        relation,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSelected(null);
      setQuery('');
      setHits([]);
      setRelation('contributor');
      router.refresh();
    });
  }

  function remove(stakeholderId: string, rel: string) {
    setError('');
    startTransition(async () => {
      const result = await detachOrganization(circleId, circleSlug, stakeholderId, rel);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section
      aria-label="Teams and organisations"
      className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
        Teams &amp; organisations
      </p>

      {orgs.length === 0 ? (
        <p className="mt-3 text-sm text-[rgb(var(--muted-foreground))]">
          No organisations associated yet.
          {isLeader
            ? ' Add the NGOs, teams, and funders backing this circle.'
            : ' Multiple teams and NGOs can back a circle.'}
        </p>
      ) : (
        <ul className="mt-3 space-y-2" role="list">
          {orgs.map((org) => (
            <li
              key={`${org.id}-${org.relation}`}
              className="flex items-center gap-3 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]"
                aria-hidden="true"
              >
                <Building2 size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-medium">
                  <span className="truncate">{org.name}</span>
                  {org.verified && (
                    <BadgeCheck
                      size={14}
                      className="shrink-0 text-[rgb(var(--brand-600))]"
                      aria-label="Verified"
                    />
                  )}
                </span>
                <span className="text-xs text-[rgb(var(--muted-foreground))]">
                  {RELATION_LABELS[org.relation] ?? org.relation}
                </span>
              </span>
              {isLeader && (
                <button
                  type="button"
                  onClick={() => remove(org.id, org.relation)}
                  disabled={pending}
                  aria-label={`Remove ${org.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))] hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isLeader && (
        <div className="mt-5 border-t border-[rgb(var(--border))] pt-4">
          {selected ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(var(--muted))] px-3 py-1 text-sm">
                <Building2 size={13} aria-hidden="true" />
                {selected.name}
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Clear selected organisation"
                  className="ml-1 text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
              <label className="sr-only" htmlFor="org-relation">
                Relationship
              </label>
              <select
                id="org-relation"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="min-h-11 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
              >
                {RELATIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={associate}
                disabled={pending}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Plus size={15} aria-hidden="true" />
                )}
                Associate
              </button>
            </div>
          ) : (
            <div className="relative">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="org-search">
                Associate an organisation
              </label>
              <div className="relative">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted-foreground))]"
                />
                <input
                  id="org-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search NGOs, teams, funders…"
                  autoComplete="off"
                  className="min-h-11 w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--background))] py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
                />
              </div>
              {(searching || hits.length > 0) && (
                <ul
                  className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] py-1 shadow-md"
                  role="listbox"
                >
                  {searching && (
                    <li className="px-3 py-2 text-xs text-[rgb(var(--muted-foreground))]">
                      Searching…
                    </li>
                  )}
                  {!searching &&
                    hits.map((hit) => (
                      <li key={hit.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(hit);
                            setHits([]);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[rgb(var(--muted))]"
                        >
                          <Building2
                            size={14}
                            aria-hidden="true"
                            className="text-[rgb(var(--muted-foreground))]"
                          />
                          <span className="truncate">{hit.name}</span>
                          {hit.verified && (
                            <BadgeCheck
                              size={13}
                              className="ml-auto shrink-0 text-[rgb(var(--brand-600))]"
                              aria-label="Verified"
                            />
                          )}
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
