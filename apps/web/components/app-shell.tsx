'use client';

import type { ReactNode } from 'react';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { MobileBottomBar } from './mobile-bottom-bar';
import { ThemeProvider } from './theme-provider';
import { APP_CONTENT_ROOT_ID } from './dialog-shell';
import { usePathname } from '@/i18n/routing';

/**
 * The ecosystem bands are server-rendered in the locale layout (the package config is server-only).
 * Both are passed because only this client shell knows the path: /ecosystem already shows the
 * tagline, so it gets the condensed band.
 */
export function AppShell({
  children,
  ecosystemBand,
  ecosystemBandCondensed,
}: {
  children: ReactNode;
  ecosystemBand: ReactNode;
  ecosystemBandCondensed: ReactNode;
}) {
  const pathname = usePathname();
  const band = pathname === '/ecosystem' ? ecosystemBandCondensed : ecosystemBand;

  return (
    <ThemeProvider>
      <div id={APP_CONTENT_ROOT_ID} className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="focus:ring-brand-700 sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-none focus:ring-2"
        >
          Skip to content
        </a>

        <SiteHeader />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex flex-1 flex-col pb-14 pt-[var(--header-h)] motion-safe:transition-[padding-top] motion-safe:duration-200 md:pb-0"
        >
          <div className="mx-auto flex w-full max-w-[1536px] flex-1 flex-col">
            <div className="flex-1">{children}</div>
            <SiteFooter ecosystemBand={band} />
          </div>
        </main>

        <MobileBottomBar />
      </div>
    </ThemeProvider>
  );
}
