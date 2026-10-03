'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Check, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { EmptyStateCoach, SectionHeader, VisibilityToggle } from '@sevapremi/ui';
import { useRouter } from '@/i18n/routing';
import { savePurposeSection, setPurposeSectionVisibility } from '../purpose-actions';
import { PurposeInspirationsBody, type InspirationPerson } from './PurposeInspirationsBody';
import type { PurposeInspirationsConfig } from './purpose-config';

// Owner lens for "People who inspire me" (P4 Slice E) — same coach/read/edit
// states as PurposeSectionCard, but the editor manages a repeatable list of
// {name, category, note} rows (max 20) instead of flat scalar/list fields.

const INPUT_CLASS =
  'border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2';

const MAX_PEOPLE = 20;

type Props = {
  locale: string;
  config: PurposeInspirationsConfig;
  initialData: Record<string, unknown>;
  initialShow: boolean;
  hasContent: boolean;
};

function toRows(initialData: Record<string, unknown>): InspirationPerson[] {
  const raw = initialData.people;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null)
    .map((p) => ({
      name: typeof p.name === 'string' ? p.name : '',
      category: typeof p.category === 'string' ? p.category : '',
      note: typeof p.note === 'string' ? p.note : '',
    }));
}

function rowsEqual(a: InspirationPerson[], b: InspirationPerson[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (row, i) =>
      row.name === b[i]?.name && row.category === b[i]?.category && row.note === b[i]?.note,
  );
}

export function PurposeInspirationsCard({
  locale,
  config,
  initialData,
  initialShow,
  hasContent,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<InspirationPerson[]>(() => toRows(initialData));
  const [show, setShow] = useState(initialShow);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const editButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) firstFieldRef.current?.focus();
  }, [open]);

  const initialRows = toRows(initialData);
  const dirty = !rowsEqual(rows, initialRows);

  function buildSectionData(): Record<string, unknown> {
    const people = rows
      .map((row) => ({
        name: row.name.trim(),
        category: row.category?.trim() || undefined,
        note: row.note?.trim() || undefined,
      }))
      .filter((row) => row.name.length > 0);
    return people.length > 0 ? { people } : {};
  }

  function closeEditor() {
    setOpen(false);
    setError(null);
    editButtonRef.current?.focus();
  }

  function handleCancel() {
    setRows(toRows(initialData));
    setShow(initialShow);
    closeEditor();
  }

  function handleSave() {
    startTransition(async () => {
      setError(null);
      const res = await savePurposeSection(locale, {
        section: config.key,
        data: buildSectionData(),
        show_on_profile: show,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      closeEditor();
      router.refresh();
    });
  }

  function handleToggle(next: boolean) {
    setShow(next);
    startTransition(async () => {
      setError(null);
      const res = await setPurposeSectionVisibility(locale, {
        section: config.key,
        show_on_profile: next,
      });
      if (!res.ok) {
        setShow(!next);
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function updateRow(i: number, patch: Partial<InspirationPerson>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setRows((r) => (r.length >= MAX_PEOPLE ? r : [...r, { name: '', category: '', note: '' }]));
  }

  function removeRow(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i));
  }

  const displayPeople = initialRows.filter((p) => p.name.trim().length > 0);

  // Empty + closed → persona-shaped coaching card, owner only (visitors never
  // reach this component for an empty section).
  if (!hasContent && !open) {
    return (
      <div>
        <SectionHeader title={config.title} headingId={config.headingId} />
        <EmptyStateCoach
          message={config.coachMessage}
          ctaLabel={config.coachCta}
          onCtaClick={() => setOpen(true)}
          ctaVariant="outline"
        />
      </div>
    );
  }

  if (!open) {
    return (
      <div>
        <SectionHeader
          title={config.title}
          headingId={config.headingId}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {saved && (
                <span
                  role="status"
                  className="text-success flex items-center gap-1 text-sm font-medium"
                >
                  <Check size={14} aria-hidden="true" /> Saved
                </span>
              )}
              <VisibilityToggle checked={show} onChange={handleToggle} disabled={isPending} />
              <button
                ref={editButtonRef}
                type="button"
                onClick={() => setOpen(true)}
                className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium"
              >
                <Pencil size={14} aria-hidden="true" /> Edit
              </button>
            </div>
          }
        />
        {!show && (
          <p className="text-ink-muted border-border bg-surface-sunken mb-4 flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs">
            <EyeOff size={13} aria-hidden="true" /> Hidden — only you can see this section.
          </p>
        )}
        <div className={show ? undefined : 'opacity-60'}>
          <PurposeInspirationsBody people={displayPeople} />
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="border-border bg-surface-raised space-y-4 rounded-2xl border p-5"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleCancel();
      }}
    >
      <SectionHeader title={config.title} headingId={config.headingId} className="mb-0" />

      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="border-border space-y-2 rounded-lg border border-dashed p-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <label
                  htmlFor={`purpose-inspirations-name-${i}`}
                  className="text-ink-muted block text-xs font-medium"
                >
                  Name
                </label>
                <input
                  id={`purpose-inspirations-name-${i}`}
                  ref={i === 0 ? firstFieldRef : undefined}
                  type="text"
                  value={row.name}
                  onChange={(e) => updateRow(i, { name: e.target.value })}
                  maxLength={200}
                  placeholder="Who inspires you?"
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(i)}
                aria-label={`Remove ${row.name || 'this person'}`}
                className="text-ink-muted hover:bg-surface-sunken hover:text-ink mt-6 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
            <div>
              <label
                htmlFor={`purpose-inspirations-category-${i}`}
                className="text-ink-muted mb-1.5 block text-xs font-medium"
              >
                Category
              </label>
              <input
                id={`purpose-inspirations-category-${i}`}
                type="text"
                value={row.category ?? ''}
                onChange={(e) => updateRow(i, { category: e.target.value })}
                maxLength={200}
                placeholder="Environmentalist, family, leader…"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={`purpose-inspirations-note-${i}`}
                className="text-ink-muted mb-1.5 block text-xs font-medium"
              >
                Note
              </label>
              <textarea
                id={`purpose-inspirations-note-${i}`}
                value={row.note ?? ''}
                onChange={(e) => updateRow(i, { note: e.target.value })}
                maxLength={200}
                rows={2}
                placeholder="Why they inspire you"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        ))}
      </div>

      {rows.length < MAX_PEOPLE && (
        <button
          type="button"
          onClick={addRow}
          className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-dashed px-4 py-2 text-sm font-medium"
        >
          <Plus size={14} aria-hidden="true" /> Add another person
        </button>
      )}

      <VisibilityToggle checked={show} onChange={setShow} disabled={isPending} />

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || (!dirty && show === initialShow)}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={isPending}
          className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm"
        >
          <X size={14} aria-hidden="true" /> Cancel
        </button>
      </div>
    </div>
  );
}
