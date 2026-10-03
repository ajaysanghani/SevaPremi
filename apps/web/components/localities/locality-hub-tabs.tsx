import { ArrowRight, Hash } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { LOCALITY_HUB_VIEWS, type LocalityHubView } from '@sevapremi/validators';
import type { LocalityPost } from '@/lib/localities/posts-by-locality';
import type { LocalityTagCount } from '@/lib/localities/top-tags-by-locality';
import type { LocalityStakeholder } from '@/lib/localities/stakeholders-by-locality';
import { PostMiniCard } from '@/components/tags/post-mini-card';

export type LocalityTabPayload = {
  topics: ReadonlyArray<LocalityTagCount>;
  recent: ReadonlyArray<LocalityPost>;
  stakeholders: ReadonlyArray<LocalityStakeholder>;
};

export function LocalityHubTabs({
  slug,
  active,
  counts,
  payload,
  locale,
  labels,
}: {
  slug: string;
  active: LocalityHubView;
  counts: Readonly<Record<LocalityHubView, number>>;
  payload: LocalityTabPayload;
  locale: string;
  labels: {
    tabs: Readonly<Record<LocalityHubView, string>>;
    empty: Readonly<Record<LocalityHubView, string>>;
    reportCta: string;
    viewAllPosts: (count: number) => string;
    viewAllStakeholders: string;
    topicCount: (count: number) => string;
    tabsAriaLabel: string;
  };
}) {
  return (
    <section>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div
          role="tablist"
          aria-label={labels.tabsAriaLabel}
          className="-mx-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4 sm:mx-0 sm:px-0"
        >
          {LOCALITY_HUB_VIEWS.map((view) => {
            const isActive = view === active;
            return (
              <Link
                key={view}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? 'page' : undefined}
                href={{
                  pathname: `/localities/${slug}`,
                  query: { view },
                }}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  isActive
                    ? 'border-emerald-700 text-emerald-800'
                    : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
                }`}
              >
                {labels.tabs[view]}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {counts[view].toLocaleString('en-IN')}
                </span>
              </Link>
            );
          })}
        </div>

        <div role="tabpanel" className="mt-6 min-h-[200px]">
          {active === 'topics' && (
            <TopicsPanel slug={slug} payload={payload.topics} labels={labels} />
          )}
          {active === 'recent' && (
            <RecentPanel
              slug={slug}
              payload={payload.recent}
              total={counts.recent}
              locale={locale}
              labels={labels}
            />
          )}
          {active === 'stakeholders' && (
            <StakeholdersPanel slug={slug} payload={payload.stakeholders} labels={labels} />
          )}
        </div>
      </div>
    </section>
  );
}

function EmptyState({
  message,
  ctaHref,
  ctaLabel,
}: {
  message: string;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
      <p className="mb-4 text-sm text-gray-700">{message}</p>
      <Link
        href={ctaHref}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}

function TopicsPanel({
  slug,
  payload,
  labels,
}: {
  slug: string;
  payload: ReadonlyArray<LocalityTagCount>;
  labels: {
    empty: Record<LocalityHubView, string>;
    reportCta: string;
    topicCount: (n: number) => string;
  };
}) {
  if (payload.length === 0) {
    return (
      <EmptyState
        message={labels.empty.topics}
        ctaHref={`/problems/new?locality=${slug}`}
        ctaLabel={labels.reportCta}
      />
    );
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {payload.map((tag) => (
        <li key={tag.slug}>
          <Link
            href={{ pathname: `/tags/${tag.slug}` }}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <Hash className="h-3 w-3 text-gray-400" aria-hidden="true" />
            <span>{tag.slug}</span>
            <span className="ml-1 text-xs text-gray-500">{labels.topicCount(tag.count)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RecentPanel({
  slug,
  payload,
  total,
  locale,
  labels,
}: {
  slug: string;
  payload: ReadonlyArray<LocalityPost>;
  total: number;
  locale: string;
  labels: {
    empty: Record<LocalityHubView, string>;
    reportCta: string;
    viewAllPosts: (count: number) => string;
  };
}) {
  if (payload.length === 0) {
    return (
      <EmptyState
        message={labels.empty.recent}
        ctaHref={`/problems/new?locality=${slug}`}
        ctaLabel={labels.reportCta}
      />
    );
  }
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {payload.map((p) => (
          <li key={p.id}>
            <PostMiniCard
              post={{
                id: p.id,
                slug: p.slug,
                title: p.title,
                body: p.body,
                locality_id: p.locality_id,
                locality_name: p.locality_name,
                like_count: p.like_count,
                verify_count: p.verify_count,
                created_at: p.created_at,
              }}
              locale={locale}
            />
          </li>
        ))}
      </ul>
      <div className="mt-6 text-center">
        <Link
          href={{ pathname: '/problems', query: { locality: slug } }}
          className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900"
        >
          {labels.viewAllPosts(total)}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </>
  );
}

function StakeholdersPanel({
  slug,
  payload,
  labels,
}: {
  slug: string;
  payload: ReadonlyArray<LocalityStakeholder>;
  labels: { empty: Record<LocalityHubView, string>; viewAllStakeholders: string };
}) {
  if (payload.length === 0) {
    return (
      <EmptyState
        message={labels.empty.stakeholders}
        ctaHref={`/solvers?locality=${slug}`}
        ctaLabel={labels.viewAllStakeholders}
      />
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {payload.map((s) => (
        <li key={s.id}>
          <Link
            href={{ pathname: `/stakeholders/${s.role}/${s.slug}` }}
            className="block h-full rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-900">{s.name}</h3>
              {s.primary_lever && (
                <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-600">
                  {s.primary_lever}
                </span>
              )}
            </div>
            <p className="mb-2 text-xs text-gray-500">
              {[s.role, s.district, s.state].filter(Boolean).join(' · ')}
            </p>
            {s.mandate_summary && (
              <p className="line-clamp-2 text-xs text-gray-600">{s.mandate_summary}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
