import Image from 'next/image';
import type { ReactNode } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { StickyActionBar } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import type { EntityPill } from './EntityCard';

export type EntityDetailTab = {
  id: string;
  label: string;
  href: string;
  active?: boolean;
};

export type EntityDetailShellProps = {
  kind: 'person' | 'org';
  name: string;
  imageUrl?: string | null;
  /** Mark the header image as the LCP element (profile hero). */
  imagePriority?: boolean;
  /** Level (people) / verified (orgs) badge. */
  badge?: string | null;
  locality?: string | null;
  subtitle?: string | null;
  pills?: ReadonlyArray<EntityPill>;
  /** Back link to the parent listing. */
  backLink?: { href: string; label: string };
  /** Pre-rendered CTA buttons (resolved via the CTA registry by the caller). */
  actions?: ReactNode;
  /** Hide the header `actions` row ≤ md (paired with a `stickyBar`). */
  hideActionsOnMobile?: boolean;
  /** Pinned mobile action bar (≤ md). Mirrors the hub StickyActionBar pattern. */
  stickyBar?: ReactNode;
  /** Optional sub-navigation tabs. */
  tabs?: ReadonlyArray<EntityDetailTab>;
  /** Main column content. */
  children: ReactNode;
  /** Right-hand sidebar (related entities, back-linking, filters). */
  sidebar?: ReactNode;
};

/**
 * Standardized detail layout for a person / organization. Header with
 * avatar-or-logo + identity, optional tabs, a main column, and a sidebar
 * for back-linking and related filters. Reused across people and org pages.
 */
export function EntityDetailShell({
  kind,
  name,
  imageUrl,
  imagePriority,
  badge,
  locality,
  subtitle,
  pills,
  backLink,
  actions,
  hideActionsOnMobile,
  stickyBar,
  tabs,
  children,
  sidebar,
}: EntityDetailShellProps) {
  const isPerson = kind === 'person';
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {backLink && (
        <Link
          href={backLink.href as never}
          className="text-brand-700 mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {backLink.label}
        </Link>
      )}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            className={[
              'relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden bg-[rgb(var(--muted))] text-lg font-semibold text-[rgb(var(--muted-foreground))]',
              isPerson ? 'rounded-full' : 'rounded-2xl',
            ].join(' ')}
            aria-hidden={imageUrl ? undefined : 'true'}
          >
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt=""
                fill
                sizes="64px"
                priority={imagePriority}
                className="object-cover"
              />
            ) : (
              initials(name)
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
                {name}
              </h1>
              {badge && (
                <span className="bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-100 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                  {badge}
                </span>
              )}
            </div>
            {locality && (
              <p className="mt-1 flex items-center gap-1 text-sm text-[rgb(var(--muted-foreground))]">
                <MapPin size={14} aria-hidden="true" />
                {locality}
              </p>
            )}
            {subtitle && (
              <p className="mt-2 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
                {subtitle}
              </p>
            )}
            {pills && pills.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {pills.map((p) => (
                  <li
                    key={p.slug}
                    className={[
                      'rounded-full px-2.5 py-0.5 text-xs font-medium',
                      p.tint ?? 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
                    ].join(' ')}
                  >
                    {p.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {actions && (
          <div
            className={[
              'shrink-0 flex-wrap gap-2',
              hideActionsOnMobile ? 'hidden md:flex' : 'flex',
            ].join(' ')}
          >
            {actions}
          </div>
        )}
      </header>

      {tabs && tabs.length > 0 && (
        <nav className="mt-6 border-b border-[rgb(var(--border))]" aria-label={name}>
          <ul className="-mb-px flex gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <li key={tab.id}>
                <Link
                  href={tab.href as never}
                  prefetch={false}
                  aria-current={tab.active ? 'page' : undefined}
                  className={[
                    'inline-flex min-h-[44px] items-center whitespace-nowrap border-b-2 px-3 text-sm font-medium transition',
                    tab.active
                      ? 'border-brand-700 text-brand-800 dark:text-brand-100'
                      : 'border-transparent text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]',
                  ].join(' ')}
                >
                  {tab.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-6 lg:flex lg:gap-8">
        <div className="min-w-0 flex-1">{children}</div>
        {sidebar && <aside className="mt-8 lg:mt-0 lg:w-72 lg:shrink-0">{sidebar}</aside>}
      </div>

      {stickyBar && <StickyActionBar>{stickyBar}</StickyActionBar>}
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}
