import { ArrowRight, MapPin } from 'lucide-react';
import type { LocationType } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import type { LocalityCrumb } from '@/lib/locality-content';
import { LocalityClassificationChips } from './locality-classification-chips';

export function LocalityHubHeader({
  slug,
  label,
  oneLiner,
  layer,
  layerLabel,
  breadcrumb,
  reportCtaLabel,
  saathiCtaLabel,
  browseAllLabel,
  breadcrumbAriaLabel,
  classificationMetadata,
  classificationArchetype,
}: {
  slug: string;
  label: string;
  oneLiner: string;
  layer: string;
  layerLabel: string;
  breadcrumb: ReadonlyArray<LocalityCrumb>;
  reportCtaLabel: string;
  saathiCtaLabel: string;
  browseAllLabel: string;
  breadcrumbAriaLabel: string;
  // P4.1.1: raw metadata/archetype from the resolved DB row (undefined when
  // the locality slug has no DB row yet — editorial-only content).
  classificationMetadata?: unknown;
  classificationArchetype?: string | null;
}) {
  return (
    <section className="border-b border-gray-100 bg-gradient-to-b from-emerald-50/40 to-white">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <nav
          aria-label={breadcrumbAriaLabel}
          className="mb-3 flex flex-wrap items-center gap-1 text-xs text-gray-500"
        >
          <Link href="/localities" className="hover:text-emerald-700 hover:underline">
            {browseAllLabel}
          </Link>
          {[...breadcrumb].reverse().map((crumb, idx) => (
            <span key={`${crumb.label_en}-${idx}`} className="flex items-center gap-1">
              <span aria-hidden="true">/</span>
              {crumb.slug ? (
                <Link
                  href={`/localities/${crumb.slug}`}
                  className="hover:text-emerald-700 hover:underline"
                >
                  {crumb.label_en}
                </Link>
              ) : (
                <span>{crumb.label_en}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="mb-4 flex items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"
            aria-hidden="true"
          >
            <MapPin className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <span
              data-layer={layer}
              className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-900"
            >
              {layerLabel}
            </span>
            <h1 className="mb-1 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {label}
            </h1>
            <p className="text-base text-gray-600">{oneLiner}</p>
          </div>
        </div>

        <LocalityClassificationChips
          layer={layer as LocationType}
          metadata={classificationMetadata}
          archetype={classificationArchetype ?? null}
        />

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Link
            href={{ pathname: '/problems/new', query: { locality: slug } }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {reportCtaLabel}
          </Link>
          <Link
            href={{ pathname: '/be-a-sevapremi-saathi', query: { locality: slug } }}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-md border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {saathiCtaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
