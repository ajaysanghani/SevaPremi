'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * id of the shell content root (header + main + footer + bottom bar) in
 * app-shell.tsx. Modal dialogs portal themselves to <body> and mark this
 * subtree `inert` while open, so a screen-reader virtual cursor can't wander
 * into the page behind an `aria-modal` dialog (WCAG aria-modal semantics).
 * `inert` — not `aria-hidden` — because the background holds focusable
 * controls, and `aria-hidden` over focusable content trips axe's
 * `aria-hidden-focus` rule. Keep this id in sync with app-shell.tsx.
 */
export const APP_CONTENT_ROOT_ID = 'app-content-root';

// Ref-count open dialogs so that, if two overlays are ever open at once, the
// first to close doesn't prematurely un-inert the background.
let inertDepth = 0;

function setBackgroundInert(on: boolean) {
  inertDepth = on ? inertDepth + 1 : Math.max(0, inertDepth - 1);
  const el = typeof document === 'undefined' ? null : document.getElementById(APP_CONTENT_ROOT_ID);
  if (!el) return;
  if (inertDepth > 0) el.setAttribute('inert', '');
  else el.removeAttribute('inert');
}

/**
 * Marks the main app content `inert` (removed from the tab order and the AT
 * tree) while `active`. Pair with <DialogPortal>: the dialog itself lives under
 * <body>, outside the inert subtree, so it stays interactive. Ref-counted, so
 * nested/overlapping dialogs are safe.
 */
export function useInertBackground(active: boolean) {
  useEffect(() => {
    if (!active) return;
    setBackgroundInert(true);
    return () => setBackgroundInert(false);
  }, [active]);
}

/**
 * Renders dialog chrome under <document.body> instead of inline, so it sits
 * outside the inert content root. Client-only (returns null until mounted) to
 * avoid SSR/hydration mismatches — dialogs only open from a client interaction
 * anyway, so they are never part of the server-rendered HTML.
 */
export function DialogPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}
