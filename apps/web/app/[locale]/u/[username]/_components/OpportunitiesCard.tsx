'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Check, CheckCircle2, EyeOff, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Chip, EmptyStateCoach, SectionHeader, VisibilityToggle } from '@sevapremi/ui';
import { useRouter } from '@/i18n/routing';
import { SEEKING_KINDS, SEEKING_KIND_LABELS, type SeekingKind } from '@sevapremi/validators';
import {
  deleteMemberOpportunity,
  saveMemberOpportunity,
  setMemberOpportunityStatus,
} from '../opportunity-actions';
import type { OpportunityItem } from './OpportunitiesBody';

// Owner lens for the Opportunities section (P4 Slice G, ADR 019): coach card
// when empty, per-item list with edit-in-place otherwise. One item per
// seeking kind, one editor open at a time. Visibility is set inside the
// editor (privacy-first: new asks start hidden). Visitors never see this
// component — the server page renders OpportunitiesBody for them (or nothing).

const TITLE = "Opportunities I'm seeking";
const HEADING_ID = 'opportunities-heading';

const INPUT_CLASS =
  'border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2';
const PILL_BUTTON =
  'border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50';
const DANGER_PILL_BUTTON =
  'border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium text-red-700 disabled:cursor-not-allowed disabled:opacity-50';

type EditorState = { mode: 'new' } | { mode: 'edit'; kind: SeekingKind } | null;

type Props = {
  locale: string;
  /** All of the owner's rows (any status/visibility), in canonical kind order. */
  items: OpportunityItem[];
};

