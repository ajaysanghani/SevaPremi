import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { HelpAnchor } from '@sevapremi/ui';
import { PROBLEM_CATEGORIES } from '@sevapremi/validators';
import { getCtas } from '@/lib/cta/registry';
import { buildOg } from '@/lib/seo/og';
import type { PersonaKey } from '@sevapremi/validators';
import { FilterRail } from '@/components/filter-rail';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'influencer', 'expert'];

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

type Inspiration = {
  id: string;
  slug: string;
  created_at: string;
  title: string;
  body: string;
  source_url: string;
  source_platform: string;
  source_creator_handle: string | null;
  source_thumbnail_url: string | null;
  applicable_categories: string[];
  applicable_locality_types: string[];
  like_count: number;
  save_count: number;
};

type FilterState = { category?: string; platform?: string; q?: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Inspirations',
    description:
      'Browse verified civic inspirations — proven examples that can become reusable solutions across India.',
    locale,
    path: '/inspiration',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/inspiration`,
      languages: { 'en-IN': '/en/inspiration' },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'website',
    },
  };
}

export default async function InspirationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<FilterState>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('inspiration');
  const filters = await searchParams;
  const activeCategory = filters.category ?? '';
  const activePlatform = filters.platform ?? '';
  const activeQ = filters.q ?? '';

  const supabase = await createClient();

  const { data: rows } = await supabase
    .from('content')
    .select(
      `
      id, slug, created_at, like_count, save_count,
      post_i18n:content_i18n ( locale, title, body:body_md ),
      inspiration_details (
        source_url, source_platform, source_creator_handle,
        verification_status:workflow_state
      )
    `,
    )
    .eq('type', 'inspiration')
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .limit(60);

  const allInspirations: Inspiration[] = ((rows ?? []) as any[]).flatMap((row) => {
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

    if (!detail || detail.verification_status !== 'active') return [];

    return [
      {
        id: row.id,
        slug: row.slug,
        created_at: row.created_at as string,
        title: i18n.title ?? '',
        body: i18n.body ?? '',
        source_url: detail.source_url ?? '',
        source_platform: detail.source_platform ?? 'other',
        source_creator_handle: detail.source_creator_handle ?? null,
        source_thumbnail_url: detail.source_thumbnail_url ?? null,
        applicable_categories: (detail.applicable_categories as string[]) ?? [],
        applicable_locality_types: (detail.applicable_locality_types as string[]) ?? [],
        like_count: row.like_count ?? 0,
        save_count: row.save_count ?? 0,
      },
    ];
  });

  const inspirations = allInspirations.filter((item) => {
    if (
      activeCategory &&
      item.applicable_categories.length > 0 &&
      !item.applicable_categories.includes(activeCategory)
    )
      return false;
    if (activePlatform && item.source_platform !== activePlatform) return false;
    if (
      activeQ &&
      !item.title.toLowerCase().includes(activeQ.toLowerCase()) &&
      !item.body.toLowerCase().includes(activeQ.toLowerCase())
    )
      return false;
    return true;
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const viewerPersonas: PersonaKey[] = user
    ? (['sevapremi'] as PersonaKey[])
    : (['sevapremi'] as PersonaKey[]);
  const ctas = getCtas('inspiration', viewerPersonas);
  const primaryCta = ctas.find((c) => c.primary);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Inspirations · SevaPremi',
    description: t('metaDescription'),
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/inspiration`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="mb-1 text-2xl font-semibold text-gray-900">
              <HelpAnchor slug="inspiration">{t('title')}</HelpAnchor>
            </h1>
            <p className="text-sm text-gray-500">{t('description')}</p>
          </div>
          {primaryCta?.action === 'inspiration:new' && (
            <Link
              href="/inspiration/new"
              className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {t('shareNew')}
            </Link>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/inspiration"
            preserveParams={{
              category: activeCategory || undefined,
              platform: activePlatform || undefined,
              q: activeQ || undefined,
            }}
            ariaLabel="Inspiration filters"
            heading="Filters"
            mobileSummary="Filters"
            groups={[
              {
                id: 'category',
                label: 'Category',
                mode: 'single',
                queryKey: 'category',
                options: PROBLEM_CATEGORIES.map((cat) => ({
                  slug: cat,
                  label: CATEGORY_LABELS[cat] ?? cat,
                })),
                active: activeCategory || undefined,
                allLabel: t('filters.allCategories'),
              },
              {
                id: 'platform',
                label: 'Platform',
                mode: 'single',
                queryKey: 'platform',
                options: Object.entries(PLATFORM_LABELS).map(([val, label]) => ({
                  slug: val,
                  label,
                })),
                active: activePlatform || undefined,
                allLabel: t('filters.allPlatforms'),
              },
            ]}
          />

          <main className="min-w-0 flex-1">
            {/* Search */}
            <form method="GET" className="mb-6 flex gap-3">
              {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
              {activePlatform && <input type="hidden" name="platform" value={activePlatform} />}
              <input
                type="search"
                name="q"
                defaultValue={activeQ}
                placeholder={t('filters.searchPlaceholder')}
                className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                Search
              </button>
            </form>

            {/* Grid */}
            {inspirations.length === 0 ? (
              <div className="flex min-h-[30vh] flex-col items-center justify-center py-16 text-center">
                <p className="mb-4 text-sm text-gray-500">{t('emptyState')}</p>
                <Link
                  href="/inspiration/new"
                  className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
                >
                  {t('shareNew')}
                </Link>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="list">
                {inspirations.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/inspiration/${item.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-lg border border-gray-100 bg-white transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                    >
                      {item.source_thumbnail_url ? (
                        <div className="relative h-36 overflow-hidden bg-gray-100">
                          <Image
                            src={item.source_thumbnail_url}
                            alt={item.title}
                            fill
                            className="object-cover transition-transform group-hover:scale-105"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          />
                        </div>
                      ) : (
                        <div className="flex h-36 items-center justify-center bg-gray-50">
                          <span className="text-xs text-gray-400">
                            {PLATFORM_LABELS[item.source_platform] ?? item.source_platform}
                          </span>
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-4">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            {PLATFORM_LABELS[item.source_platform] ?? item.source_platform}
                          </span>
                          <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                            {t('card.verifiedBadge')}
                          </span>
                        </div>
                        <h2 className="mb-1 line-clamp-2 text-sm font-semibold text-gray-900 group-hover:text-indigo-900">
                          {item.title}
                        </h2>
                        <p className="mb-3 line-clamp-2 flex-1 text-xs text-gray-500">
                          {item.body}
                        </p>
                        <div className="mt-auto flex flex-wrap gap-1">
                          {item.applicable_categories.slice(0, 2).map((cat) => (
                            <span
                              key={cat}
                              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500"
                            >
                              {CATEGORY_LABELS[cat] ?? cat}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
