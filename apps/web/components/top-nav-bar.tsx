'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Users,
  FileText,
  Target,
  BookOpen,
  Calendar,
  ShieldAlert,
  Sprout,
  Compass,
  GraduationCap,
  Flame,
  Sparkles,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { HelpAnchor } from '@sevapremi/ui';
import { NAV_TOP_BAR, type IconKey, type NavEntry } from '@/lib/nav/registry';

const ICON_MAP: Partial<Record<IconKey, LucideIcon>> = {
  alertCircle: AlertCircle,
  users: Users,
  fileText: FileText,
  target: Target,
  bookOpen: BookOpen,
  calendar: Calendar,
  shieldAlert: ShieldAlert,
  sprout: Sprout,
  compass: Compass,
  graduationCap: GraduationCap,
  flame: Flame,
  sparkles: Sparkles,
};

function isActive(entry: NavEntry, pathname: string): boolean {
  if (entry.href === '/') return pathname === '/';
  return pathname === entry.href || pathname.startsWith(entry.href + '/');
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
  const t = useTranslations();
  const Icon = showIcon ? ICON_MAP[entry.iconKey] : null;
  const active = isActive(entry, pathname);
  const label = t(entry.labelKey);
  const isCrisis = entry.id === 'crisis';

  const labelNode =
    entry.helpAnchorSlug && !showIcon ? (
      <HelpAnchor slug={entry.helpAnchorSlug}>{label}</HelpAnchor>
    ) : (
      label
    );

  return (
    <Link
      href={entry.href}
      aria-current={active ? 'page' : undefined}
      className={[
        'group relative inline-flex shrink-0 snap-start items-center gap-1.5',
        'min-h-[44px] whitespace-nowrap rounded-full px-3 text-sm transition-colors',
        active
          ? isCrisis
            ? 'text-red-700'
            : 'text-brand-700 font-semibold'
          : isCrisis
            ? 'text-red-700 hover:bg-red-50'
            : 'text-ink-muted hover:text-ink hover:bg-[rgb(var(--muted))]',
      ].join(' ')}
    >
      {Icon && (
        <Icon
          size={16}
          className={['shrink-0', isCrisis ? 'text-red-600' : ''].join(' ')}
          aria-hidden="true"
        />
      )}
      <span>{labelNode}</span>
      {active && (
        <span
          className={[
            'absolute inset-x-3 -bottom-px h-0.5 rounded-full',
            isCrisis ? 'bg-red-600' : 'bg-brand-700',
          ].join(' ')}
          aria-hidden="true"
        />
      )}
    </Link>
  );
}

/** Accessible overflow menu for the lower-priority nav entries. */
function MoreMenu({ entries, pathname }: { entries: NavEntry[]; pathname: string }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const anyActive = entries.some((e) => isActive(e, pathname));

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className={[
          'inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-full px-3 text-sm transition-colors',
          anyActive
            ? 'text-brand-700 font-semibold'
            : 'text-ink-muted hover:text-ink hover:bg-[rgb(var(--muted))]',
        ].join(' ')}
      >
        {t('nav.top.more')}
        <ChevronDown
          size={15}
          className={['shrink-0 transition-transform', open ? 'rotate-180' : ''].join(' ')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t('nav.top.moreMenuLabel')}
          className="bg-surface-raised absolute left-0 top-full z-50 mt-1 min-w-[12rem] overflow-hidden rounded-xl border border-[rgb(var(--border))] py-1 shadow-lg"
        >
          {entries.map((entry) => {
            const active = isActive(entry, pathname);
            return (
              <Link
                key={entry.id}
                href={entry.href}
                role="menuitem"
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={[
                  'flex min-h-[44px] items-center px-4 text-sm transition-colors',
                  active ? 'text-brand-700 font-semibold' : 'text-ink hover:bg-[rgb(var(--muted))]',
                ].join(' ')}
              >
                {entry.helpAnchorSlug ? (
                  <HelpAnchor slug={entry.helpAnchorSlug}>{t(entry.labelKey)}</HelpAnchor>
                ) : (
                  t(entry.labelKey)
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Top navigation.
 * - `collapse` (desktop inline): priority items inline + a "More" dropdown for
 *   the rest, with Crisis pinned to the end (always visible).
 * - default (mobile strip): every entry in a horizontal scroll. The strip
 *   auto-hides on scroll-down (see site-header.tsx).
 */
export function TopNavBar({
  showIcons = false,
  collapse = false,
}: {
  showIcons?: boolean;
  collapse?: boolean;
}) {
  const pathname = usePathname();

  if (collapse) {
    const primary = NAV_TOP_BAR.filter((e) => e.priority === 'primary' && e.id !== 'crisis');
    const more = NAV_TOP_BAR.filter((e) => e.priority === 'more');
    const pinned = NAV_TOP_BAR.filter((e) => e.id === 'crisis');
    return (
      <nav aria-label="Primary" className="flex flex-1 items-center gap-1">
        {primary.map((entry) => (
          <NavItem key={entry.id} entry={entry} pathname={pathname} showIcon={showIcons} />
        ))}
        {more.length > 0 && <MoreMenu entries={more} pathname={pathname} />}
        {pinned.map((entry) => (
          <NavItem key={entry.id} entry={entry} pathname={pathname} showIcon={showIcons} />
        ))}
      </nav>
    );
  }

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
