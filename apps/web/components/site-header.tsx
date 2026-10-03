'use client';

import Image from 'next/image';
import { MessageCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from '@/i18n/routing';
import { cn } from '@sevapremi/ui';
import { WHATSAPP_CONTACT_URL } from '@/lib/constants';
import { TopNavBar } from './top-nav-bar';
import { useScrollDirection } from '@/lib/hooks/use-scroll-direction';

export function SiteHeader() {
  const scrollDir = useScrollDirection();
  const navHidden = scrollDir === 'down';

  // Toggle data-nav-hidden on <html> so the CSS @media rule (max-width: 767px)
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
      <div className="flex h-12 items-center gap-2 px-3 md:h-14">
        <Link href="/" aria-label="SevaPremi home" className="shrink-0">
          <Image
            src="/brand/sevapremi-logo.png"
            alt="SevaPremi"
            width={400}
            height={100}
            priority
            className="h-8 w-auto md:h-9"
          />
        </Link>

        <div className="hidden flex-1 md:flex">
          <TopNavBar />
        </div>

        <div className="flex-1 md:hidden" />

        <a
          href={WHATSAPP_CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white"
        >
          <MessageCircle size={16} aria-hidden="true" />
          WhatsApp us
        </a>
      </div>

      {/* Row 2 — nav strip on mobile only. Slides away on scroll-down. */}
      <div
        aria-hidden={navHidden}
        className={cn(
          'overflow-hidden md:hidden',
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
