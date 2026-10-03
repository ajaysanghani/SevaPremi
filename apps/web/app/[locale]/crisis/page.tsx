import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import Link from 'next/link';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';

export const personas: PersonaKey[] = ['sevapremi', 'expert'];

export const revalidate = 300;

const CATEGORY_LABELS: Record<string, string> = {
  mental_health: 'Mental Health',
  public_health: 'Public Health',
  child_safety: 'Child Safety',
  environmental_disaster: 'Environmental Disaster',
  women_safety: 'Women Safety',
  other: 'Emergency',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'crisis.index' });

  const og = buildOg({
    type: 'page',
    title: t('title'),
    description: t('description'),
    locale,
    path: `/crisis`,
  });

  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/crisis`,
      languages: {
        'en-IN': `/en/crisis`,
      },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'website',
    },
  };
}

type CrisisRow = {
  id: string;
  slug: string;
  category: string;
  title_i18n: Record<string, string>;
  declared_at: string | null;
  closed_at: string | null;
};

export default async function CrisisIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('crisis.index');

  const supabase = await createClient();
  const { data } = await supabase
    .from('crisis_events')
    .select('id, slug, category, title_i18n, declared_at, closed_at')
    .is('closed_at', null)
    .order('declared_at', { ascending: false })
    .limit(50);

  const rows = (data ?? []) as CrisisRow[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: t('title'),
    description: t('description'),
    itemListElement: rows.map((row, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `https://sevapremi.com/${locale}/crisis/${row.slug}`,
      name: row.title_i18n[locale] ?? row.title_i18n['en'] ?? row.slug,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="mb-2 text-2xl font-semibold text-[rgb(var(--foreground))]">{t('title')}</h1>
        <p className="mb-8 text-sm text-[rgb(var(--muted-foreground))]">{t('description')}</p>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/40 px-5 py-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
            {t('empty')}
          </div>
        ) : (
          <ul
            className="divide-y divide-[rgb(var(--border))] rounded-lg border border-[rgb(var(--border))]"
            role="list"
          >
            {rows.map((row) => {
              const title = row.title_i18n[locale] ?? row.title_i18n['en'] ?? row.slug;
              const categoryLabel =
                CATEGORY_LABELS[row.category] ?? row.category.replace(/_/g, ' ');
              const declaredAt = row.declared_at
                ? new Date(row.declared_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : null;
              return (
                <li key={row.id} className="px-5 py-4">
                  <Link
                    href={`/crisis/${row.slug}`}
                    className="flex flex-col gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-600))] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 dark:bg-red-950/30 dark:text-red-400">
                        {categoryLabel}
                      </span>
                      <span className="font-medium text-[rgb(var(--foreground))]">{title}</span>
                      {declaredAt && (
                        <span className="text-xs text-[rgb(var(--muted-foreground))]">
                          {declaredAt}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-medium text-[rgb(var(--brand-600))]">
                      {t('viewDetails')} →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
