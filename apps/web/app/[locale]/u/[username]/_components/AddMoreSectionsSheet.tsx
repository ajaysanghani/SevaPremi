'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { PurposeSectionKey } from '@sevapremi/validators';
import { DialogPortal, useInertBackground } from '@/components/dialog-shell';
import { usePurposeReveal } from './PurposeRevealContext';
import { scrollToIdWhenReady } from './scroll-to-when-ready';

export type AddMoreSectionOption = {
  key: PurposeSectionKey;
  title: string;
  description: string;
  hasContent: boolean;
};

// The page-bottom "Add more sections" affordance from the UX spec: lists the
// purpose sections still hidden behind PurposeSectionGate (empty + not yet
// revealed) with a one-line description; picking one reveals its coach card
// and scrolls it into view. Owner-only. Once every section is filled or
// revealed, the trigger hides itself — nothing left to add.
export function AddMoreSectionsSheet({ options }: { options: AddMoreSectionOption[] }) {
  const { revealed, reveal } = usePurposeReveal();
  const [open, setOpen] = useState(false);

  useInertBackground(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const remaining = options.filter((o) => !o.hasContent && !revealed.has(o.key));
  if (remaining.length === 0) return null;

  function handlePick(key: PurposeSectionKey) {
    reveal(key);
    setOpen(false);
    // The gated section mounts on next render — poll rather than guess a
    // fixed delay (see scroll-to-when-ready.ts).
    scrollToIdWhenReady(`purpose-section-${key}`);
  }

  return (
    <>
      <div className="flex justify-center py-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-dashed px-5 py-2.5 text-sm font-medium"
        >
          <Plus size={15} aria-hidden="true" /> Add more sections ({remaining.length})
        </button>
      </div>

      {open && (
        <DialogPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add more sections"
            className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/50"
            />
            <div className="bg-surface relative max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-2xl pb-[max(env(safe-area-inset-bottom),1rem)] shadow-2xl sm:rounded-2xl">
              <div className="border-border bg-surface sticky top-0 flex items-center justify-between border-b px-4 py-3">
                <h2 className="text-ink text-base font-semibold">Add more sections</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="text-ink-muted hover:bg-surface-sunken inline-flex h-9 w-9 items-center justify-center rounded-full"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <ul className="space-y-2 px-4 py-4">
                {remaining.map((option) => (
                  <li key={option.key}>
                    <button
                      type="button"
                      onClick={() => handlePick(option.key)}
                      className="border-border hover:bg-surface-sunken block min-h-[44px] w-full rounded-xl border px-4 py-3 text-left"
                    >
                      <p className="text-ink text-sm font-semibold">{option.title}</p>
                      <p className="text-ink-muted mt-0.5 text-xs">{option.description}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </DialogPortal>
      )}
    </>
  );
}
