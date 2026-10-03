'use client';

import { Suspense, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { MobileBottomBar } from './mobile-bottom-bar';
import { HelpProvider } from '@sevapremi/ui';
import { HelpDrawer } from './help-drawer';
import { ThemeProvider } from './theme-provider';
import { APP_CONTENT_ROOT_ID } from './dialog-shell';

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  function handleHelpOpen(slug: string) {
    const params = new URLSearchParams(window.location.search);
    params.set('help', slug);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <ThemeProvider>
      <HelpProvider onOpen={handleHelpOpen}>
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
              <SiteFooter />
            </div>
          </main>

          <MobileBottomBar />

          <Suspense>
            <HelpDrawer />
          </Suspense>
        </div>
      </HelpProvider>
    </ThemeProvider>
  );
}
