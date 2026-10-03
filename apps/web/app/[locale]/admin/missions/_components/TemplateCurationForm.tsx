'use client';

import { useTransition, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, ArrowUp, ArrowDown, Star, Plus, Loader2 } from 'lucide-react';
import {
  attachSolutionBlueprint,
  detachSolutionBlueprint,
  reorderSolutionBlueprint,
  setPrimaryTemplate,
} from '../actions';

export type TemplateRow = {
  content_id: string;
  content_slug: string;
  title: string;
  role: string;
  position: number;
};

type Props = {
  missionId: string;
  missionSlug: string;
  templates: TemplateRow[];
  primaryTemplateId: string | null;
};

const ROLE_LABELS: Record<string, string> = {
  anchor: 'Anchor',
  recommended: 'Recommended',
  adopted: 'Adopted',
};

const ROLE_COLORS: Record<string, string> = {
  anchor: 'bg-[rgb(var(--brand-50))] text-[rgb(var(--brand-700))]',
  recommended: 'bg-gray-100 text-gray-600',
  adopted: 'bg-emerald-50 text-emerald-700',
};

export function TemplateCurationForm({ missionId, templates, primaryTemplateId }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [attachSlug, setAttachSlug] = useState('');
  const [attachRole, setAttachRole] = useState<'anchor' | 'recommended' | 'adopted'>('recommended');
  const [attachError, setAttachError] = useState('');

  const sorted = [...templates].sort((a, b) => a.position - b.position);

  function handleDetach(contentId: string) {
    startTransition(async () => {
      const res = await detachSolutionBlueprint({ missionId, contentId });
      if (!res.ok) alert(res.error);
      else router.refresh();
    });
  }

  function handleMoveUp(idx: number) {
    const t = sorted[idx];
    const above = sorted[idx - 1];
    if (!t || !above) return;
    startTransition(async () => {
      // swap positions: move t up (t.position - 1), above down (above.position + 1)
      const [r1, r2] = await Promise.all([
        reorderSolutionBlueprint({ missionId, contentId: t.content_id, position: t.position - 1 }),
        reorderSolutionBlueprint({
          missionId,
          contentId: above.content_id,
          position: above.position + 1,
        }),
      ]);
      if (!r1.ok) alert(r1.error);
      else if (!r2.ok) alert(r2.error);
      else router.refresh();
    });
  }

  function handleMoveDown(idx: number) {
    const t = sorted[idx];
    const below = sorted[idx + 1];
    if (!t || !below) return;
    startTransition(async () => {
      const [r1, r2] = await Promise.all([
        reorderSolutionBlueprint({ missionId, contentId: t.content_id, position: t.position + 1 }),
        reorderSolutionBlueprint({
          missionId,
          contentId: below.content_id,
          position: below.position - 1,
        }),
      ]);
      if (!r1.ok) alert(r1.error);
      else if (!r2.ok) alert(r2.error);
      else router.refresh();
    });
  }

  function handleTogglePrimary(contentId: string) {
    const next = contentId === primaryTemplateId ? undefined : contentId;
    startTransition(async () => {
      const res = await setPrimaryTemplate({ missionId, contentId: next });
      if (!res.ok) alert(res.error);
      else router.refresh();
    });
  }

  async function handleAttach(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAttachError('');
    const slug = attachSlug.trim();
    if (!slug) {
      setAttachError('Enter a solution blueprint slug.');
      return;
    }
    startTransition(async () => {
      const res = await attachSolutionBlueprint({
        missionId,
        contentSlug: slug,
        role: attachRole,
        position: sorted.length,
      });
      if (!res.ok) {
        setAttachError(res.error);
      } else {
        setAttachSlug('');
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* ── Attached templates ── */}
      {sorted.length === 0 ? (
        <p className="text-sm text-[rgb(var(--muted-foreground))]">No templates attached yet.</p>
      ) : (
        <ol className="space-y-2" aria-label="Attached solution blueprints">
          {sorted.map((t, idx) => {
            const isPrimary = t.content_id === primaryTemplateId;
            return (
              <li
                key={t.content_id}
                className="flex items-center gap-3 rounded-lg border border-[rgb(var(--border))] bg-white p-3"
              >
                {/* Position indicator */}
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--muted))] text-[10px] font-semibold text-[rgb(var(--muted-foreground))]"
                  aria-label={`Position ${idx + 1}`}
                >
                  {idx + 1}
                </span>

                {/* Title + badges */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isPrimary && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[rgb(var(--brand-600))] px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Star size={9} aria-hidden="true" />
                        Primary
                      </span>
                    )}
                    <span className="truncate text-sm font-medium text-[rgb(var(--foreground))]">
                      {t.title}
                    </span>
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        ROLE_COLORS[t.role] ?? 'bg-gray-100 text-gray-600',
                      ].join(' ')}
                    >
                      {ROLE_LABELS[t.role] ?? t.role}
                    </span>
                  </div>
                  {t.content_slug && (
                    <p className="mt-0.5 truncate text-[10px] text-[rgb(var(--muted-foreground))]">
                      {t.content_slug}
                    </p>
                  )}
                </div>

                {/* Controls */}
                <div
                  className="flex shrink-0 items-center gap-1"
                  role="group"
                  aria-label="Controls"
                >
                  {/* Move up */}
                  <button
                    type="button"
                    disabled={idx === 0 || isPending}
                    onClick={() => handleMoveUp(idx)}
                    aria-label="Move up"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUp size={12} aria-hidden="true" />
                  </button>

                  {/* Move down */}
                  <button
                    type="button"
                    disabled={idx === sorted.length - 1 || isPending}
                    onClick={() => handleMoveDown(idx)}
                    aria-label="Move down"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowDown size={12} aria-hidden="true" />
                  </button>

                  {/* Set / unset primary */}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleTogglePrimary(t.content_id)}
                    aria-label={isPrimary ? 'Unset as primary' : 'Set as primary'}
                    aria-pressed={isPrimary}
                    className={[
                      'inline-flex h-7 w-7 items-center justify-center rounded border focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50',
                      isPrimary
                        ? 'border-[rgb(var(--brand-400))] bg-[rgb(var(--brand-50))] text-[rgb(var(--brand-600))]'
                        : 'border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]',
                    ].join(' ')}
                  >
                    <Star size={12} aria-hidden="true" />
                  </button>

                  {/* Detach */}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDetach(t.content_id)}
                    aria-label={`Remove ${t.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[rgb(var(--border))] text-red-500 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400 disabled:opacity-50"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* ── Attach form ── */}
      <form
        onSubmit={handleAttach}
        className="rounded-xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-4"
        aria-label="Attach a solution blueprint"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
          Attach a solution blueprint
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={attachSlug}
            onChange={(e) => setAttachSlug(e.target.value)}
            placeholder="solution-template-slug"
            aria-label="Solution blueprint slug"
            className="min-w-0 flex-1 rounded-md border border-[rgb(var(--border))] bg-white px-3 py-2 text-sm placeholder:text-[rgb(var(--muted-foreground))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
          />
          <select
            value={attachRole}
            onChange={(e) => setAttachRole(e.target.value as typeof attachRole)}
            aria-label="Role"
            className="rounded-md border border-[rgb(var(--border))] bg-white px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
          >
            <option value="anchor">Anchor</option>
            <option value="recommended">Recommended</option>
            <option value="adopted">Adopted</option>
          </select>
          <button
            type="submit"
            disabled={isPending || !attachSlug.trim()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus size={14} aria-hidden="true" />
            )}
            Attach
          </button>
        </div>
        {attachError && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {attachError}
          </p>
        )}
        <p className="mt-2 text-[11px] text-[rgb(var(--muted-foreground))]">
          Use the exact slug from the Solution Blueprints library (e.g.{' '}
          <code className="rounded bg-white px-1 py-0.5">clean-water-access-v1</code>).
        </p>
      </form>

      {isPending && (
        <p
          className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted-foreground))]"
          aria-live="polite"
        >
          <Loader2 size={11} className="animate-spin" aria-hidden="true" />
          Saving…
        </p>
      )}
    </div>
  );
}
