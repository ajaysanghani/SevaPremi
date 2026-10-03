'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Pencil } from 'lucide-react';
import type { FacetKind } from '@sevapremi/validators';
import type { FacetInitial } from '@/components/profile-facet-edit-panel';

// The panel (EditPanel + facet form) loads only on first open — keeps editor JS
// out of the bundle for the common (non-editing) render.
const ProfileFacetEditPanel = dynamic(
  () => import('@/components/profile-facet-edit-panel').then((m) => m.ProfileFacetEditPanel),
  { ssr: false },
);

export function ProfileFacetEditLauncher({
  targetProfileId,
  locale,
  facetKind,
  initial,
}: {
  targetProfileId: string;
  locale: string;
  facetKind: FacetKind;
  initial: FacetInitial;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Edit
      </button>
      {open && (
        <ProfileFacetEditPanel
          targetProfileId={targetProfileId}
          locale={locale}
          facetKind={facetKind}
          initial={initial}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
