// Server component shell for all hub pages (tag / locality / category).
// Renders: breadcrumb → header → editorial About/Challenges → follow/share row →
//          children (sections stream below) → StickyActionBar on mobile.

import type { ReactNode } from 'react';
import { Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { StickyActionBar } from '@sevapremi/ui';
import { FollowEntityButton } from './FollowEntityButton';
import { HubShareBar } from './HubShareBar';
import { HubSearchBox } from './HubSearchBox';

export type HubBreadcrumb = {
  label: string;
  href: string | null;
};

export type HubShellProps = {
  // Entity identity
  entityType: 'locality' | 'category' | 'tag';
  entityId: string;
  entitySlug: string;
  label: string;
  oneLiner?: string | null;
  followerCount: number;
  // Interaction state (resolved server-side from auth session)
  initialFollowing: boolean;
  // Share
  shareUrl: string;
  shareTitle: string;
  // Navigation
  locale: string;
  breadcrumbs?: HubBreadcrumb[];
  // Editorial — rendered when present; omitted on long-tail slugs
  description?: string | null;
  challenges?: readonly string[] | null;
  aboutHeading?: string;
  challengesHeading?: string;
  autoPopulatedNote?: string;
  // CTA row (prefilled add links)
  addCtas?: Array<{ label: string; href: string; primary: boolean }>;
  // Search (current q from searchParams — pre-fills the client island)
  initialQ?: string;
  // Sections
  children: ReactNode;
};

export function HubShell({
  entityType,
  entityId,
  entitySlug,
  label,
  oneLiner,
  followerCount,
  initialFollowing,
  shareUrl,
  shareTitle,
  locale,
  breadcrumbs,
  description,
  challenges,
  aboutHeading = 'About',
  challengesHeading = 'Key challenges',
  autoPopulatedNote,
  addCtas,
  initialQ,
  children,
}: HubShellProps) {
  const followEl = (
    <FollowEntityButton
      entityType={entityType}
      entityId={entityId}
      entitySlug={entitySlug}
      initialFollowing={initialFollowing}
    />
  );
  const shareEl = (
    <HubShareBar
      url={shareUrl}
      title={shareTitle}
      entityType={entityType}
      entitySlug={entitySlug}
    />
  );

  return (
    <>
      {/* ── Header ── */}
      <header className="border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="mb-3">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[rgb(var(--muted-foreground))]">
                {breadcrumbs.map((crumb, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span aria-hidden="true">›</span>}
                    {crumb.href ? (
                      <Link
                        href={crumb.href as never}
                        className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span>{crumb.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* Entity title + follower count */}
          <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))] sm:text-3xl">
            {label}
          </h1>
          {oneLiner && (
            <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">{oneLiner}</p>
          )}
          {followerCount > 0 && (
            <p className="mt-2 flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
              <Users size={12} aria-hidden="true" />
              {followerCount.toLocaleString('en-IN')} follower{followerCount !== 1 ? 's' : ''}
            </p>
          )}

          {/* Search box — always visible */}
          <div className="mt-5">
            <HubSearchBox initialQ={initialQ ?? ''} />
          </div>

          {/* Follow / Share / Add CTAs — hidden on mobile (StickyActionBar handles ≤md) */}
          <div className="mt-3 hidden items-center gap-3 md:flex">
            {followEl}
            {shareEl}
            {addCtas?.map((cta) => (
              <Link
                key={cta.href}
                href={cta.href as never}
                className={[
                  'inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400',
                  cta.primary
                    ? 'border border-emerald-600 text-emerald-700 hover:bg-emerald-50'
                    : 'border border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))]',
                ].join(' ')}
              >
                {cta.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* ── Editorial About / Challenges ── */}
      {description && (
        <section className="border-b border-[rgb(var(--border))]" aria-label="About">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
            <div>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-[rgb(var(--muted-foreground))]">
                {aboutHeading}
              </h2>
              <p className="text-base leading-relaxed text-[rgb(var(--foreground))]">
                {description}
              </p>
              {autoPopulatedNote && (
                <p className="mt-3 text-xs text-[rgb(var(--muted-foreground))]">
                  {autoPopulatedNote}
                </p>
              )}
            </div>
            {challenges && challenges.length > 0 && (
              <div>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-[rgb(var(--muted-foreground))]">
                  {challengesHeading}
                </h2>
                <ul className="space-y-3">
                  {challenges.map((c, i) => (
                    <li
                      key={i}
                      className="border-l-2 border-emerald-300 pl-4 text-sm leading-relaxed text-[rgb(var(--foreground))]"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Sections (stream in below) ── */}
      {children}

      {/* ── Mobile sticky action bar ── */}
      <StickyActionBar>
        {followEl}
        {shareEl}
      </StickyActionBar>
    </>
  );
}
