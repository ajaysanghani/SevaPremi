'use client';

import { createContext, type ReactNode } from 'react';

type HelpContextValue = { open: (slug: string) => void };

const HelpContext = createContext<HelpContextValue>({ open: () => {} });

export function HelpProvider({
  children,
  onOpen,
}: {
  children: ReactNode;
  onOpen: (slug: string) => void;
}) {
  return <HelpContext.Provider value={{ open: onOpen }}>{children}</HelpContext.Provider>;
}

// Help anchors are disabled for the pilot — the term renders as plain text.
// Restore the `?` trigger button (git history) once the help system is back.
export function HelpAnchor({ children }: { slug: string; children: ReactNode }) {
  return <>{children}</>;
}
