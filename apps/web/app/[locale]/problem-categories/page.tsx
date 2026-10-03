import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { ChevronRight, Tag } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getCategoryContent, CURATED_CATEGORY_SLUGS } from '@/lib/category-content';
import {
  fetchTopLevelCategories,
  fetchSubCategories,
  type TopLevelCategory,
  type SubCategory,
} from '@/lib/hub/queries';
import { AddCategorySection } from './_components/AddCategorySection';

export const personas = PERSONA_KEYS;

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'problemCategories' });
  const canonical = `/${locale}/problem-categories`;
  return {
    title: t('meta.title'),
    description: t('meta.description'),
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/problem-categories' },
    },
    openGraph: {
      title: t('meta.title'),
      description: t('meta.description'),
      url: canonical,
      type: 'website',
      locale,
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta.title'),
      description: t('meta.description'),
    },
  };
}

// Fetch sub-categories for all top-level categories in parallel.
async function fetchAllSubCategories(
  categories: TopLevelCategory[],
): Promise<Map<string, SubCategory[]>> {
  const results = await Promise.all(
    categories.map((cat) => fetchSubCategories(cat.id).then((subs) => [cat.id, subs] as const)),
  );
  return new Map(results);
}

export default async function ProblemCategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'problemCategories' });

  // Fetch categories from DB; fall back to the curated editorial slugs so the
  // page renders even if the DB is empty (e.g. local dev without seeds).
  let categories: TopLevelCategory[] = await fetchTopLevelCategories();

  if (categories.length === 0) {
    // Fallback: render from the editorial map only (no hub links for unknown slugs).
    categories = CURATED_CATEGORY_SLUGS.map((slug, i) => {
      const c = getCategoryContent(slug)!;
      return { id: slug, slug, label: c.label_en, icon: c.icon, displayOrder: i * 10 };
    });
  }

  const subMap = await fetchAllSubCategories(categories);

  return (
    <div className="bg-[rgb(var(--background))] text-[rgb(var(--foreground))]">
      {/* Hero */}
      <section className="border-b border-[rgb(var(--border))] bg-gradient-to-b from-emerald-50/40 to-[rgb(var(--background))]">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="mb-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-900">
            {t('eyebrow')}
          </p>
          <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t('title')}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[rgb(var(--muted-foreground))] sm:text-lg">
            {t('lead')}
          </p>
        </div>
      </section>

      {/* Category grid — DB-driven */}
      <section>
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const editorial = getCategoryContent(cat.slug);
              const subs = subMap.get(cat.id) ?? [];
              return (
                <li
                  key={cat.id}
                  className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-5 shadow-sm"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-[rgb(var(--foreground))]">
                      <Link
                        href={`/categories/${cat.slug}`}
                        locale={locale}
                        className="hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                      >
                        {cat.label}
                      </Link>
                    </h2>
                    <Link
                      href={`/categories/${cat.slug}`}
                      locale={locale}
                      aria-label={`View ${cat.label} hub`}
                      className="text-emerald-700 hover:text-emerald-900"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  {editorial?.one_liner_en && (
                    <p className="mb-3 text-xs leading-relaxed text-[rgb(var(--muted-foreground))]">
                      {editorial.one_liner_en}
                    </p>
                  )}

                  {subs.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {subs.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            href={`/categories/${sub.slug}`}
                            locale={locale}
                            className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--muted))] px-2.5 py-1 text-xs text-[rgb(var(--foreground))] hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                          >
                            <Tag
                              className="h-2.5 w-2.5 text-[rgb(var(--muted-foreground))]"
                              aria-hidden="true"
                            />
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[rgb(var(--muted-foreground))]">{t('noSubsYet')}</p>
                  )}

                  {/* /problems?category= filter link preserved for backwards compat */}
                  <div className="mt-3 border-t border-[rgb(var(--border))] pt-3">
                    <Link
                      href={{ pathname: '/problems', query: { category: cat.slug } }}
                      locale={locale}
                      className="text-xs text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                    >
                      Browse problems →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Can't find CTA */}
      <section className="border-t border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <h2 className="mb-3 text-xl font-bold tracking-tight">{t('cantFind.title')}</h2>
          <p className="mb-6 text-[rgb(var(--muted-foreground))]">{t('cantFind.body')}</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AddCategorySection />
            <Link
              href="/problems/new"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {t('cantFind.cta')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
