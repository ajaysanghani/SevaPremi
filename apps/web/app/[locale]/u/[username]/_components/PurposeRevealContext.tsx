'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { PurposeSectionKey } from '@sevapremi/validators';

// Progressive disclosure for the purpose facet's long-tail sections (P4 Slice
// E/F, UX spec "Progressive disclosure & profile strength"). Slice D's three
// sections (identity, learning, values) always render — they're the "3-4
// seeded coaching cards" new members see. The five Slice E/F sections that
// still have no content stay hidden behind the "Add more sections" sheet
// until the owner explicitly reveals one; a section that already has content
// always renders regardless of reveal state (PurposeSectionGate enforces
// this). Session-only — no persistence, matching the "quiet, no nagging"
// spirit of the spec; a reload starts from the seeded set again.

type PurposeRevealContextValue = {
  revealed: ReadonlySet<PurposeSectionKey>;
  reveal: (key: PurposeSectionKey) => void;
};

const PurposeRevealContext = createContext<PurposeRevealContextValue | null>(null);

export function PurposeRevealProvider({ children }: { children: ReactNode }) {
  const [revealed, setRevealed] = useState<ReadonlySet<PurposeSectionKey>>(() => new Set());

  const reveal = useCallback((key: PurposeSectionKey) => {
    setRevealed((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }, []);

  return (
    <PurposeRevealContext.Provider value={{ revealed, reveal }}>
      {children}
    </PurposeRevealContext.Provider>
  );
}

export function usePurposeReveal(): PurposeRevealContextValue {
  const ctx = useContext(PurposeRevealContext);
  if (!ctx) {
    throw new Error('usePurposeReveal must be used within a PurposeRevealProvider');
  }
  return ctx;
}
