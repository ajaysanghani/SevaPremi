import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { HelpAnchor } from '@sevapremi/ui';
import { PERSONA_KEYS, PROBLEM_CATEGORIES, type ProblemCategory } from '@sevapremi/validators';
import { type StoryOutcome } from '@/lib/stories/sample-stories';
import { createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { PageLocationBar } from '@/components/page-location-bar';
import { FilterRail } from '@/components/filter-rail';

// Stories is the editorial corpus that closes the loop between problems,
// missions, and outcomes. Every persona reads stories — citizens for
// inspiration, experts for replication, donors for impact evidence — so
// the route declares the full persona set per hard rule 11.
export const personas = PERSONA_KEYS;

// Static fixture content for now; daily revalidate matches the other
// coming-soon-ish surfaces.
export const revalidate = 86400;

const OUTCOMES: ReadonlyArray<StoryOutcome> = ['success', 'in_progress', 'abandoned'];

// v2 story_details.kind (success/failure/interim) → the page's outcome vocab.
const KIND_TO_OUTCOME: Record<string, StoryOutcome> = {
  success: 'success',
  failure: 'abandoned',
  interim: 'in_progress',
};

type StoryCard = {
  slug: string;
  title: string;
  outcome: StoryOutcome;
  categorySlug: string;
  categoryLabel: string;
  categoryClass: string;
  locality: string;
  excerpt: string;
};

const OUTCOME_TINTS: Record<StoryOutcome, string> = {
  success: 'bg-emerald-100 text-emerald-800',
  in_progress: 'bg-amber-100 text-amber-800',
  abandoned: 'bg-gray-100 text-gray-700',
};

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'stories' });
  const canonical = `/${locale}/stories`;
  return {
    title: t('title'),
    description: t('intro'),
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/stories' },
    },
    openGraph: {
      title: `${t('title')} · SevaPremi`,
      description: t('intro'),
      url: canonical,
      type: 'website',
    },
  };
}

export default async function StoriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ outcome?: string; category?: string; submitted?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('stories');

  const filters = await searchParams;
  const submitted = filters.submitted === '1';
  const activeOutcome = (OUTCOMES as readonly string[]).includes(filters.outcome ?? '')
    ? (filters.outcome as StoryOutcome)
    : undefined;
  const activeCategory = (PROBLEM_CATEGORIES as readonly string[]).includes(filters.category ?? '')
    ? (filters.category as ProblemCategory)
    : undefined;

  const supabase = createPublicClient();
  const { data: storyRows } = await supabase
    .from('content')
    .select(
      `slug, content_i18n ( locale, title, body_md ),
       story_details!story_details_content_id_fkey ( kind ),
       localities ( name ),
       categories ( slug, label )`,
    )
    .eq('type', 'story')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(60);

  const stories: StoryCard[] = ((storyRows ?? []) as any[]).map((row) => {
    const allI18n: any[] = Array.isArray(row.content_i18n)
      ? row.content_i18n
      : row.content_i18n
        ? [row.content_i18n]
        : [];
    const i18n = allI18n.find((x) => x.locale === locale) ??
      allI18n.find((x) => x.locale === 'en') ??
      allI18n[0] ?? { title: '', body_md: '' };
    const sd = Array.isArray(row.story_details) ? row.story_details[0] : row.story_details;
    const loc = Array.isArray(row.localities) ? row.localities[0] : row.localities;
    const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const catSlug = (cat?.slug as string | null) ?? 'other';
    return {
      slug: row.slug,
      title: i18n.title ?? '',
      outcome: KIND_TO_OUTCOME[sd?.kind ?? 'success'] ?? 'success',
      categorySlug: catSlug,
      categoryLabel: (cat?.label as string | null) ?? CATEGORY_LABELS[catSlug] ?? 'Other',
      categoryClass: 'bg-gray-100 text-gray-700',
      locality: (loc?.name as string | null | undefined) ?? '',
      excerpt: (i18n.body_md ?? '')
        .replace(/[#*`_~]/g, '')
        .replace(/\n+/g, ' ')
        .slice(0, 200),
    };
  });

  const filtered = stories.filter((s) => {
    if (activeOutcome && s.outcome !== activeOutcome) return false;
    if (activeCategory && s.categorySlug !== activeCategory) return false;
    return true;
  });

  const outcomeCounts = new Map<StoryOutcome, number>();
  const categoryCounts = new Map<string, number>();
  for (const s of stories) {
    outcomeCounts.set(s.outcome, (outcomeCounts.get(s.outcome) ?? 0) + 1);
    categoryCounts.set(s.categorySlug, (categoryCounts.get(s.categorySlug) ?? 0) + 1);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${t('title')} · SevaPremi`,
    itemListElement: stories.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.title,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        {submitted && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <span aria-hidden="true">✓</span>
            <span>
              <strong>Story submitted!</strong> It&apos;s now under editorial review and will appear
              here once approved. Thank you for sharing.
            </span>
          </div>
        )}

        {/* ── Hero ── */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
              {t('eyebrow')}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t('title')}</h1>
            <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">{t('tagline')}</p>
            <p className="mt-4 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
              <HelpAnchor slug="success-story">{t('intro')}</HelpAnchor>
            </p>
          </div>
          <Link
            href="/stories/new"
            className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] shrink-0 items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            + Share a story
          </Link>
        </header>

        <PageLocationBar />

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/stories"
            preserveParams={{ outcome: activeOutcome, category: activeCategory }}
            ariaLabel={t('filter.ariaLabel')}
            heading={t('filter.heading')}
            mobileSummary={t('filter.heading')}
            groups={[
              {
                id: 'outcome',
                label: t('outcome.label'),
                mode: 'single',
                queryKey: 'outcome',
                options: OUTCOMES.map((o) => ({
                  slug: o,
                  label: t(`outcome.${o}` as never),
                  count: outcomeCounts.get(o) ?? 0,
                })),
                active: activeOutcome,
                totalCount: stories.length,
              },
              {
                id: 'category',
                label: t('categoryFilter.label'),
                mode: 'single',
                queryKey: 'category',
                options: PROBLEM_CATEGORIES.filter((c) => (categoryCounts.get(c) ?? 0) > 0).map(
                  (c) => ({
                    slug: c,
                    label: CATEGORY_LABELS[c] ?? c,
                    count: categoryCounts.get(c) ?? 0,
                  }),
                ),
                active: activeCategory,
                allLabel: t('categoryFilter.all'),
              },
            ]}
          />

          {/* ── Stories grid ── */}
          <section className="min-w-0 flex-1" aria-labelledby="stories-list-heading">
            <h2 id="stories-list-heading" className="sr-only">
              {t('title')}
            </h2>
            {filtered.length === 0 ? (
              <p className="mt-2 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
                {t('empty')}
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((story) => (
                  <li key={story.slug}>
                    <Link
                      href={`/stories/${story.slug}`}
                      className="group flex h-full flex-col rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-600))]"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${story.categoryClass}`}
                        >
                          {story.categoryLabel}
                        </span>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${OUTCOME_TINTS[story.outcome]}`}
                        >
                          {t(`outcome.${story.outcome}` as never)}
                        </span>
                      </div>
                      <h3 className="group-hover:text-brand-700 mt-2 text-sm font-semibold leading-snug text-gray-900">
                        {story.title}
                      </h3>
                      {story.locality && (
                        <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                          {story.locality}
                        </p>
                      )}
                      <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-[rgb(var(--foreground))]">
                        {story.excerpt}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
