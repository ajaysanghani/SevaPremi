'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Check, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Chip, EmptyStateCoach, SectionHeader, VisibilityToggle } from '@sevapremi/ui';
import { useRouter } from '@/i18n/routing';
import {
  MAX_PORTFOLIO_ITEMS,
  PORTFOLIO_KINDS,
  PORTFOLIO_KIND_LABELS,
  type PortfolioKind,
} from '@sevapremi/validators';
import { deletePortfolioItem, savePortfolioItem } from '../portfolio-actions';
import { formatHappenedOn, type PortfolioItem } from './PortfolioBody';

// Owner lens for the Portfolio section (P4 Slice H, ADR 020): coach card when
// empty, per-item list with edit-in-place otherwise. Many items per kind
// (rows addressed by id), one editor open at a time, Add gated at the 20-item
// cap the DB trigger backstops. Visibility is set inside the editor
// (privacy-first: new items start hidden). Visitors never see this component —
// the server page renders PortfolioBody for them (or nothing).

const TITLE = 'Portfolio';
const HEADING_ID = 'portfolio-heading';

const INPUT_CLASS =
  'border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2';
const LABEL_CLASS = 'text-ink-muted mb-1.5 block text-xs font-medium';
const PILL_BUTTON =
  'border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50';
const DANGER_PILL_BUTTON =
  'border-border hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium text-red-700 disabled:cursor-not-allowed disabled:opacity-50';

type EditorState = { mode: 'new' } | { mode: 'edit'; id: string } | null;

type Props = {
  locale: string;
  /** All of the owner's rows (any visibility), newest first from the server. */
  items: PortfolioItem[];
};

export function PortfolioCard({ locale, items }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editor, setEditor] = useState<EditorState>(null);
  const [kind, setKind] = useState<PortfolioKind>('project');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [happenedOn, setHappenedOn] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLSelectElement | HTMLInputElement | null>(null);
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

  const atCap = items.length >= MAX_PORTFOLIO_ITEMS;

  function openNew(trigger: HTMLButtonElement | null) {
    triggerRef.current = trigger;
    setKind('project');
    setTitle('');
    setDescription('');
    setUrl('');
    setHappenedOn('');
    setShow(false);
    setError(null);
    setConfirmingDelete(null);
    setEditor({ mode: 'new' });
  }

  function openEdit(item: PortfolioItem, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setKind(item.kind);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setUrl(item.url ?? '');
    setHappenedOn(item.happened_on ?? '');
    setShow(item.visibility === 'public');
    setError(null);
    setConfirmingDelete(null);
    setEditor({ mode: 'edit', id: item.id });
  }

  function closeEditor() {
    setEditor(null);
    setError(null);
    triggerRef.current?.focus();
  }

  function handleSave() {
    const current = editor;
    if (!current) return;
    startTransition(async () => {
      setError(null);
      const res = await savePortfolioItem(locale, {
        ...(current.mode === 'edit' ? { id: current.id } : {}),
        kind,
        title,
        description: description.trim() === '' ? undefined : description,
        url: url.trim() === '' ? undefined : url,
        happened_on: happenedOn === '' ? undefined : happenedOn,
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

  function handleDelete(id: string) {
    startTransition(async () => {
      setError(null);
      const res = await deletePortfolioItem(locale, { id });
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
      <div>
        <label htmlFor="portfolio-kind" className={LABEL_CLASS}>
          This is a…
        </label>
        <select
          id="portfolio-kind"
          ref={editor?.mode === 'new' ? (el) => void (firstFieldRef.current = el) : undefined}
          value={kind}
          onChange={(e) => setKind(e.target.value as PortfolioKind)}
          className={INPUT_CLASS}
        >
          {PORTFOLIO_KINDS.map((k) => (
            <option key={k} value={k}>
              {PORTFOLIO_KIND_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="portfolio-title" className={LABEL_CLASS}>
          Title
        </label>
        <input
          id="portfolio-title"
          ref={editor?.mode === 'edit' ? (el) => void (firstFieldRef.current = el) : undefined}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          placeholder="What is it called?"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="portfolio-description" className={LABEL_CLASS}>
          Description <span className="font-normal">(optional)</span>
        </label>
        <textarea
          id="portfolio-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="A line or two on what it is and the part you played."
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="portfolio-url" className={LABEL_CLASS}>
            Link <span className="font-normal">(optional)</span>
          </label>
          <input
            id="portfolio-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            maxLength={500}
            placeholder="https://…"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="portfolio-happened-on" className={LABEL_CLASS}>
            When <span className="font-normal">(optional)</span>
          </label>
          <input
            id="portfolio-happened-on"
            type="date"
            value={happenedOn}
            onChange={(e) => setHappenedOn(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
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
          disabled={isPending || title.trim() === ''}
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
          message="Show your work — projects, articles, talks, awards — so others can see what you've already built, not just what you say."
          ctaLabel="Add your first item"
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
            {!editor && !atCap && (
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
            editor?.mode === 'edit' && editor.id === item.id ? (
              <li key={item.id}>{editorForm}</li>
            ) : (
              <li
                key={item.id}
                className="bg-surface-raised rounded-2xl px-4 py-3 ring-1 ring-black/5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="cta">{PORTFOLIO_KIND_LABELS[item.kind]}</Chip>
                  {item.happened_on && (
                    <span className="text-ink-muted text-xs">
                      {formatHappenedOn(item.happened_on)}
                    </span>
                  )}
                  {item.visibility === 'private' && (
                    <span className="text-ink-muted inline-flex items-center gap-1 text-xs">
                      <EyeOff size={13} aria-hidden="true" /> Hidden — only you can see this
                    </span>
                  )}
                </div>
                <p className="text-ink mt-2 text-sm font-semibold leading-snug">{item.title}</p>
                {item.description && (
                  <p className="text-ink mt-1 text-sm leading-relaxed">{item.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {confirmingDelete === item.id ? (
                    <>
                      <span className="text-ink text-sm font-medium">Remove this item?</span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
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
                        onClick={() => setConfirmingDelete(item.id)}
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
