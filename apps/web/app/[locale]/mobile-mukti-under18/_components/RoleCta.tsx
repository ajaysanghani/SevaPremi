'use client';

import type { MouseEvent, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { useRole } from './RoleContext';
import { useCtaClicked } from './analytics';

/** Scrolls to the on-screen copy of `id`, focusing it for keyboard users. */
export function scrollToId(id: string, e?: MouseEvent<HTMLAnchorElement>): void {
  if (typeof document === 'undefined') return;
  // Prefer the on-screen element: streaming SSR can leave a hidden duplicate-id
  // template that getElementById resolves first.
  let target: HTMLElement | null = null;
  document.querySelectorAll(`[id="${id}"]`).forEach((el) => {
    if (!target && (el as HTMLElement).offsetParent !== null) target = el as HTMLElement;
  });
  if (!target) target = document.getElementById(id);
  if (!target) return;
  e?.preventDefault();
  const el: HTMLElement = target;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/**
 * The primary call to action. Its label is whatever the chosen role would say
 * — a teacher is invited to bring the workshop to a school, a village leader to
 * host one — and it lands on the compose block.
 */
export function RoleCta({
  locale,
  position,
  className,
  children,
}: {
  locale: string;
  position: string;
  className?: string;
  children?: ReactNode;
}) {
  const { role, copy } = useRole();
  const ctaClicked = useCtaClicked(locale);

  return (
    <a
      href="#join"
      onClick={(e) => {
        ctaClicked('join_workshop', role, position);
        scrollToId('join', e);
      }}
      className={cn(
        buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' }),
        'print:hidden',
        className,
      )}
    >
      {children ?? copy.primaryCta}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

/** The quieter twin: an external link (WhatsApp community) that records a click. */
export function TrackedExternalCta({
  locale,
  href,
  ctaId,
  position,
  className,
  children,
}: {
  locale: string;
  href: string;
  ctaId: string;
  position: string;
  className?: string;
  children: ReactNode;
}) {
  const { role } = useRole();
  const ctaClicked = useCtaClicked(locale);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => ctaClicked(ctaId, role, position)}
      className={cn(className, 'print:hidden')}
    >
      {children}
    </a>
  );
}
