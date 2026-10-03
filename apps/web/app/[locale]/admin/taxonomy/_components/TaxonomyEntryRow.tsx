'use client';

import { useState, useTransition } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import {
  adminEditTag,
  adminMergeTag,
  adminEditCategory,
  adminEditLocality,
  adminDeleteTaxonomy,
} from '../actions';

export type TaxonomyEntry = {
  kind: 'tag' | 'category' | 'locality';
  id: string;
  label: string;
  slug: string;
  parentLabel: string | null;
  createdByUsername: string | null;
  createdAt: string;
  // tag-specific
  status?: string | null;
  replacesWith?: string | null;
  // locality-specific
  layer?: string | null;
};

const KIND_PILL: Record<TaxonomyEntry['kind'], string> = {
  tag: 'bg-purple-100 text-purple-800',
  category: 'bg-blue-100 text-blue-800',
  locality: 'bg-emerald-100 text-emerald-800',
};

type Props = {
  entry: TaxonomyEntry;
  onDeleted: (id: string) => void;
};

export function TaxonomyEntryRow({ entry, onDeleted }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit fields
  const [editLabel, setEditLabel] = useState(entry.label);
  const [editSlug, setEditSlug] = useState(entry.slug);
  const [mergeTarget, setMergeTarget] = useState('');

  if (deleted) return null;

  const date = new Date(entry.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  function handleEdit() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      let res;
      if (entry.kind === 'tag') {
        res = await adminEditTag({ id: entry.id, canonicalTag: editSlug });
      } else if (entry.kind === 'category') {
        res = await adminEditCategory({ id: entry.id, label: editLabel, slug: editSlug });
      } else {
        res = await adminEditLocality({ id: entry.id, name: editLabel, slug: editSlug });
      }
      if (res.ok) {
        setSuccess('Saved.');
      } else {
        setError(res.error);
      }
    });
  }

  function handleMerge() {
    if (!mergeTarget.trim()) return;
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await adminMergeTag({ id: entry.id, replacesWith: mergeTarget.trim() });
      if (res.ok) {
        setSuccess(`Merged → #${mergeTarget.trim()}.`);
      } else {
        setError(res.error);
      }
    });
  }

  function handleDelete() {
    if (!confirm(`Delete this ${entry.kind}? This cannot be undone.`)) return;
    setError(null);
    startTransition(async () => {
      const res = await adminDeleteTaxonomy({ kind: entry.kind, id: entry.id });
      if (res.ok) {
        setDeleted(true);
        onDeleted(entry.id);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <li className="divide-y divide-[rgb(var(--border))]">
      {/* Row header */}
      <div className="flex items-start gap-3 py-3">
        <span
          className={`mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${KIND_PILL[entry.kind]}`}
        >
          {entry.kind}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[rgb(var(--foreground))]">
            {entry.kind === 'tag' ? `#${entry.label}` : entry.label}
          </p>
          <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
            {entry.parentLabel && <span className="mr-1.5">under {entry.parentLabel} ·</span>}
            {entry.createdByUsername ? `by @${entry.createdByUsername}` : 'anonymous'} · {date}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            aria-label={`Delete ${entry.kind}`}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse edit panel' : 'Expand edit panel'}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]"
          >
            {expanded ? (
              <ChevronUp size={14} aria-hidden="true" />
            ) : (
              <ChevronDown size={14} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Inline edit panel */}
      {expanded && (
        <div className="space-y-3 py-3 pl-1 pr-1">
          {/* Label / name field (not for tags where canonical_tag is the display) */}
          {entry.kind !== 'tag' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
                Label
              </label>
              <input
                type="text"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[rgb(var(--muted-foreground))]">
              {entry.kind === 'tag' ? 'Canonical tag (slug)' : 'Slug'}
            </label>
            <input
              type="text"
              value={editSlug}
              onChange={(e) => setEditSlug(e.target.value)}
              className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 font-mono text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleEdit}
            disabled={isPending}
            className="inline-flex min-h-[36px] items-center rounded-lg bg-[rgb(var(--foreground))] px-4 py-2 text-xs font-semibold text-[rgb(var(--background))] hover:opacity-80 disabled:opacity-60"
          >
            {isPending ? 'Saving…' : 'Save changes'}
          </button>

          {/* Merge (tags only) */}
          {entry.kind === 'tag' && (
            <div className="rounded-xl border border-[rgb(var(--border))] p-3">
              <p className="mb-2 text-xs font-medium text-[rgb(var(--muted-foreground))]">
                Merge into existing tag
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mergeTarget}
                  onChange={(e) => setMergeTarget(e.target.value)}
                  placeholder="target-tag-slug"
                  className="flex-1 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleMerge}
                  disabled={isPending || !mergeTarget.trim()}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-[rgb(var(--border))] px-3 py-2 text-xs font-medium hover:bg-[rgb(var(--muted))] disabled:opacity-50"
                >
                  Merge
                </button>
              </div>
              <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                Sets replaces_with + marks as deprecated.
              </p>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-xs text-emerald-700" role="status">
              {success}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
