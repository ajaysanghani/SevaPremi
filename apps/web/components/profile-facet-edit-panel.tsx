'use client';

import type { FacetKind } from '@sevapremi/validators';
import { EditPanel } from '@/components/edit-panel';
import { FacetEditorCard } from '@/app/[locale]/dashboard/_components/FacetEditorCard';

export type FacetInitial = {
  status: string;
  headline: string;
  summary_md: string;
  tags: string[];
  data: Record<string, unknown>;
} | null;

// In-page facet editor body (P3.15 Slice 1). Lazy-loaded by the launcher so the
// form + EditPanel JS stays out of the public bundle until an editor opens it.
export function ProfileFacetEditPanel({
  targetProfileId,
  locale,
  facetKind,
  initial,
  onClose,
}: {
  targetProfileId: string;
  locale: string;
  facetKind: FacetKind;
  initial: FacetInitial;
  onClose: () => void;
}) {
  return (
    <EditPanel
      open
      title={facetKind === 'expert' ? 'Edit expert profile' : 'Edit innovator profile'}
      onClose={onClose}
    >
      <FacetEditorCard
        embedded
        targetProfileId={targetProfileId}
        locale={locale}
        facetKind={facetKind}
        initial={initial}
        onSaved={onClose}
      />
    </EditPanel>
  );
}
