'use client';

import Image from 'next/image';
import { MessageCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from '@/i18n/routing';
import { buttonVariants, cn } from '@sevapremi/ui';
import { WHATSAPP_CONTACT_URL } from '@/lib/constants';
import { NAV_JOIN } from '@/lib/nav/registry';
import { TopNavBar } from './top-nav-bar';
import { useScrollDirection } from '@/lib/hooks/use-scroll-direction';

export function SiteHeader() {
  const scrollDir = useScrollDirection();
  const navHidden = scrollDir === 'down';

  // Toggle data-nav-hidden on <html> so the CSS @media rule (max-width: 1023px)
  // can collapse --header-h to Row 1 only without touching the desktop value.
  useEffect(() => {
    if (navHidden) {
      document.documentElement.setAttribute('data-nav-hidden', '');
    } else {
      document.documentElement.removeAttribute('data-nav-hidden');
    }
  }, [navHidden]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
      <div className="flex h-[3.75rem] items-center gap-2 px-3 lg:h-[4.5rem]">
        <Link href="/" aria-label="SevaPremi home" className="shrink-0">
          <Image
            src="/brand/sevapremi.svg"
            alt="SevaPremi"
            width={381}
            height={100}
            priority
            // 52px on phones, or as tall as fits beside the two buttons
            className="h-[min(52px,calc((100vw-158px)/3.82))] w-auto lg:h-[60px]"
          />
        </Link>

        <div className="hidden flex-1 lg:flex">
          <TopNavBar />
        </div>

        <div className="flex-1 lg:hidden" />

        <a
          href={WHATSAPP_CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp us"
          title="WhatsApp us"
          className="text-brand-800 ring-brand-600/40 hover:bg-brand-50 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1"
        >
          <MessageCircle size={18} aria-hidden="true" />
        </a>
        <Link
          href={NAV_JOIN.href}
          className={cn(
            buttonVariants({ variant: 'solid', tone: 'primary', size: 'sm' }),
            'shrink-0',
          )}
        >
          {NAV_JOIN.label}
        </Link>
      </div>

      {/* Row 2 — nav strip on phones and tablets only. Slides away on scroll-down. */}
      <div
        aria-hidden={navHidden}
        className={cn(
          'overflow-hidden lg:hidden',
          'ease-in-out motion-safe:transition-[max-height] motion-safe:duration-200',
          navHidden ? 'max-h-0' : 'max-h-14',
        )}
      >
        <div className="border-t border-[rgb(var(--border))] px-2 py-1">
          <TopNavBar showIcons />
        </div>
      </div>
    </header>
  );
}
