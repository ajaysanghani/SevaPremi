'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { kidsZeroMobilePhone as c } from '../content';
import { useRole } from './RoleContext';
import { useCtaClicked } from './analytics';
import { scrollToId } from './RoleCta';

/** Ids that, once on screen, make the bar redundant — so it gets out of the way. */
const YIELD_TO = ['join', 'suggest', 'kzmp-footer'];

/**
 * The action bar that follows the reader down the page: a role-shaped primary
 * CTA and the WhatsApp community beside it.
 *
 * On mobile it sits above the app's own bottom nav; on desktop it is a compact
 * pill. It hides itself whenever a compose block or the page's footer strip is
 * on screen, so it never covers what it is pointing at.
 */
export function StickyBar({ locale }: { locale: string }) {
  const { role, copy } = useRole();
  const ctaClicked = useCtaClicked(locale);
  const [scrolled, setScrolled] = useState(false);
  const [yielding, setYielding] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 560);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const targets = YIELD_TO.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (targets.length === 0) return;

    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        setYielding(onScreen.size > 0);
      },
      { rootMargin: '0px 0px -25% 0px' },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const visible = scrolled && !yielding;

  return (
    <div
      role="region"
      aria-label="Smart Human actions"
      aria-hidden={!visible}
      className={cn(
        'fixed inset-x-0 bottom-14 z-30 md:bottom-0 print:hidden',
        'bg-surface/95 border-border border-t backdrop-blur',
        'motion-safe:transition-opacity motion-safe:duration-200',
        visible ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:justify-between sm:gap-4 sm:py-3">
        <p className="text-ink hidden text-sm font-semibold lg:block">{c.hero.promise}</p>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <a
            href="#join"
            tabIndex={visible ? undefined : -1}
            onClick={(e) => {
              ctaClicked('join_workshop', role, 'sticky');
              scrollToId('join', e);
            }}
            className={cn(
              buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'md' }),
              'flex-1 sm:flex-none',
            )}
          >
            {copy.stickyCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          {/* Icon-only on a phone — the bar must not eat a third of the screen. */}
          <a
            href={c.getInvolved.community.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={visible ? undefined : -1}
            aria-label={c.hero.secondaryCta}
            onClick={() => ctaClicked('whatsapp_community', role, 'sticky')}
            className={cn(
              buttonVariants({ variant: 'outline', tone: 'indigo', size: 'md' }),
              'min-w-[44px] shrink-0 px-3 sm:px-6',
            )}
          >
            <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">{c.hero.secondaryCta}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
