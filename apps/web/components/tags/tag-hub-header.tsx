import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Hash } from 'lucide-react';
import { Link } from '@/i18n/routing';

export function TagHubHeader({
  slug,
  label,
  category,
  categoryLabel,
  usageCount,
  Icon,
  reportCtaLabel,
  browseAllLabel,
  countLabel,
}: {
  slug: string;
  label: string;
  category: string | null;
  categoryLabel: string | null;
  usageCount: number;
  Icon: LucideIcon;
  reportCtaLabel: string;
  browseAllLabel: string;
  countLabel: string;
}) {
  return (
    <section className="border-b border-gray-100 bg-gradient-to-b from-emerald-50/40 to-white">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-4 flex items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"
            aria-hidden="true"
          >
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            {category && categoryLabel && (
              <Link
                href={{ pathname: '/problem-categories' }}
                className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-900 hover:bg-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <Hash className="h-3 w-3" aria-hidden="true" />
                {categoryLabel}
              </Link>
            )}
            <h1 className="mb-1 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              <span className="text-emerald-700">#</span>
              {slug}
            </h1>
            <p className="text-base text-gray-600">{label}</p>
          </div>
        </div>

        <p className="mb-6 text-sm text-gray-500">{countLabel}</p>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Link
            href={{ pathname: '/problems/new', query: { tag: slug } }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {reportCtaLabel}
          </Link>
          <Link
            href={{ pathname: '/tags' }}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {browseAllLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span className="text-xs text-gray-400 sm:ml-auto">
            {usageCount.toLocaleString('en-IN')} posts tagged
          </span>
        </div>
      </div>
    </section>
  );
}
