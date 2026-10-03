'use client';

import type { ReactNode } from 'react';
import type { PurposeSectionKey } from '@sevapremi/validators';
import { usePurposeReveal } from './PurposeRevealContext';

/**
 * Wraps one of the progressively-disclosed purpose sections (P4 Slice E/F).
 * A section with content always renders (an owner's already-filled section
 * must never disappear); an empty section renders only once the owner
 * reveals it via the "Add more sections" sheet. Owner-only — the server page
 * never routes visitors through this gate (visitor visibility is resolved
 * server-side by purposeSectionVisibleToVisitors, which already implies
 * non-empty).
 */
export function PurposeSectionGate({
  sectionKey,
  hasContent,
  children,
}: {
  sectionKey: PurposeSectionKey;
  hasContent: boolean;
  children: ReactNode;
}) {
  const { revealed } = usePurposeReveal();
  if (!hasContent && !revealed.has(sectionKey)) return null;
  return (
    <div id={`purpose-section-${sectionKey}`} className="scroll-mt-28">
      {children}
    </div>
  );
}
