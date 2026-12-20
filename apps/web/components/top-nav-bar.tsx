'use client';

import { Compass, Flag, Home, Info, Smartphone, Sparkles, type LucideIcon } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { NAV_TOP_BAR, type IconKey, type NavEntry } from '@/lib/nav/registry';

export const NAV_ICONS: Record<IconKey, LucideIcon> = {
  home: Home,
  flag: Flag,
  sparkles: Sparkles,
  smartphone: Smartphone,
  compass: Compass,
  info: Info,
};

export function isNavActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

function NavItem({
  entry,
  pathname,
  showIcon,
}: {
  entry: NavEntry;
  pathname: string;
  showIcon: boolean;
}) {
  const Icon = showIcon ? NAV_ICONS[entry.iconKey] : null;
  const active = isNavActive(entry.href, pathname);

  return (
    <Link
      href={entry.href}
      aria-current={active ? 'page' : undefined}
      className={[
        'group relative inline-flex shrink-0 snap-start items-center gap-1.5',
        'min-h-[44px] whitespace-nowrap rounded-full px-3 text-sm transition-colors',
        active
          ? 'text-brand-700 font-semibold'
          : 'text-ink-muted hover:text-ink hover:bg-[rgb(var(--muted))]',
      ].join(' ')}
    >
      {Icon && <Icon size={16} className="shrink-0" aria-hidden="true" />}
      <span>{entry.label}</span>
      {active && (
        <span
          className="bg-brand-700 absolute inset-x-3 -bottom-px h-0.5 rounded-full"
          aria-hidden="true"
        />
      )}
    </Link>
  );
}

/** Top navigation: inline on desktop, a horizontal scroll strip on mobile. */
export function TopNavBar({ showIcons = false }: { showIcons?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className={[
        'flex flex-1 items-center gap-1 overflow-x-auto',
        'snap-x snap-mandatory scroll-px-3 [-ms-overflow-style:none] [scrollbar-width:none]',
        '[&::-webkit-scrollbar]:hidden',
      ].join(' ')}
    >
      {NAV_TOP_BAR.map((entry) => (
        <NavItem key={entry.id} entry={entry} pathname={pathname} showIcon={showIcons} />
      ))}
    </nav>
  );
}
