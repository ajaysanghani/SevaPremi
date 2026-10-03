import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { ScopedPost } from '@/lib/tags/posts-by-scope';
import {
  TAG_HUB_SCOPES,
  VIEWS_BY_SCOPE,
  type TagHubScope,
  type TagHubView,
} from '@sevapremi/validators';
import { PostMiniCard } from './post-mini-card';

export type TabData = {
  scope: TagHubScope;
  view: TagHubView;
  count: number;
  posts: ScopedPost[];
  emptyReason: 'no-viewer-locality' | 'no-radius' | null;
};

export function TagHubTabs({
  slug,
  active,
  tabsData,
  locale,
  labels,
}: {
  slug: string;
  active: { scope: TagHubScope; view: TagHubView };
  tabsData: Readonly<Record<TagHubScope, TabData>>;
  locale: string;
  labels: {
    tabs: Readonly<Record<TagHubScope, string>>;
    views: Readonly<Record<TagHubView, string>>;
    viewAll: (count: number) => string;
    setLocality: string;
    setLocalityCta: string;
    empty: (scope: TagHubScope, view: TagHubView) => string;
    emptyCta: string;
  };
}) {
  const activeData = tabsData[active.scope];
  return (
    <section>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div
          role="tablist"
          aria-label="Tag scope"
          className="-mx-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4 sm:mx-0 sm:px-0"
        >
          {TAG_HUB_SCOPES.map((scope) => {
            const isActive = scope === active.scope;
            const view = isActive ? active.view : tabsData[scope].view;
            return (
              <Link
                key={scope}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? 'page' : undefined}
                href={{
                  pathname: `/tags/${slug}`,
                  query: { tab: scope, view },
                }}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  isActive
                    ? 'border-emerald-700 text-emerald-800'
                    : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
                }`}
              >
                {labels.tabs[scope]}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {tabsData[scope].count.toLocaleString('en-IN')}
                </span>
              </Link>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Sub-filter"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {VIEWS_BY_SCOPE[active.scope].map((view) => {
            const isActive = view === active.view;
            return (
              <Link
                key={view}
                href={{
                  pathname: `/tags/${slug}`,
                  query: { tab: active.scope, view },
                }}
                aria-pressed={isActive}
                className={`inline-flex min-h-[36px] items-center rounded-full border px-4 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  isActive
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {labels.views[view]}
              </Link>
            );
          })}
        </div>

        <div role="tabpanel" className="mt-6 min-h-[200px]">
          {activeData.emptyReason === 'no-viewer-locality' ||
          activeData.emptyReason === 'no-radius' ? (
            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
              <p className="mb-4 text-sm text-gray-700">{labels.setLocality}</p>
              <Link
                href={{ pathname: '/onboarding/welcome' }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                {labels.setLocalityCta}
              </Link>
            </div>
          ) : activeData.posts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
              <p className="mb-4 text-sm text-gray-700">
                {labels.empty(active.scope, active.view)}
              </p>
              <Link
                href={{ pathname: '/problems/new', query: { tag: slug } }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                {labels.emptyCta}
              </Link>
            </div>
          ) : (
            <>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeData.posts.map((p) => (
                  <li key={p.id}>
                    <PostMiniCard post={p} locale={locale} />
                  </li>
                ))}
              </ul>
              <div className="mt-6 text-center">
                <Link
                  href={{
                    pathname: '/problems',
                    query: { tag: slug, scope: active.scope, view: active.view },
                  }}
                  className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900"
                >
                  {labels.viewAll(activeData.count)}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
