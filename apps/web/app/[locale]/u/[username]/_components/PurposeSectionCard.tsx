'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Check, EyeOff, Pencil, X } from 'lucide-react';
import { EmptyStateCoach, SectionHeader, VisibilityToggle } from '@sevapremi/ui';
import { useRouter } from '@/i18n/routing';
import { savePurposeSection, setPurposeSectionVisibility } from '../purpose-actions';
import { PurposeSectionBody } from './PurposeSectionBody';
import type { PurposeSectionConfig } from './purpose-config';

// Owner lens for one purpose section (P4 Slice D): coach card when empty,
// read view + Edit + "Show on profile" switch when filled, edit-in-place form
// when open. Visitors never see this component — the server page renders
// PurposeSectionBody directly for them (or nothing).

const INPUT_CLASS =
  'border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2';

type Props = {
  locale: string;
  config: PurposeSectionConfig;
  /** The section sub-object as stored (already schema-parsed server-side). */
  initialData: Record<string, unknown>;
  initialShow: boolean;
  hasContent: boolean;
};

function toFormValues(config: PurposeSectionConfig, data: Record<string, unknown>) {
  const out: Record<string, string> = {};
  for (const field of config.fields) {
    const v = data[field.key];
    if (field.kind === 'list') {
      out[field.key] = Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(', ') : '';
    } else {
      out[field.key] = typeof v === 'string' ? v : '';
    }
  }
  return out;
}

export function PurposeSectionCard({
  locale,
  config,
  initialData,
  initialShow,
  hasContent,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() =>
    toFormValues(config, initialData),
  );
  const [show, setShow] = useState(initialShow);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const firstFieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const editButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) firstFieldRef.current?.focus();
  }, [open]);

  const initialValues = toFormValues(config, initialData);
  const dirty = config.fields.some((f) => (values[f.key] ?? '') !== (initialValues[f.key] ?? ''));

  function buildSectionData(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const field of config.fields) {
      const raw = (values[field.key] ?? '').trim();
      if (!raw) continue;
      if (field.kind === 'list') {
        const items = [
          ...new Set(
            raw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ];
        if (items.length > 0) out[field.key] = items;
      } else {
        out[field.key] = raw;
      }
    }
    return out;
  }

  function closeEditor() {
    setOpen(false);
    setError(null);
    editButtonRef.current?.focus();
  }

  function handleCancel() {
    setValues(toFormValues(config, initialData));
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

  // Empty + closed → persona-shaped coaching card, owner only (visitors never
  // reach this component for an empty section). The card owns the section
  // header in every state so the heading id exists exactly once.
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
          <PurposeSectionBody fields={config.fields} data={initialData} />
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

      {config.fields.map((field, i) => {
        const id = `purpose-${config.key}-${field.key}`;
        const isFirst = i === 0;
        return (
          <div key={field.key}>
            <label htmlFor={id} className="text-ink-muted mb-1.5 block text-xs font-medium">
              {field.label}
              {field.kind === 'list' && (
                <span className="font-normal"> (comma-separated, up to 20)</span>
              )}
            </label>
            {field.kind === 'textarea' ? (
              <textarea
                id={id}
                ref={isFirst ? (el) => void (firstFieldRef.current = el) : undefined}
                value={values[field.key] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                maxLength={field.maxLength}
                rows={4}
                placeholder={field.placeholder}
                className={INPUT_CLASS}
              />
            ) : (
              <input
                id={id}
                ref={isFirst ? (el) => void (firstFieldRef.current = el) : undefined}
                type="text"
                value={values[field.key] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                maxLength={field.kind === 'text' ? field.maxLength : undefined}
                placeholder={field.placeholder}
                className={INPUT_CLASS}
              />
            )}
          </div>
        );
      })}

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
