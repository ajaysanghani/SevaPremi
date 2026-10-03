'use client';

import {
  Award,
  CalendarCheck,
  Gift,
  Heart,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';

export type DashboardIconKey =
  | 'overview'
  | 'heart'
  | 'calendar'
  | 'target'
  | 'award'
  | 'gift'
  | 'settings'
  | 'shield';

export type DashboardMenuItem = {
  id: string;
  label: string;
  href: string;
  iconKey: DashboardIconKey;
};

const ICON_MAP: Record<DashboardIconKey, LucideIcon> = {
  overview: LayoutDashboard,
  heart: Heart,
  calendar: CalendarCheck,
  target: Target,
  award: Award,
  gift: Gift,
  settings: Settings,
  shield: ShieldCheck,
};

/**
 * Left menu rendered inside the dashboard layout. Sticks below the
 * site header on lg+; collapses to a horizontal scroll strip on small
 * screens so every signed-in user can reach Settings in one tap.
 */
export function DashboardSidebar({ items }: { items: ReadonlyArray<DashboardMenuItem> }) {
  const pathname = usePathname();

  function isActive(href: string): boolean {
    if (href === '/dashboard') return pathname === '/dashboard' || pathname === '/dashboard/';
    return pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <aside
      aria-label="Dashboard navigation"
      className="lg:sticky lg:top-24 lg:w-60 lg:shrink-0 lg:self-start"
    >
      {/* Mobile: horizontal scroller */}
      <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:hidden">
        {items.map((item) => (
          <SidebarLink key={item.id} item={item} active={isActive(item.href)} variant="chip" />
        ))}
      </nav>
      {/* Desktop: vertical list */}
      <nav className="hidden flex-col gap-1 lg:flex">
        {items.map((item) => (
          <SidebarLink key={item.id} item={item} active={isActive(item.href)} variant="row" />
        ))}
      </nav>
    </aside>
  );
}

function SidebarLink({
  item,
  active,
  variant,
}: {
  item: DashboardMenuItem;
  active: boolean;
  variant: 'row' | 'chip';
}) {
  const Icon = ICON_MAP[item.iconKey];
  if (variant === 'chip') {
    return (
      <Link
        href={item.href as never}
        aria-current={active ? 'page' : undefined}
        className={[
          'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm',
          active
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'border-[rgb(var(--border))] bg-white text-[rgb(var(--foreground))] hover:bg-emerald-50',
        ].join(' ')}
      >
        <Icon size={14} aria-hidden="true" />
        {item.label}
      </Link>
    );
  }
  return (
    <Link
      href={item.href as never}
      aria-current={active ? 'page' : undefined}
      className={[
        'flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm transition',
        active
          ? 'bg-emerald-50 font-semibold text-emerald-900'
          : 'text-[rgb(var(--foreground))] hover:bg-[rgb(var(--muted))]',
      ].join(' ')}
    >
      <Icon size={16} aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