export function OpportunitiesCard({ locale, items }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editor, setEditor] = useState<EditorState>(null);
  const [kind, setKind] = useState<SeekingKind | ''>('');
  const [description, setDescription] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<SeekingKind | null>(null);
  const firstFieldRef = useRef<HTMLSelectElement | HTMLTextAreaElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (editor) firstFieldRef.current?.focus();
  }, [editor]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const usedKinds = new Set(items.map((i) => i.seeking_kind));
  const availableKinds = SEEKING_KINDS.filter((k) => !usedKinds.has(k));

  function openNew(trigger: HTMLButtonElement | null) {
    triggerRef.current = trigger;
    setKind(availableKinds[0] ?? '');
    setDescription('');
    setShow(false);
    setError(null);
    setConfirmingDelete(null);
    setEditor({ mode: 'new' });
  }

  function openEdit(item: OpportunityItem, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setKind(item.seeking_kind);
    setDescription(item.description);
    setShow(item.visibility === 'public');
    setError(null);
    setConfirmingDelete(null);
    setEditor({ mode: 'edit', kind: item.seeking_kind });
  }

  function closeEditor() {
    setEditor(null);
    setError(null);
    triggerRef.current?.focus();
  }

  function handleSave() {
    if (!kind) return;
    startTransition(async () => {
      setError(null);
      const res = await saveMemberOpportunity(locale, {
        seeking_kind: kind,
        description,
        visibility: show ? 'public' : 'private',
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaved(false), 2000);
      closeEditor();
      router.refresh();
    });
  }

  function handleStatusFlip(item: OpportunityItem) {
    const next = item.status === 'active' ? 'fulfilled' : 'active';
    startTransition(async () => {
      setError(null);
      const res = await setMemberOpportunityStatus(locale, {
        seeking_kind: item.seeking_kind,
        status: next,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(target: SeekingKind) {
    startTransition(async () => {
      setError(null);
      const res = await deleteMemberOpportunity(locale, { seeking_kind: target });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setConfirmingDelete(null);
      router.refresh();
    });
  }

  const editorForm = (
    <div
      className="border-border bg-surface-raised space-y-4 rounded-2xl border p-5"
      onKeyDown={(e) => {
        if (e.key === 'Escape') closeEditor();
      }}
    >
      {editor?.mode === 'new' ? (
        <div>
          <label
            htmlFor="opportunity-kind"
            className="text-ink-muted mb-1.5 block text-xs font-medium"
          >
            I&rsquo;m looking for
          </label>
          <select
            id="opportunity-kind"
            ref={(el) => void (firstFieldRef.current = el)}
            value={kind}
            onChange={(e) => setKind(e.target.value as SeekingKind)}
            className={INPUT_CLASS}
          >
            {availableKinds.map((k) => (
              <option key={k} value={k}>
                {SEEKING_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
      ) : (
        kind !== '' && <Chip tone="cta">{SEEKING_KIND_LABELS[kind]}</Chip>
      )}

      <div>
        <label
          htmlFor="opportunity-description"
          className="text-ink-muted mb-1.5 block text-xs font-medium"
        >
          What exactly are you looking for?
        </label>
        <textarea
          id="opportunity-description"
          ref={editor?.mode === 'edit' ? (el) => void (firstFieldRef.current = el) : undefined}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="A line or two — specific enough that the right person recognises themselves."
          className={INPUT_CLASS}
        />
      </div>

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
          disabled={isPending || kind === '' || description.trim() === ''}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={closeEditor} disabled={isPending} className={PILL_BUTTON}>
          <X size={14} aria-hidden="true" /> Cancel
        </button>
      </div>
    </div>
  );

  // Empty + closed → persona-shaped coaching card (owner only).
  if (items.length === 0 && !editor) {
    return (
      <div>
        <SectionHeader title={TITLE} headingId={HEADING_ID} />
        <EmptyStateCoach
          message="Say what you're looking for — a co-founder, a mentor, funding, places to volunteer — so the right members can find you."
          ctaLabel="Add what you're seeking"
          onCtaClick={() => openNew(null)}
          ctaVariant="outline"
        />
      </div>
    );
  }

  return (
    <div>
      <SectionHeader
        title={TITLE}
        headingId={HEADING_ID}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {/* Always-mounted live region so screen readers announce the flash. */}
            <span
              role="status"
              className="text-success flex items-center gap-1 text-sm font-medium"
            >
              {saved && (
                <>
                  <Check size={14} aria-hidden="true" /> Saved
                </>
              )}
            </span>
            {!editor && availableKinds.length > 0 && (
              <button
                type="button"
                onClick={(e) => openNew(e.currentTarget)}
                className={PILL_BUTTON}
              >
                <Plus size={14} aria-hidden="true" /> Add
              </button>
            )}
          </div>
        }
      />

      {items.length > 0 && (
        <ul className="space-y-3">
          {items.map((item) =>
            editor?.mode === 'edit' && editor.kind === item.seeking_kind ? (
              <li key={item.seeking_kind}>{editorForm}</li>
            ) : (
              <li
                key={item.seeking_kind}
                className="bg-surface-raised rounded-2xl px-4 py-3 ring-1 ring-black/5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="cta">{SEEKING_KIND_LABELS[item.seeking_kind]}</Chip>
                  {item.status === 'fulfilled' && (
                    <span className="text-success inline-flex items-center gap-1 text-xs font-medium">
                      <CheckCircle2 size={13} aria-hidden="true" /> Fulfilled
                    </span>
                  )}
                  {item.visibility === 'private' && (
                    <span className="text-ink-muted inline-flex items-center gap-1 text-xs">
                      <EyeOff size={13} aria-hidden="true" /> Hidden — only you can see this
                    </span>
                  )}
                </div>
                <p className="text-ink mt-2 text-sm leading-relaxed">{item.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {confirmingDelete === item.seeking_kind ? (
                    <>
                      <span className="text-ink text-sm font-medium">Remove this ask?</span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.seeking_kind)}
                        disabled={isPending}
                        className={DANGER_PILL_BUTTON}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(null)}
                        disabled={isPending}
                        className={PILL_BUTTON}
                      >
                        Keep
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={(e) => openEdit(item, e.currentTarget)}
                        disabled={isPending || editor !== null}
                        className={PILL_BUTTON}
                      >
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusFlip(item)}
                        disabled={isPending || editor !== null}
                        className={PILL_BUTTON}
                      >
                        {item.status === 'active' ? (
                          <>
                            <CheckCircle2 size={14} aria-hidden="true" /> Mark fulfilled
                          </>
                        ) : (
                          <>
                            <RotateCcw size={14} aria-hidden="true" /> Reopen
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(item.seeking_kind)}
                        disabled={isPending || editor !== null}
                        className={DANGER_PILL_BUTTON}
                      >
                        <Trash2 size={14} aria-hidden="true" /> Remove
                      </button>
                    </>
                  )}
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {editor?.mode === 'new' && <div className="mt-3">{editorForm}</div>}

      {error && !editor && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
