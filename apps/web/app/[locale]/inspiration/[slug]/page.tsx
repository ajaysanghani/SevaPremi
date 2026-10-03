import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { HelpAnchor } from '@sevapremi/ui';
import { getCtas } from '@/lib/cta/registry';
import { buildOg } from '@/lib/seo/og';
import type { PersonaKey } from '@sevapremi/validators';

export const personas: PersonaKey[] = ['sevapremi', 'influencer', 'leader'];

const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  sanitation: 'Sanitation',
  health: 'Health',
  education: 'Education',
  public_safety: 'Public Safety',
  transport: 'Transport',
  energy: 'Energy',
  housing: 'Housing',
  livelihood: 'Livelihood',
  environment: 'Environment',
  women_safety: 'Women Safety',
  child_welfare: 'Child Welfare',
  governance: 'Governance',
  other: 'Other',
};

const PLATFORM_LABELS: Record<string, string> = {
  youtube: 'YouTube',
  x: 'X',
  news: 'News',
  blog: 'Blog',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  other: 'Other',
};

const LOCALITY_TYPE_LABELS: Record<string, string> = {
  urban_ward: 'Urban ward',
  rural_village: 'Rural village',
  panchayat: 'Panchayat',
  taluka: 'Taluka',
  district: 'District',
  city: 'City',
  state: 'State',
  national: 'National',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('content')
    .select(
      `
      slug,
      post_i18n:content_i18n ( locale, title, body:body_md ),
      inspiration_details ( verification_status:workflow_state )
    `,
    )
    .eq('type', 'inspiration')
    .eq('slug', slug)
    .single();

  if (!row) return { title: 'Inspiration · SevaPremi' };

  const allI18n: any[] = Array.isArray(row.post_i18n)
    ? row.post_i18n
    : row.post_i18n
      ? [row.post_i18n]
      : [];
  const i18n = allI18n.find((x: any) => x.locale === locale) ??
    allI18n.find((x: any) => x.locale === 'en') ??
    allI18n[0] ?? { title: '', body: '' };

  const detail: any = Array.isArray(row.inspiration_details)
    ? row.inspiration_details[0]
    : row.inspiration_details;

  const og = buildOg({
    type: 'inspiration',
    slug: row.slug,
    title: i18n.title ?? 'Inspiration',
    body: i18n.body,
    imageUrl: detail?.source_thumbnail_url ?? null,
    locale,
  });

  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/inspiration/${slug}`,
      languages: {
        'en-IN': `/en/inspiration/${slug}`,
      },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'article',
      ...(og.images ? { images: og.images.map((img) => ({ url: img.url, alt: img.alt })) } : {}),
    },
  };
}

export default async function InspirationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('inspiration');

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('content')
    .select(
      `
      id, slug, created_at, like_count, save_count, author_id,
      post_i18n:content_i18n ( locale, title, body:body_md ),
      inspiration_details (
        source_url, source_platform, source_creator_handle,
        source_language, verification_status:workflow_state
      )
    `,
    )
    .eq('type', 'inspiration')
    .eq('slug', slug)
    .single();

  if (!row) notFound();

  const allI18n: any[] = Array.isArray(row.post_i18n)
    ? row.post_i18n
    : row.post_i18n
      ? [row.post_i18n]
      : [];
  const i18n = allI18n.find((x: any) => x.locale === locale) ??
    allI18n.find((x: any) => x.locale === 'en') ??
    allI18n[0] ?? { title: '', body: '' };

  const detail: any = Array.isArray(row.inspiration_details)
    ? row.inspiration_details[0]
    : row.inspiration_details;

  if (!detail || detail.verification_status !== 'active') notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const viewerPersonas: PersonaKey[] = ['sevapremi'];
  const ctas = getCtas('inspiration', viewerPersonas);

  const categories: string[] = detail.applicable_categories ?? [];
  const localityTypes: string[] = detail.applicable_locality_types ?? [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: i18n.title ?? '',
    description: (i18n.body ?? '').slice(0, 160),
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/inspiration/${slug}`,
    ...(detail.source_thumbnail_url ? { image: detail.source_thumbnail_url } : {}),
    datePublished: row.created_at,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href="/inspiration"
            className="text-sm text-gray-500 hover:text-indigo-900 hover:underline"
          >
            ← {t('detail.backToList')}
          </Link>
        </nav>

        {/* Platform + verification badges */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
            {PLATFORM_LABELS[detail.source_platform] ?? detail.source_platform}
          </span>
          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
            {t('card.verifiedBadge')}
          </span>
        </div>

        {/* Title */}
        <h1 className="mb-4 text-2xl font-semibold text-gray-900">
          <HelpAnchor slug="inspiration">{i18n.title ?? ''}</HelpAnchor>
        </h1>

        {/* Thumbnail */}
        {detail.source_thumbnail_url && (
          <div className="relative mb-6 h-52 overflow-hidden rounded-lg bg-gray-100 sm:h-64">
            <Image
              src={detail.source_thumbnail_url}
              alt={i18n.title ?? 'Inspiration thumbnail'}
              fill
              className="object-cover"
              sizes="(max-width: 672px) 100vw, 672px"
              priority
            />
          </div>
        )}

        {/* Commentary */}
        <div className="mb-6 border-t border-gray-100 pt-6">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
            {i18n.body ?? ''}
          </p>
        </div>

        {/* Metadata grid */}
        <dl className="mb-8 grid grid-cols-1 gap-4 rounded-lg border border-gray-100 p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
              {t('detail.source')}
            </dt>
            <dd>
              <a
                href={detail.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-700 hover:underline"
              >
                {t('detail.viewSource')}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </dd>
          </div>

          {detail.source_creator_handle && (
            <div>
              <dt className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
                Creator
              </dt>
              <dd className="text-gray-700">{detail.source_creator_handle}</dd>
            </div>
          )}

          {categories.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('detail.categories')}
              </dt>
              <dd className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
                  >
                    {CATEGORY_LABELS[cat] ?? cat}
                  </span>
                ))}
              </dd>
            </div>
          )}

          {localityTypes.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                <HelpAnchor slug="applicable-locality-type">{t('detail.localityTypes')}</HelpAnchor>
              </dt>
              <dd className="flex flex-wrap gap-1.5">
                {localityTypes.map((lt) => (
                  <span
                    key={lt}
                    className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
                  >
                    {LOCALITY_TYPE_LABELS[lt] ?? lt.replace(/_/g, ' ')}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>

        {/* CTAs — rendered from registry, no business logic here. The
            template:draft CTA passes ?from_inspiration=<post_id> so the
            author form can prefill categories + locality types and write
            the inspired_by_post_id link back. PostHog event fires
            server-side when /solution-blueprints/new lands. */}
        <div className="sticky bottom-4 flex flex-wrap gap-3 sm:static">
          {ctas.map((cta) => {
            if (cta.action === 'template:draft') {
              return (
                <Link
                  key={cta.action}
                  href={`/solution-blueprints/new?from_inspiration=${row.id}`}
                  className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  {t('detail.buildTemplate')}
                </Link>
              );
            }
            if (cta.action === 'inspiration:new') {
              return (
                <Link
                  key={cta.action}
                  href="/inspiration/new"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  {t('detail.shareAnother')}
                </Link>
              );
            }
            return null;
          })}
          <a
            href={detail.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            {t('detail.viewSource')}
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </>
  );
}
