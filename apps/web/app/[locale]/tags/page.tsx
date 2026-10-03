import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Hash } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { POPULAR_TAGS, type TagWithCount } from '@/lib/popular-tags';
import { AddTagSection } from './_components/AddTagSection';

export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'tags' });
  const canonical = `/${locale}/tags`;
  return {
    title: t('meta.title'),
    description: t('meta.description'),
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/tags' },
    },
    openGraph: {
      title: t('meta.title'),
      description: t('meta.description'),
      url: canonical,
      type: 'website',
      locale,
    },
  };
}

const POPULAR_SLUGS = new Set(POPULAR_TAGS.map((t) => t.slug));
const POPULAR_CATEGORY_BY_SLUG = new Map(POPULAR_TAGS.map((t) => [t.slug, t.category]));

type TagRow = { canonical_tag: string; usage_count: number | null; category: string | null };

async function fetchTagsFromRegistry(): Promise<TagWithCount[] | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('tag_registry')
      .select('canonical_tag, usage_count, category')
      .eq('status', 'active')
      .order('usage_count', { ascending: false })
      .limit(60);

    if (error || !data || data.length === 0) return null;

    return (data as TagRow[]).map((row) => ({
      slug: row.canonical_tag,
      label: row.canonical_tag,
      category: row.category ?? POPULAR_CATEGORY_BY_SLUG.get(row.canonical_tag) ?? 'other',
      count: row.usage_count ?? 0,
    }));
  } catch {
    return null;
  }
}

function buildFallback(): TagWithCount[] {
  return POPULAR_TAGS.map((t) => ({
    slug: t.slug,
    label: t.slug,
    category: t.category,
    count: 0,
  }));
}

const CATEGORY_ORDER: Array<TagWithCount['category']> = [
  'environment',
  'food',
  'health',
  'education',
  'safety',
  'infra',
  'governance',
  'people',
  'area',
  'other',
];

export default async function TagsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'tags' });

  const fromDb = await fetchTagsFromRegistry();
  const tags = fromDb && fromDb.length > 0 ? fromDb : buildFallback();
  const sourceFromDb = fromDb !== null && fromDb.length > 0;

  // Group by category, preserving the curated order. Tags from the DB that
  // don't match a known category fall into 'other' so the UI never breaks.
  const grouped = new Map<string, TagWithCount[]>();
  for (const cat of CATEGORY_ORDER) grouped.set(cat, []);
  for (const tag of tags) {
    const cat = CATEGORY_ORDER.includes(tag.category as TagWithCount['category'])
      ? tag.category
      : 'other';
    grouped.get(cat)!.push(tag);
  }

  return (
    <div className="bg-white text-gray-900">
      <section className="border-b border-gray-100 bg-gradient-to-b from-emerald-50/40 to-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-900">
            <Hash className="h-3 w-3" aria-hidden="true" />
            {t('eyebrow')}
          </p>
          <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t('title')}
          </h1>
          <p className="mb-2 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {t('lead')}
          </p>
          <p className="text-sm text-gray-500">
            {sourceFromDb
              ? t('sourceFromDb', { count: tags.length })
              : t('sourceFallback', { count: tags.length })}
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
          {CATEGORY_ORDER.map((cat) => {
            const list = grouped.get(cat) ?? [];
            if (list.length === 0) return null;
            return (
              <div key={cat}>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
                  {t(`categories.${cat}`)}
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {list.map((tag) => (
                    <li key={tag.slug}>
                      <Link
                        href={`/tags/${tag.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                      >
                        <Hash className="h-3 w-3 text-gray-400" aria-hidden="true" />
                        <span>{tag.slug}</span>
                        {tag.count > 0 && (
                          <span className="rounded-full bg-gray-100 px-1.5 text-xs font-medium text-gray-600">
                            {tag.count}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <h2 className="mb-3 text-xl font-bold tracking-tight">{t('cta.title')}</h2>
          <p className="mb-6 text-gray-600">{t('cta.body')}</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AddTagSection />
            <Link
              href="/problem-categories"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-200 px-5 py-3 text-sm font-medium text-gray-800 hover:bg-white"
            >
              {t('cta.browseCategories')}
            </Link>
            <Link
              href="/problems/new"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {t('cta.reportProblem')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
