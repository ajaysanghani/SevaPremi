import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  BadgeCheck,
  FileText,
  Sparkles,
  Lightbulb,
  SearchCheck,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { buildOg } from '@/lib/seo/og';
import { BlueprintCard, type BlueprintCardData } from '@/components/blueprint-card';
import { CollectionCard } from '@/components/collection-card';
import { FacetCard } from '@/components/facet-card';
import { facetCardFromRow, type FacetProfileRow } from '@/lib/marketplace/facet-display';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { SectionHeader, buttonVariants } from '@sevapremi/ui';
import type { PersonaKey } from '@sevapremi/validators';
import { MarketplaceViewedTracker } from './_components/MarketplaceViewedTracker';
import { MarketplaceSearchBox } from './_components/MarketplaceSearchBox';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

// The umbrella serves everyone who comes to *see solutions* and act on them:
// leaders adopt, experts verify, innovators showcase, influencers amplify.
export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'innovator', 'influencer'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const og = buildOg({
    type: 'page',
    title: 'Solution Marketplace',
    description:
      'See proven Solution Blueprints, the experts who verify them, and the innovators behind them — then join an Action Circle applying one, or start your own.',
    locale,
    path: '/solution-marketplace',
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, '/solution-marketplace'),
      languages: { 'en-IN': localisedPath('en', '/solution-marketplace') },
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

const HOW_IT_CONNECTS = [
  {
    icon: SearchCheck,
    title: 'Find what works',
    body: 'Browse blueprints proven in real localities — costed, step-by-step, and expert-verified.',
  },
  {
    icon: FileText,
    title: 'Read the blueprint',
    body: 'Each one covers the strategy, team, budget and risks — not just the inspiring photo.',
  },
  {
    icon: Target,
    title: 'Run it near you',
    body: 'Start an Action Circle with the blueprint as its anchor, or join one already applying it.',
  },
] as const;

export default async function SolutionMarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  // Featured Blueprints rail — reads the security_invoker blueprint_card_view, so
  // anon sees only public, visible blueprints. Most-applied first, then most-adopted.
  const { data: rows } = await supabase
    .from('blueprint_card_view')
    .select(
      'content_id, slug, title, tagline, author_username, is_verified, action_circle_count, adopted_count, pricing_mode, price_paise, estimated_duration_days',
    )
    .eq('workflow_state', 'active')
    .order('action_circle_count', { ascending: false })
    .order('adopted_count', { ascending: false })
    .limit(6);

  const cardRows = (rows ?? []) as CardRow[];

  // First tags_cache entry per blueprint drives the card's tinted cover.
  const tagById = new Map<string, string | null>();
  if (cardRows.length > 0) {
    const { data: tagRows } = await supabase
      .from('content')
      .select('id, tags_cache')
      .in(
        'id',
        cardRows.map((r) => r.content_id),
      );
    for (const r of (tagRows ?? []) as Array<{ id: string; tags_cache: string[] | null }>) {
      tagById.set(r.id, r.tags_cache?.[0] ?? null);
    }
  }

  const featured: BlueprintCardData[] = cardRows.map((r) => ({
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

  // Live marketplace stats for the hero strip (head-only count queries).
  const [
    { count: blueprintCount },
    { count: verifiedCount },
    { count: expertCount },
    { count: innovatorCount },
  ] = await Promise.all([
    supabase
      .from('blueprint_card_view')
      .select('content_id', { count: 'exact', head: true })
      .eq('workflow_state', 'active'),
    supabase
      .from('blueprint_card_view')
      .select('content_id', { count: 'exact', head: true })
      .eq('workflow_state', 'active')
      .eq('is_verified', true),
    supabase
      .from('profile_facets')
      .select('profile_id', { count: 'exact', head: true })
      .eq('facet_kind', 'expert')
      .eq('status', 'listed'),
    supabase
      .from('profile_facets')
      .select('profile_id', { count: 'exact', head: true })
      .eq('facet_kind', 'innovator')
      .eq('status', 'listed'),
  ]);

  const stats = [
    { value: blueprintCount ?? 0, label: 'Solution Blueprints', icon: FileText },
    { value: verifiedCount ?? 0, label: 'expert-verified', icon: BadgeCheck },
    { value: expertCount ?? 0, label: 'experts on call', icon: ShieldCheck },
    { value: innovatorCount ?? 0, label: 'innovators behind them', icon: Lightbulb },
  ].filter((s) => s.value > 0);

  // Featured experts rail — listed expert facets, featured first (RLS exposes only
  // status='listed' to anon). Never selects created_by.
  const { data: expertRows } = await supabase
    .from('profile_facets')
    .select(
      'profile_id, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)',
    )
    .eq('facet_kind', 'expert')
    .eq('status', 'listed')
    .order('featured', { ascending: false })
    .order('sort_position', { ascending: true })
    .limit(3);
  const featuredExperts = ((expertRows ?? []) as unknown as FacetProfileRow[])
    .map(facetCardFromRow)
    .filter((c): c is NonNullable<typeof c> => c !== null);

  // Featured innovators rail — same shape as experts, facet_kind='innovator'.
  const { data: innovatorRows } = await supabase
    .from('profile_facets')
    .select(
      'profile_id, headline, summary_md, tags, data, featured, profiles!inner(username, display_name, avatar_url)',
    )
    .eq('facet_kind', 'innovator')
    .eq('status', 'listed')
    .order('featured', { ascending: false })
    .order('sort_position', { ascending: true })
    .limit(3);
  const featuredInnovators = ((innovatorRows ?? []) as unknown as FacetProfileRow[])
    .map(facetCardFromRow)
    .filter((c): c is NonNullable<typeof c> => c !== null);

  // Featured collections rail — active collections, by position (RLS: active only).
  const { data: collectionRows } = await supabase
    .from('blueprint_collections')
    .select('id, slug, title, description_md')
    .eq('status', 'active')
    .order('position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(3);
  const featuredCollections = (collectionRows ?? []) as Array<{
    id: string;
    slug: string;
    title: string;
    description_md: string | null;
  }>;
  const collectionCounts = new Map<string, number>();
  if (featuredCollections.length > 0) {
    const { data: collectionItems } = await supabase
      .from('blueprint_collection_items')
      .select('collection_id')
      .in(
        'collection_id',
        featuredCollections.map((c) => c.id),
      );
    for (const it of (collectionItems ?? []) as Array<{ collection_id: string }>) {
      collectionCounts.set(it.collection_id, (collectionCounts.get(it.collection_id) ?? 0) + 1);
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solution Marketplace · SevaPremi',
    description:
      'Proven Solution Blueprints, the experts who verify them, and the innovators behind them.',
    url: `https://sevapremi.com${localisedPath(locale, '/solution-marketplace')}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MarketplaceViewedTracker locale={locale} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <header className="bg-surface-sunken relative overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="text-saffron-700 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Solution Marketplace
            </p>
            <h1 className="font-display text-ink text-display sm:text-display-lg mt-3 font-bold tracking-tight">
              See what works.
              <br />
              Then make it happen <span className="text-saffron-700">near you</span>.
            </h1>
            <p className="text-ink-muted mt-4 text-base leading-relaxed sm:text-lg">
              Problems show what&apos;s broken — Blueprints show what works. Each one is a costed,
              step-by-step methodology from a real locality, reviewed by domain experts and ready
              for your Action Circle to run.
            </p>
            <div className="mt-6">
              <MarketplaceSearchBox locale={locale} />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/solution-blueprints"
                className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
              >
                Browse all blueprints
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/solution-blueprints/new"
                className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })}
              >
                Author a blueprint
              </Link>
            </div>
          </div>

          {stats.length > 0 && (
            <dl className="mt-8 flex flex-wrap gap-x-7 gap-y-3 border-t border-black/5 pt-6">
              {stats.map((s) => (
                <div key={s.label} className="flex items-center gap-2.5">
                  <s.icon className="text-saffron-700 h-4 w-4 shrink-0" aria-hidden="true" />
                  <dd className="font-display text-ink text-lg font-bold leading-none">
                    {s.value}
                  </dd>
                  <dt className="text-ink-muted text-sm">{s.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </header>

        {/* ── Orientation strip: how the marketplace connects to action ── */}
        <section aria-label="How the marketplace works" className="mt-8">
          <ol className="grid gap-4 sm:grid-cols-3" role="list">
            {HOW_IT_CONNECTS.map((step, i) => (
              <li
                key={step.title}
                className="bg-surface-raised flex gap-3.5 rounded-2xl p-5 shadow-sm ring-1 ring-black/5"
              >
                <span
                  className="bg-sevapremi-saffronRule/10 text-saffron-700 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  aria-hidden="true"
                >
                  <step.icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-ink text-sm font-semibold">
                    <span
                      className="text-saffron-700 font-display mr-1.5 font-bold"
                      aria-hidden="true"
                    >
                      {i + 1}.
                    </span>
                    {step.title}
                  </h2>
                  <p className="text-ink-muted mt-1 text-sm leading-relaxed">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Featured Collections rail — rendered only when editorial has published some. */}
        {featuredCollections.length > 0 && (
          <section aria-labelledby="featured-collections" className="mt-14">
            <SectionHeader
              tone="saffron"
              headingId="featured-collections"
              title="Start from a curated kit"
              subtitle="Editorial bundles for a season, a kind of locality, or a circle’s first 90 days."
              action={
                <Link
                  href="/solution-marketplace/collections"
                  className="text-brand-700 focus-visible:outline-ring text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  View all
                </Link>
              }
            />
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {featuredCollections.map((c) => (
                <li key={c.slug}>
                  <CollectionCard
                    card={{
                      slug: c.slug,
                      title: c.title,
                      description: c.description_md,
                      count: collectionCounts.get(c.id) ?? 0,
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Featured Blueprints rail */}
        <section aria-labelledby="featured-blueprints" className="mt-14">
          <SectionHeader
            tone="saffron"
            headingId="featured-blueprints"
            title="Blueprints localities are running"
            subtitle="Most-applied first — every card is a full costed methodology."
            action={
              <Link
                href="/solution-blueprints"
                className="text-brand-700 focus-visible:outline-ring text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                View all
              </Link>
            }
          />

          {featured.length === 0 ? (
            <div className="bg-surface-sunken border-border flex min-h-[28vh] flex-col items-center justify-center rounded-2xl border border-dashed p-8 text-center">
              <p className="text-ink mb-1 text-sm font-medium">No blueprints published yet.</p>
              <p className="text-ink-muted mb-5 max-w-md text-sm">
                Be the first to turn a proven approach into a reusable Solution Blueprint others can
                adopt in their locality.
              </p>
              <Link
                href="/solution-blueprints/new"
                className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
              >
                Author the first blueprint
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {featured.map((card) => (
                <li key={card.slug}>
                  <BlueprintCard card={card} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Featured experts rail — rendered only when experts have listed themselves. */}
        {featuredExperts.length > 0 && (
          <section aria-labelledby="featured-experts" className="mt-14">
            <SectionHeader
              tone="success"
              headingId="featured-experts"
              title="The experts who verify"
              subtitle="Domain specialists who review blueprints and guide the circles running them."
              action={
                <Link
                  href="/solution-experts"
                  className="text-brand-700 focus-visible:outline-ring text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  View all
                </Link>
              }
            />
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {featuredExperts.map((card) => (
                <li key={card.username}>
                  <FacetCard card={card} kind="expert" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Featured innovators rail — rendered only when innovators have listed themselves. */}
        {featuredInnovators.length > 0 && (
          <section aria-labelledby="featured-innovators" className="mt-14">
            <SectionHeader
              tone="saffron"
              headingId="featured-innovators"
              title="The innovators behind them"
              subtitle="Ventures whose tools and hardware power the blueprints on this marketplace."
              action={
                <Link
                  href="/solution-innovators"
                  className="text-brand-700 focus-visible:outline-ring text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  View all
                </Link>
              }
            />
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
              {featuredInnovators.map((card) => (
                <li key={card.username}>
                  <FacetCard card={card} kind="innovator" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Solvers cross-link — experts & innovators are two kinds of Solver;
            the full people/org directory lives at /solvers (P4.0 nav slice). */}
        <section
          aria-labelledby="meet-solvers"
          className="bg-surface-sunken mt-16 rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="meet-solvers"
                className="font-display text-ink text-heading-lg flex items-center gap-2 font-bold tracking-tight"
              >
                <Users className="text-saffron-700 h-5 w-5" aria-hidden="true" />
                Meet the Solvers
              </h2>
              <p className="text-ink-muted mt-2 max-w-2xl text-sm leading-relaxed">
                Experts and innovators are two kinds of Solver. Browse the full directory —
                individuals, NGOs, RWAs, schools, government bodies and more.
              </p>
            </div>
            <Link
              href="/solvers"
              className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })}
            >
              Browse all Solvers
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Become an X — contribution CTAs. All three are live. */}
        <section aria-labelledby="contribute" className="mt-14">
          <SectionHeader
            tone="primary"
            headingId="contribute"
            title="Share your work on the marketplace"
            subtitle="Author the methodologies, lend the expertise that verifies them, or showcase the innovation behind them."
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3" role="list">
            {[
              {
                icon: FileText,
                iconClass: 'bg-sevapremi-saffronRule/10 text-saffron-700',
                title: 'Author a blueprint',
                body: 'Turn a proven approach into a reusable methodology any locality can adopt.',
                href: '/solution-blueprints/new',
                cta: 'Start authoring',
              },
              {
                icon: ShieldCheck,
                iconClass: 'bg-success/10 text-success',
                title: 'Become an Expert',
                body: 'Verify blueprints and guide Action Circles in your domain.',
                href: '/solution-experts',
                cta: 'Browse experts',
              },
              {
                icon: Lightbulb,
                iconClass: 'bg-saffron-100 text-saffron-700',
                title: 'Showcase your innovation',
                body: 'Put the technology behind solutions in front of the people deploying them.',
                href: '/solution-innovators',
                cta: 'Browse innovators',
              },
            ].map((item) => (
              <li
                key={item.title}
                className="bg-surface-raised flex h-full flex-col rounded-2xl p-5 shadow-sm ring-1 ring-black/5"
              >
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.iconClass}`}
                  aria-hidden="true"
                >
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="font-display text-ink mt-3 text-base font-bold tracking-tight">
                  {item.title}
                </h3>
                <p className="text-ink-muted mt-1.5 text-sm leading-relaxed">{item.body}</p>
                <Link
                  href={item.href as never}
                  className="text-brand-700 focus-visible:outline-ring mt-auto inline-flex min-h-[44px] items-center gap-1 pt-4 text-sm font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <SectionCrossLinks current="template" />
      </div>
    </>
  );
}
