import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, BadgeCheck, CalendarDays, IndianRupee, Layers, ListChecks } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { buildOg } from '@/lib/seo/og';
import { BlueprintCard, type BlueprintCardData } from '@/components/blueprint-card';
import { CollectionCard } from '@/components/collection-card';
import { CollectionEditLauncher } from '@/components/collection-edit-launcher';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

type RouteParams = { locale: string; slug: string };

async function loadCollection(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from('blueprint_collections')
    .select('id, slug, title, description_md, status, position')
    .eq('slug', slug)
    .maybeSingle();
  return data as {
    id: string;
    slug: string;
    title: string;
    description_md: string | null;
    status: string;
    position: number;
  } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const collection = await loadCollection(slug);
  const title = collection?.title ?? 'Collection';
  const path = `/solution-marketplace/collections/${slug}`;
  const og = buildOg({
    type: 'page',
    title,
    description:
      collection?.description_md?.slice(0, 200) ??
      'A curated bundle of Solution Blueprints on SevaPremi.',
    locale,
    path,
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, path),
      languages: { 'en-IN': localisedPath('en', path) },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'website' },
  };
}

type CardRow = {
  content_id: string;
  slug: string;
  title: string | null;
  tagline: string | null;
  author_username: string | null;
  is_verified: boolean | null;
  action_circle_count: number | null;
  adopted_count: number | null;
  pricing_mode: string | null;
  price_paise: number | null;
  estimated_duration_days: number | null;
};

