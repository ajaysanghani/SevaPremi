import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Layers } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import { CollectionCard } from '@/components/collection-card';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { buttonVariants } from '@sevapremi/ui';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Solution Collections',
    description:
      'Curated bundles of Solution Blueprints — themed playbooks editorial has grouped for a moment, a season, or a kind of locality.',
    locale,
    path: '/solution-marketplace/collections',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, '/solution-marketplace/collections'),
      languages: { 'en-IN': localisedPath('en', '/solution-marketplace/collections') },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'website' },
  };
}

type CollectionRow = {
  id: string;
  slug: string;
  title: string;
  description_md: string | null;
};

export default async function SolutionCollectionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  // RLS exposes only status='active' collections to anon.
  const { data: rows } = await supabase
    .from('blueprint_collections')
    .select('id, slug, title, description_md')
    .eq('status', 'active')
    .order('position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(60);
  const collections = (rows ?? []) as CollectionRow[];

  // Item counts in one query (no N+1).
  const countByCollection = new Map<string, number>();
  if (collections.length > 0) {
    const { data: itemRows } = await supabase
      .from('blueprint_collection_items')
      .select('collection_id')
      .in(
        'collection_id',
        collections.map((c) => c.id),
      );
    for (const it of (itemRows ?? []) as Array<{ collection_id: string }>) {
      countByCollection.set(it.collection_id, (countByCollection.get(it.collection_id) ?? 0) + 1);
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solution Collections · SevaPremi',
    description: 'Curated bundles of Solution Blueprints.',
    url: `${BASE_URL}${localisedPath(locale, '/solution-marketplace/collections')}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: collections.length,
      itemListElement: collections.slice(0, 20).map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.title,
        url: `${BASE_URL}${localisedPath(locale, `/solution-marketplace/collections/${c.slug}`)}`,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <header className="max-w-2xl">
          <p className="text-saffron-700 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Collections
          </p>
          <h1 className="font-display text-ink text-title-lg sm:text-display mt-3 font-bold tracking-tight">
            Curated kits for the moment you&apos;re in.
          </h1>
          <p className="text-ink-muted mt-4 text-base leading-relaxed sm:text-lg">
            Editorial bundles of Solution Blueprints — a season to prepare for, a kind of locality,
            a first 90 days. Start from the set that fits where you are.
          </p>
        </header>

        <section aria-labelledby="collections-list" className="mt-10">
          <h2 id="collections-list" className="sr-only">
            Collections
          </h2>
          {collections.length === 0 ? (
            <div className="bg-surface-sunken border-border flex min-h-[28vh] flex-col items-center justify-center rounded-2xl border border-dashed p-8 text-center">
              <p className="text-ink mb-1 text-sm font-medium">No collections published yet.</p>
              <p className="text-ink-muted mb-5 max-w-md text-sm">
                In the meantime, browse every Solution Blueprint and filter to what fits your
                locality.
              </p>
              <Link
                href="/solution-blueprints"
                className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
              >
                Browse all blueprints
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {collections.map((c) => (
                <li key={c.slug}>
                  <CollectionCard
                    card={{
                      slug: c.slug,
                      title: c.title,
                      description: c.description_md,
                      count: countByCollection.get(c.id) ?? 0,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <SectionCrossLinks current="template" />
      </div>
    </>
  );
}
