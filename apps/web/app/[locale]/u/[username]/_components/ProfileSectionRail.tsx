'use client';

import { SectionRail, type SectionRailItem, type SectionRailItemState } from '@sevapremi/ui';
import type { PurposeSectionKey } from '@sevapremi/validators';
import { usePurposeReveal } from './PurposeRevealContext';
import { scrollToIdWhenReady } from './scroll-to-when-ready';

export type ProfileRailSection = {
  id: string;
  label: string;
  state: SectionRailItemState;
  /**
   * Set only for gated purpose sections (PurposeSectionGate) whose 'empty'
   * state means the section isn't mounted in the DOM yet — clicking must
   * reveal it before anything exists to scroll to.
   */
  gatedKey?: PurposeSectionKey;
};

export function ProfileSectionRail({ sections }: { sections: ProfileRailSection[] }) {
  const { reveal } = usePurposeReveal();

  // Every item scrolls via the poll-based helper, not the browser's native
  // anchor jump — some targets (Contribution, streamed behind Suspense; the
  // five gated purpose sections, revealed on demand) don't exist in the DOM
  // yet at click time, so a plain `href="#id"` jump would silently no-op.
  const items: SectionRailItem[] = sections.map(({ id, label, state, gatedKey }) => ({
    id,
    label,
    state,
    onSelect: () => {
      if (state === 'empty' && gatedKey) reveal(gatedKey);
      scrollToIdWhenReady(id);
    },
  }));

  return <SectionRail items={items} />;
}
