'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Hash, Plus, X } from 'lucide-react';
import { DialogPortal, useInertBackground } from '@/components/dialog-shell';
import { Link } from '@/i18n/routing';
import { createTag, type TaxonomyAddResult } from '@/lib/taxonomy/actions';
import { AddTagFormSchema, type AddTagForm } from '@sevapremi/validators';

type Props = {
  triggerClassName?: string;
  triggerLabel?: string;
  /** Pre-fill the label (e.g. from a search query that returned no results). */
  prefillLabel?: string;
  onAdded?: (result: TaxonomyAddResult & { ok: true }) => void;
};

export function AddTagDialog({
  triggerClassName,
  triggerLabel = 'Add a tag',
  prefillLabel,
  onAdded,
}: Props) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<TaxonomyAddResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const firstInputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<AddTagForm>({
    resolver: zodResolver(AddTagFormSchema),
    defaultValues: { label: prefillLabel ?? '' },
  });

  useInertBackground(open);

  useEffect(() => {
    if (open) {
      if (prefillLabel) setValue('label', prefillLabel);
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [open, prefillLabel, setValue]);

  function handleOpen() {
    setResult(null);
    reset({ label: prefillLabel ?? '' });
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
    setResult(null);
    reset();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') handleClose();
  }

  function onSubmit(data: AddTagForm) {
    startTransition(async () => {
      const res = await createTag(data);
      setResult(res);
      if (res.ok) onAdded?.(res);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={
          triggerClassName ??
          'inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-600 px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400'
        }
      >
        <Plus size={15} aria-hidden="true" />
        {triggerLabel}
      </button>

      {open && (
        <DialogPortal>
          <div
            className="fixed inset-0 z-50 bg-black/40"
            aria-hidden="true"
            onClick={handleClose}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-tag-title"
            onKeyDown={onKeyDown}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="add-tag-title"
                className="flex items-center gap-2 text-base font-semibold text-gray-900"
              >
                <Hash size={16} className="text-emerald-700" aria-hidden="true" />
                Add a tag
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={handleClose}
                aria-label="Close dialog"
                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {result?.ok ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-700">
                  <span className="font-semibold text-emerald-700">#{result.label}</span> is now
                  live.
                </p>
                <Link
                  href={result.hubUrl as never}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  onClick={handleClose}
                >
                  View #{result.label}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    reset({ label: '' });
                    setTimeout(() => firstInputRef.current?.focus(), 50);
                  }}
                  className="ml-3 text-sm text-gray-500 underline hover:text-gray-700"
                >
                  Add another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="mb-4">
                  <label
                    htmlFor="tag-label"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Tag name
                  </label>
                  <input
                    id="tag-label"
                    type="text"
                    autoComplete="off"
                    placeholder="e.g. water-quality, youth-jobs…"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-300"
                    aria-describedby={errors.label ? 'tag-label-error' : undefined}
                    {...register('label')}
                    ref={(el) => {
                      register('label').ref(el);
                      (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current =
                        el;
                    }}
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Spaces become hyphens. Special characters are removed.
                  </p>
                  {errors.label && (
                    <p id="tag-label-error" role="alert" className="mt-1 text-xs text-red-600">
                      {errors.label.message}
                    </p>
                  )}
                </div>

                {result && !result.ok && (
                  <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3" role="alert">
                    <p className="text-sm text-amber-800">{result.error}</p>
                    {result.collision && result.existingSlug && (
                      <Link
                        href={`/tags/${result.existingSlug}` as never}
                        className="mt-1 inline-block text-sm font-medium text-emerald-700 underline hover:text-emerald-900"
                        onClick={handleClose}
                      >
                        Follow #{result.existingSlug} instead →
                      </Link>
                    )}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60"
                  >
                    {isPending ? 'Adding…' : 'Add tag'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </DialogPortal>
      )}
    </>
  );
}