function formatLakhAware(n: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)}`;
}

export default async function SolutionCollectionDetailPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const collection = await loadCollection(slug);
  // RLS returns the row to anon only when active; editorial may see drafts.
  if (!collection) notFound();
  const isActive = collection.status === 'active';
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const canEdit = await isContentAdmin(supabase, user?.id);

  // Ordered items → content ids.
  const { data: itemRows } = await supabase
    .from('blueprint_collection_items')
    .select('blueprint_content_id, position')
    .eq('collection_id', collection.id)
    .order('position', { ascending: true });
  const orderedIds = (
    (itemRows ?? []) as Array<{ blueprint_content_id: string; position: number }>
  ).map((r) => r.blueprint_content_id);

  let cards: BlueprintCardData[] = [];
  let editItems: { content_id: string; slug: string; title: string }[] = [];
  // Kit-level stats (setup range + starting budget) from the blueprint details.
  let durationMin: number | null = null;
  let durationMax: number | null = null;
  let budgetFrom: number | null = null;
  let verifiedCount = 0;

  if (orderedIds.length > 0) {
    const { data: cardRows } = await supabase
      .from('blueprint_card_view')
      .select(
        'content_id, slug, title, tagline, author_username, is_verified, action_circle_count, adopted_count, pricing_mode, price_paise, estimated_duration_days',
      )
      .in('content_id', orderedIds)
      .eq('workflow_state', 'active');
    const byId = new Map(((cardRows ?? []) as CardRow[]).map((r) => [r.content_id, r]));

    // First tags_cache entry per blueprint drives the card's tinted cover.
    const { data: tagRows } = await supabase
      .from('content')
      .select('id, tags_cache')
      .in('id', orderedIds);
    const tagById = new Map(
      ((tagRows ?? []) as Array<{ id: string; tags_cache: string[] | null }>).map((r) => [
        r.id,
        r.tags_cache?.[0] ?? null,
      ]),
    );

    const orderedRows = orderedIds
      .map((id) => byId.get(id))
      .filter((r): r is CardRow => Boolean(r));
    cards = orderedRows.map((r) => ({
      slug: r.slug,
      title: r.title ?? r.slug,
      tagline: r.tagline,
      authorUsername: r.author_username,
      coverTag: tagById.get(r.content_id) ?? null,
      durationDays: r.estimated_duration_days,
      isVerified: Boolean(r.is_verified),
      actionCircleCount: r.action_circle_count ?? 0,
      adoptedCount: r.adopted_count ?? 0,
      pricingMode: (r.pricing_mode as BlueprintCardData['pricingMode']) ?? null,
      pricePaise: r.price_paise,
    }));
    editItems = orderedRows.map((r) => ({
      content_id: r.content_id,
      slug: r.slug,
      title: r.title ?? r.slug,
    }));
    verifiedCount = orderedRows.filter((r) => r.is_verified).length;

    const { data: detailRows } = await supabase
      .from('solution_blueprint_details')
      .select('content_id, estimated_duration_days, estimated_cost_inr_min')
      .in('content_id', orderedIds);
    for (const d of (detailRows ?? []) as Array<{
      estimated_duration_days: number | null;
      estimated_cost_inr_min: number | null;
    }>) {
      if (d.estimated_duration_days != null) {
        durationMin =
          durationMin == null
            ? d.estimated_duration_days
            : Math.min(durationMin, d.estimated_duration_days);
        durationMax =
          durationMax == null
            ? d.estimated_duration_days
            : Math.max(durationMax, d.estimated_duration_days);
      }
      if (d.estimated_cost_inr_min != null) {
        budgetFrom =
          budgetFrom == null
            ? d.estimated_cost_inr_min
            : Math.min(budgetFrom, d.estimated_cost_inr_min);
      }
    }
  }

  // Sibling collections for the bottom rail.
  const { data: siblingRows } = await supabase
    .from('blueprint_collections')
    .select('id, slug, title, description_md')
    .eq('status', 'active')
    .neq('id', collection.id)
    .order('position', { ascending: true })
    .limit(3);
  const siblings = (siblingRows ?? []) as Array<{
    id: string;
    slug: string;
    title: string;
    description_md: string | null;
  }>;
  const siblingCounts = new Map<string, number>();
  if (siblings.length > 0) {
    const { data: siblingItems } = await supabase
      .from('blueprint_collection_items')
      .select('collection_id')
      .in(
        'collection_id',
        siblings.map((s) => s.id),
      );
    for (const it of (siblingItems ?? []) as Array<{ collection_id: string }>) {
      siblingCounts.set(it.collection_id, (siblingCounts.get(it.collection_id) ?? 0) + 1);
    }
  }

  const descriptionParas = (collection.description_md ?? '')
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${collection.title} · SevaPremi`,
    description: collection.description_md ?? undefined,
    url: `${BASE_URL}${localisedPath(locale, `/solution-marketplace/collections/${collection.slug}`)}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: cards.length,
      itemListElement: cards.slice(0, 20).map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.title,
        url: `${BASE_URL}${localisedPath(locale, `/solution-blueprints/${c.slug}`)}`,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/solution-marketplace/collections"
            className="text-ink-muted hover:text-ink focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All collections
          </Link>
          {canEdit && (
            <CollectionEditLauncher
              collectionId={collection.id}
              locale={locale}
              initial={{
                slug: collection.slug,
                title: collection.title,
                description_md: collection.description_md,
                status: collection.status,
                position: collection.position,
              }}
              initialItems={editItems}
            />
          )}
        </div>

        {!isActive && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            This collection isn&apos;t published yet — only editorial can see this preview.
          </p>
        )}

        {/* ── Hero band ──────────────────────────────────────────────────── */}
        <header className="bg-surface-sunken mt-5 rounded-3xl p-6 sm:p-10">
          <p className="text-saffron-700 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Curated collection
          </p>
          <h1 className="font-display text-ink text-title-lg sm:text-display mt-3 max-w-3xl font-bold tracking-tight">
            {collection.title}
          </h1>
          <div className="mt-4 max-w-3xl space-y-3">
            {descriptionParas.map((p, i) => (
              <p
                key={`${i}-${p.slice(0, 16)}`}
                className="text-ink-muted text-base leading-relaxed"
              >
                {p}
              </p>
            ))}
          </div>

          {cards.length > 0 && (
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
              <div className="flex items-center gap-2">
                <ListChecks className="text-saffron-700 h-4 w-4" aria-hidden="true" />
                <dt className="sr-only">Blueprints in this collection</dt>
                <dd className="text-ink font-semibold">
                  {cards.length} {cards.length === 1 ? 'blueprint' : 'blueprints'}
                </dd>
              </div>
              {verifiedCount > 0 && (
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <dt className="sr-only">Expert-verified blueprints</dt>
                  <dd className="text-ink font-semibold">{verifiedCount} expert-verified</dd>
                </div>
              )}
              {durationMin != null && durationMax != null && (
                <div className="flex items-center gap-2">
                  <CalendarDays className="text-saffron-700 h-4 w-4" aria-hidden="true" />
                  <dt className="sr-only">Setup time range</dt>
                  <dd className="text-ink font-semibold">
                    {durationMin === durationMax
                      ? `~${durationMin}-day setups`
                      : `${durationMin}–${durationMax} day setups`}
                  </dd>
                </div>
              )}
              {budgetFrom != null && (
                <div className="flex items-center gap-2">
                  <IndianRupee className="text-saffron-700 h-4 w-4" aria-hidden="true" />
                  <dt className="sr-only">Budgets from</dt>
                  <dd className="text-ink font-semibold">
                    Budgets from {formatLakhAware(budgetFrom)}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </header>

        {/* ── Blueprints, in the curator's order ─────────────────────────── */}
        <section aria-labelledby="collection-blueprints" className="mt-10">
          <h2 id="collection-blueprints" className="sr-only">
            Blueprints in this collection
          </h2>
          {cards.length === 0 ? (
            <p className="bg-surface-sunken text-ink-muted border-border rounded-2xl border border-dashed p-8 text-center text-sm">
              No published blueprints in this collection yet.
            </p>
          ) : (
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {cards.map((card, i) => (
                <li key={card.slug} className="relative">
                  <span
                    className="font-display text-ink pointer-events-none absolute left-2 top-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/95 px-1.5 text-xs font-bold tabular-nums shadow-sm ring-1 ring-black/5"
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <BlueprintCard card={card} />
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* ── How to use this kit ────────────────────────────────────────── */}
        {cards.length > 0 && (
          <section
            aria-labelledby="how-to-use"
            className="bg-surface-raised mt-12 rounded-3xl p-6 shadow-sm ring-1 ring-black/5 sm:p-8"
          >
            <h2
              id="how-to-use"
              className="font-display text-ink text-heading-lg font-bold tracking-tight"
            >
              How to use this collection
            </h2>
            <ol className="mt-5 grid gap-5 sm:grid-cols-3" role="list">
              {[
                {
                  title: 'Pick your first blueprint',
                  body: 'Start from the one your residents raise most often — the order above is a sensible default, not a rule.',
                },
                {
                  title: 'Start an Action Circle',
                  body: 'Every blueprint page has a Start button that pre-fills a new Action Circle with that methodology as its anchor.',
                },
                {
                  title: 'Stack the next one',
                  body: 'Blueprints in a collection are chosen to compound — the trust and volunteers from your first win carry into the second.',
                },
              ].map((step, i) => (
                <li key={step.title} className="flex gap-3.5">
                  <span
                    className="bg-sevapremi-saffronRule/10 text-saffron-700 font-display inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-ink text-sm font-semibold">{step.title}</h3>
                    <p className="text-ink-muted mt-1 text-sm leading-relaxed">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* ── More collections ───────────────────────────────────────────── */}
        {siblings.length > 0 && (
          <section aria-labelledby="more-collections" className="mt-12">
            <div className="mb-5 flex items-center gap-2.5">
              <span
                className="bg-sevapremi-saffronRule h-6 w-1.5 shrink-0 rounded-full"
                aria-hidden="true"
              />
              <h2
                id="more-collections"
                className="font-display text-ink text-heading sm:text-heading-lg font-bold tracking-tight"
              >
                More collections
              </h2>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {siblings.map((s) => (
                <li key={s.slug}>
                  <CollectionCard
                    card={{
                      slug: s.slug,
                      title: s.title,
                      description: s.description_md,
                      count: siblingCounts.get(s.id) ?? 0,
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
