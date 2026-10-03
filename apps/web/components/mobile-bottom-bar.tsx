'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Home, Search, Plus, Settings, User as UserIcon, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { User } from '@supabase/supabase-js';
import { Link, usePathname } from '@/i18n/routing';
import { BOTTOM_TABS, type BottomTabId, type IconKey } from '@/lib/nav/registry';
import { createClient } from '@/lib/supabase/client';
import { SearchOverlay } from './search-overlay';
import { SettingsSheet } from './settings-sheet';
import { ProfileSheet } from './profile-sheet';

const ICON_MAP: Partial<Record<IconKey, LucideIcon>> = {
  home: Home,
  search: Search,
  plus: Plus,
  settings: Settings,
  user: UserIcon,
};

function tabIsActive(href: string | undefined, pathname: string): boolean {
  if (!href) return false;
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

function initials(user: User): string {
  const name = (user.user_metadata?.username as string | undefined) ?? user.email ?? '?';
  return name.slice(0, 2).toUpperCase();
}

export function MobileBottomBar() {
  const t = useTranslations();
  const pathname = usePathname();
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [activeSheet, setActiveSheet] = useState<null | 'search' | 'settings' | 'profile'>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  function openSheet(id: BottomTabId) {
    if (id === 'search' || id === 'settings' || id === 'profile') {
      setActiveSheet(id);
    }
  }

  function closeSheet() {
    setActiveSheet(null);
  }

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <>
      <nav
        aria-label="Primary mobile actions"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgb(var(--border))] bg-[rgb(var(--background))] pb-[max(env(safe-area-inset-bottom),0px)] md:hidden"
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-around">
          {BOTTOM_TABS.map((tab) => {
            const Icon = ICON_MAP[tab.iconKey];
            const isProfile = tab.id === 'profile';
            const showAvatar = isProfile && Boolean(user) && Boolean(avatarUrl);
            const showInitials = isProfile && Boolean(user) && !avatarUrl;
            const isNew = tab.id === 'new';
            const active = tabIsActive(tab.href, pathname);
            const label = t(tab.labelKey);

            const inner = (
              <>
                {showAvatar ? (
                  <Image
                    src={avatarUrl!}
                    alt={initials(user!)}
                    width={24}
                    height={24}
                    className="h-6 w-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : showInitials ? (
                  <span className="bg-brand-700 inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white">
                    {initials(user!)}
                  </span>
                ) : isNew ? (
                  <span className="bg-brand-700 inline-flex h-7 w-7 items-center justify-center rounded-full text-white">
                    {Icon && <Icon size={16} aria-hidden="true" />}
                  </span>
                ) : (
                  Icon && <Icon size={20} aria-hidden="true" />
                )}
                <span className="text-[10px] font-medium leading-none">{label}</span>
                {active && (
                  <span
                    className="bg-brand-700 absolute inset-x-6 top-0 h-0.5 rounded-full"
                    aria-hidden="true"
                  />
                )}
              </>
            );

            const itemClasses = [
              'relative flex h-14 min-h-[44px] w-full flex-col items-center justify-center gap-1',
              active
                ? 'text-brand-700 dark:text-brand-300'
                : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]',
            ].join(' ');

            return (
              <li key={tab.id} className="flex-1">
                {tab.href ? (
                  <Link
                    href={tab.href}
                    aria-current={active ? 'page' : undefined}
                    className={itemClasses}
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openSheet(tab.id)}
                    aria-haspopup="dialog"
                    aria-expanded={activeSheet === tab.id}
                    className={itemClasses}
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <SearchOverlay open={activeSheet === 'search'} onClose={closeSheet} />
      <SettingsSheet
        open={activeSheet === 'settings'}
        onClose={closeSheet}
        signedIn={Boolean(user)}
      />
      <ProfileSheet open={activeSheet === 'profile'} onClose={closeSheet} user={user} />
    </>
  );
}
