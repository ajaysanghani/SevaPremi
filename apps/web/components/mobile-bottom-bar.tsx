'use client';

import { Link, usePathname } from '@/i18n/routing';
import { BOTTOM_TABS } from '@/lib/nav/registry';
import { NAV_ICONS, isNavActive } from './top-nav-bar';

export function MobileBottomBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgb(var(--border))] bg-[rgb(var(--background))] pb-[max(env(safe-area-inset-bottom),0px)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {BOTTOM_TABS.map((tab) => {
          const Icon = NAV_ICONS[tab.iconKey];
          const active = isNavActive(tab.href, pathname);
          return (
            <li key={tab.id} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={[
                  'relative flex h-14 min-h-[44px] w-full flex-col items-center justify-center gap-1',
                  active
                    ? 'text-brand-700 dark:text-brand-300'
                    : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]',
                ].join(' ')}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none">{tab.label}</span>
                {active && (
                  <span
                    className="bg-brand-700 absolute inset-x-6 top-0 h-0.5 rounded-full"
                    aria-hidden="true"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
