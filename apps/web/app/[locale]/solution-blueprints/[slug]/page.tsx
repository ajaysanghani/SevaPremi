import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Link, routing } from '@/i18n/routing';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Copy,
  IndianRupee,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin, isSuperAdmin } from '@/lib/auth/roles';
import { BlueprintEditLauncher } from '@/components/blueprint-edit-launcher';
import { HelpAnchor, SectionHeader, buttonVariants, cn } from '@sevapremi/ui';
import { getCtas } from '@/lib/cta/registry';
import { buildOg } from '@/lib/seo/og';
import { renderMarkdown } from '@/lib/markdown';
import {
  BLUEPRINT_OUTLINE,
  ageBand,
  blueprintFacetRowsV1,
  formatPaise,
  isFacetedSectionKey,
  settlementFacet,
  type PersonaKey,
  type BlueprintListingPublic,
  type BlueprintNgoOptionPublic,
  type BlueprintInnovatorPublic,
} from '@sevapremi/validators';
import {
  ParticipationLensProvider,
  ParticipationLensControl,
} from '@/components/blueprint-participation-lens';
import { isBlueprintCheckoutEnabled } from '@/lib/blueprints/flags';
import { track } from '@sevapremi/analytics';
import {
  BlueprintOutlineRender,
  type StoredBlueprintSection,
} from '@/components/blueprint-outline-render';
import { AuthorActions } from './AuthorActions';
import { AuthorListingPanel } from './AuthorListingPanel';
import { AuthorNgoPanel } from './AuthorNgoPanel';
import { AuthorInnovatorPanel } from './AuthorInnovatorPanel';
import { BlueprintCheckout } from './BlueprintCheckout';
import { JoinCircleButton } from './JoinCircleButton';
import { StartCircleButton } from './StartCircleButton';
import { DetailLoginNudgeClient } from '../../_components/DetailLoginNudgeClient';

// Default locale (en) renders at the unprefixed path; non-default locales
// carry the /xx prefix. Matches the sitemap rule in apps/web/app/sitemap.ts.
function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert'];

// Pretty labels for tags_cache domain slugs (falls back to capitalised slug).
const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  groundwater: 'Groundwater',
  sanitation: 'Sanitation',
  health: 'Health',
  'mental-health': 'Mental Health',
  education: 'Education',
  safety: 'Public Safety',
  transport: 'Transport',
  mobility: 'Mobility',
  energy: 'Energy',
  solar: 'Solar',
  housing: 'Housing',
  construction: 'Construction',
  livelihood: 'Livelihood',
  environment: 'Environment',
  forestry: 'Forestry',
  marine: 'Marine',
  climate: 'Climate',
  disaster: 'Disaster Readiness',
  governance: 'Governance',
  rti: 'RTI',
  gender: 'Gender',
  nutrition: 'Nutrition',
  youth: 'Youth',
  recycling: 'Recycling',
  circular: 'Circular Economy',
  accessibility: 'Accessibility',
};

function tagLabel(slug: string): string {
  return (
    CATEGORY_LABELS[slug] ?? slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

type SolutionDetail = {
  id: string;
  slug: string;
  created_at: string;
  verified_at: string | null;
  title: string;
  body: string;
  methodology_md: string;
  materials_required: string[];
  tags: string[];
  estimated_duration_days: number | null;
  estimated_cost_inr_min: number | null;
  estimated_cost_inr_max: number | null;
  estimated_volunteers_min: number | null;
  inspired_by_post_id: string | null;
  inspired_by_slug: string | null;
  adopted_count: number;
};

function formatCostRange(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null;
  const fmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  if (min != null && max != null) {
    if (min === max) return `₹${fmt.format(min)}`;
    return `₹${fmt.format(min)}–₹${fmt.format(max)}`;
  }
  if (min != null) return `≥ ₹${fmt.format(min)}`;
  return `≤ ₹${fmt.format(max!)}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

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
      solution_blueprint_details!solution_blueprint_details_content_id_fkey ( status:workflow_state )
    `,
    )
    .eq('type', 'solution_blueprint')
    .eq('slug', slug)
    .single();

  if (!row) return { title: 'Solution Blueprint · SevaPremi' };

  const i18nList = Array.isArray(row.post_i18n)
    ? (row.post_i18n as Array<{ locale: string; title: string; body: string }>)
    : row.post_i18n
      ? [row.post_i18n as { locale: string; title: string; body: string }]
      : [];
  const i18n = i18nList.find((x) => x.locale === locale) ??
    i18nList.find((x) => x.locale === 'en') ??
    i18nList[0] ?? { title: '', body: '' };

  const og = buildOg({
    type: 'solution',
    slug: row.slug as string,
    title: i18n.title ?? 'Solution Blueprint',
    body: i18n.body,
    locale,
  });

  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, `/solution-blueprints/${slug}`),
      languages: {
        'en-IN': localisedPath('en', `/solution-blueprints/${slug}`),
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

export default async function SolutionBlueprintDetailPage({
  searchParams,
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  // P4.17: the participation lens reads its state here rather than via
  // `useSearchParams`, so a shared `?age=youth&place=village` link renders
  // already-filtered on the server — no Suspense bailout, no hydration flash,
  // and the crawler still receives every row because filtering is client-only.
  const sp = await searchParams;
  const lensAge = ageBand.safeParse(sp.age);
  const lensPlace = settlementFacet.safeParse(sp.place);

  const t = await getTranslations('solutions');

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('content')
    .select(
      `
      id, slug, created_at, author_id, tags_cache,
      post_i18n:content_i18n ( locale, title, body:body_md ),
      solution_blueprint_details!solution_blueprint_details_content_id_fkey (
        methodology_md, materials_required,
        estimated_duration_days,
        estimated_cost_inr_min, estimated_cost_inr_max,
        estimated_volunteers_min,
        inspired_by_post_id:inspired_by_content_id,
        status:workflow_state,
        verified_at,
        adopted_count
      )
    `,
    )
    .eq('type', 'solution_blueprint')
    .eq('slug', slug)
    .single();

  if (!row) notFound();

  // RLS already gated the read: anon and other authenticated users only see
  // status='verified' rows. If we got the row back, the viewer is allowed
  // to see it. We still 404 if the row was somehow returned with no detail.
  const {
    data: { user: viewer },
  } = await supabase.auth.getUser();
  const isAuthor = Boolean(viewer && viewer.id === (row as { author_id: string }).author_id);
  // Section editing mirrors blueprint_sections RLS: author OR editorial.
  const canEditBlueprint =
    isAuthor ||
    (await isContentAdmin(supabase, viewer?.id)) ||
    (await isSuperAdmin(supabase, viewer?.id));

  const i18nList = Array.isArray(row.post_i18n)
    ? (row.post_i18n as Array<{ locale: string; title: string; body: string }>)
    : row.post_i18n
      ? [row.post_i18n as { locale: string; title: string; body: string }]
      : [];
  const i18n = i18nList.find((x) => x.locale === locale) ??
    i18nList.find((x) => x.locale === 'en') ??
    i18nList[0] ?? { title: '', body: '' };

  const detail = Array.isArray(row.solution_blueprint_details)
    ? (row.solution_blueprint_details[0] as Record<string, unknown> | undefined)
    : (row.solution_blueprint_details as Record<string, unknown> | undefined);

  if (!detail) notFound();
  const status = (detail.status as string) ?? 'draft';

  // Public viewers must see verified-only. RLS would have hidden non-verified
  // rows from anon/non-author users, so this is a belt-and-braces 404 for the
  // unusual case where a non-author/non-verifier authenticated user lands on
  // a non-verified slug via direct URL guess.
  if (status !== 'active' && !isAuthor) {
    notFound();
  }

  // Author byline (profiles are publicly readable).
  const { data: authorProfile } = await supabase
    .from('profiles')
    .select('username, display_name')
    .eq('id', (row as { author_id: string }).author_id)
    .maybeSingle();
  const authorName =
    (authorProfile as { username: string | null; display_name: string | null } | null)
      ?.display_name ??
    (authorProfile as { username: string | null } | null)?.username ??
    'SevaPremi Editorial';

  // Resolve the inspired-by slug for the backlink (best-effort; null if the
  // source post is unavailable or no longer public).
  let inspiredBySlug: string | null = null;
  const inspiredByPostId = detail.inspired_by_post_id as string | null;
  if (inspiredByPostId) {
    const { data: inspiredRow } = await supabase
      .from('content')
      .select('slug, type, visibility, moderation_state')
      .eq('id', inspiredByPostId)
      .single();
    if (
      inspiredRow &&
      inspiredRow.visibility === 'public' &&
      inspiredRow.moderation_state === 'visible'
    ) {
      inspiredBySlug = inspiredRow.slug as string;
    }
  }

  const template: SolutionDetail = {
    id: row.id as string,
    slug: row.slug as string,
    created_at: row.created_at as string,
    verified_at: (detail.verified_at as string | null) ?? null,
    title: i18n.title ?? '',
    body: i18n.body ?? '',
    methodology_md: (detail.methodology_md as string) ?? '',
    materials_required: (detail.materials_required as string[]) ?? [],
    tags: ((row as { tags_cache?: string[] }).tags_cache ?? []).slice(0, 4),
    estimated_duration_days: (detail.estimated_duration_days as number | null) ?? null,
    estimated_cost_inr_min: (detail.estimated_cost_inr_min as number | null) ?? null,
    estimated_cost_inr_max: (detail.estimated_cost_inr_max as number | null) ?? null,
    estimated_volunteers_min: (detail.estimated_volunteers_min as number | null) ?? null,
    inspired_by_post_id: inspiredByPostId,
    inspired_by_slug: inspiredBySlug,
    adopted_count: (detail.adopted_count as number) ?? 0,
  };

  // 7-part blueprint sections (P3.12 Slice 2+3). RLS returns:
  //   • Free sections — all viewers
  //   • Premium sections — author / verifier / entitled buyer / free listing
  const { data: sectionRows } = await supabase
    .from('blueprint_sections')
    .select('section_key, block_kind, body_md, status, is_premium, position, data')
    .eq('blueprint_content_id', template.id)
    .order('position', { ascending: true });

  const sectionMap = new Map<string, StoredBlueprintSection>();
  // initialSections feeds the in-page section editor (P3.15 Slice 3).
  const initialSections: Record<
    string,
    { body_md: string; status: string; data: Record<string, unknown> }
  > = {};
  for (const raw of (sectionRows ?? []) as Array<Record<string, unknown>>) {
    const key = raw.section_key as string | null;
    if (!key) continue;
    // P4.17: the three faceted sections carry their rows in `data`. Parse here
    // so a malformed payload degrades to the generated markdown rather than
    // throwing the page — `body_md` is always present and always equivalent.
    const facets = isFacetedSectionKey(key)
      ? blueprintFacetRowsV1.safeParse(raw.data)
      : { success: false as const };

    sectionMap.set(key, {
      body: (raw.body_md as string) ?? '',
      blockKind: (raw.block_kind as string) ?? 'prose',
      isPremium: Boolean(raw.is_premium),
      status: (raw.status as string) ?? 'complete',
      facets: facets.success ? facets.data : undefined,
    });
    initialSections[key] = {
      body_md: (raw.body_md as string) ?? '',
      status: (raw.status as string) ?? 'needs_input',
      data: (raw.data as Record<string, unknown>) ?? {},
    };
  }

  // P3.12 Slice 3: query the active listing (RLS returns only status='active' rows
  // to non-authors; authors see all statuses including draft).
  const { data: listingRaw } = await supabase
    .from('blueprint_listings')
    .select(
      'blueprint_content_id, pricing_mode, price_paise, min_pwyw_paise, ngo_pct, platform_pct, designer_pct, promo_opt_in, status',
    )
    .eq('blueprint_content_id', template.id)
    .maybeSingle();

  const listing = listingRaw as BlueprintListingPublic | null;
  const checkoutEnabled = isBlueprintCheckoutEnabled();

  // P3.12 Slice 4: NGO options for this blueprint (publicly readable; shown to
  // author for management and to buyers in the picker scaffold).
  const { data: ngoOptionRows } = await supabase
    .from('blueprint_ngo_options')
    .select(
      `stakeholder_id,
       stakeholders!blueprint_ngo_options_stakeholder_id_fkey (
         name, slug, description,
         logo_bucket, logo_key, logo_visibility
       )`,
    )
    .eq('blueprint_content_id', template.id);

  const ngoOptions: BlueprintNgoOptionPublic[] = (
    (ngoOptionRows ?? []) as Array<Record<string, unknown>>
  ).map((optionRow) => {
    const s = (
      Array.isArray(optionRow.stakeholders) ? optionRow.stakeholders[0] : optionRow.stakeholders
    ) as Record<string, unknown> | undefined;
    return {
      stakeholder_id: optionRow.stakeholder_id as string,
      name: (s?.name as string) ?? '',
      slug: (s?.slug as string) ?? '',
      description: (s?.description as string | null) ?? null,
      logo_bucket: (s?.logo_bucket as string | null) ?? null,
      logo_key: (s?.logo_key as string | null) ?? null,
      logo_visibility: (s?.logo_visibility as string | null) ?? null,
    };
  });

  // P3.13 Slice 8: innovators credited as "powered by" on this blueprint (public).
  // Two-FK table (innovator_profile_id + added_by) → embed via the explicit FK name.
  const { data: innovatorRows } = await supabase
    .from('blueprint_innovators')
    .select(
      `innovator_profile_id,
       profiles!blueprint_innovators_innovator_profile_id_fkey ( username, display_name )`,
    )
    .eq('blueprint_content_id', template.id);

  const innovatorIds = ((innovatorRows ?? []) as Array<{ innovator_profile_id: string }>).map(
    (r) => r.innovator_profile_id,
  );
  // Venture names live in the innovator facet (anon sees listed facets only, so the
  // returned id set IS the "currently listed" set — used to hide the public credit
  // chip for an innovator who later un-listed, which would otherwise 404 on click).
  const ventureByProfile = new Map<string, string>();
  const listedInnovatorIds = new Set<string>();
  if (innovatorIds.length > 0) {
    const { data: facetData } = await supabase
      .from('profile_facets')
      .select('profile_id, data')
      .eq('facet_kind', 'innovator')
      .eq('status', 'listed')
      .in('profile_id', innovatorIds);
    for (const f of (facetData ?? []) as Array<{
      profile_id: string;
      data: Record<string, unknown> | null;
    }>) {
      listedInnovatorIds.add(f.profile_id);
      const v = ((f.data?.venture_name as string | null) ?? null)?.trim();
      if (v) ventureByProfile.set(f.profile_id, v);
    }
  }

  const blueprintInnovators: BlueprintInnovatorPublic[] = (
    (innovatorRows ?? []) as Array<Record<string, unknown>>
  )
    .map((credit) => {
      const p = (Array.isArray(credit.profiles) ? credit.profiles[0] : credit.profiles) as
        | Record<string, unknown>
        | undefined;
      const pid = credit.innovator_profile_id as string;
      return {
        innovator_profile_id: pid,
        username: (p?.username as string) ?? '',
        display_name: (p?.display_name as string | null) ?? null,
        venture_name: ventureByProfile.get(pid) ?? null,
      };
    })
    .filter((r) => r.username);

  // Public "Powered by" shows only innovators whose facet is still listed (a stale
  // credit would 404 on click). The author panel below uses the full list so the
  // author can still remove a credit for an innovator who has since un-listed.
  const publicInnovators = blueprintInnovators.filter((n) =>
    listedInnovatorIds.has(n.innovator_profile_id),
  );

  // Premium outline sections the viewer did NOT receive (unwritten or RLS-withheld).
  // On a status='active' blueprint with an active paid listing, missing premium
  // sections are locked behind purchase.
  const premiumKeys = BLUEPRINT_OUTLINE.filter((s) => !s.free).map((s) => s.key);
  const lockedKeys = new Set<string>(
    !isAuthor &&
      status === 'active' &&
      listing?.status === 'active' &&
      listing.pricing_mode !== 'free'
      ? premiumKeys.filter((k) => !sectionMap.has(k))
      : [],
  );
  const unlockLabel =
    listing?.pricing_mode === 'fixed' && listing.price_paise != null
      ? formatPaise(listing.price_paise)
      : listing?.pricing_mode === 'pwyw' && listing.min_pwyw_paise != null
        ? `from ${formatPaise(listing.min_pwyw_paise)}`
        : null;

  const ctas = getCtas('solution_blueprint', ['sevapremi']);

  const costRange = formatCostRange(
    template.estimated_cost_inr_min,
    template.estimated_cost_inr_max,
  );

  const pageUrl = `https://sevapremi.com${localisedPath(locale, `/solution-blueprints/${slug}`)}`;
  const isForSale =
    listing?.status === 'active' &&
    listing.pricing_mode !== 'free' &&
    (listing.price_paise != null || listing.min_pwyw_paise != null);
  const salePricePaise =
    listing?.pricing_mode === 'fixed' ? listing.price_paise : listing?.min_pwyw_paise;
  const priceChip =
    listing?.status === 'active'
      ? listing.pricing_mode === 'free'
        ? 'Free'
        : listing.pricing_mode === 'fixed' && listing.price_paise != null
          ? formatPaise(listing.price_paise)
          : listing.pricing_mode === 'pwyw' && listing.min_pwyw_paise != null
            ? `From ${formatPaise(listing.min_pwyw_paise)}`
            : null
      : null;

  // HowTo steps from the filled prose sections, in outline order (Hard Rule 4 — SEO).
  const howToSteps = BLUEPRINT_OUTLINE.filter((s) => sectionMap.get(s.key)?.body).map((s, i) => ({
    '@type': 'HowToStep',
    position: i + 1,
    name: s.title,
    text: (sectionMap.get(s.key)?.body ?? '').slice(0, 300),
  }));

  // schema.org Product/Offer for paid blueprints; HowTo for free / unlisted (Hard Rule 4).
  const jsonLd =
    isForSale && salePricePaise != null
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: template.title,
          description: template.body.slice(0, 160),
          url: pageUrl,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: String(Math.round(salePricePaise / 100)),
            availability: 'https://schema.org/InStock',
            url: pageUrl,
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: template.title,
          description: template.body.slice(0, 160),
          url: pageUrl,
          datePublished: template.created_at,
          ...(template.verified_at ? { dateModified: template.verified_at } : {}),
          ...(howToSteps.length > 0 ? { step: howToSteps } : {}),
        };

  // blueprint_viewed — fire server-side on every cache-miss render (Hard Rule: analytics).
  void track({
    event: 'blueprint_viewed',
    locale,
    entity_type: 'solution_blueprint',
    entity_id: template.id,
    stage: 'blueprint_detail',
    viewer_personas: [],
    pricing_mode: listing?.pricing_mode ?? 'unlisted',
    is_author: isAuthor,
  });

  // P3.13 Slice 4 — the conversion loop: Action Circles already applying this blueprint.
  const { data: circleRows } = await supabase
    .from('action_circles')
    .select('id, slug, name, member_count, status')
    .eq('anchor_solution_id', template.id)
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('member_count', { ascending: false })
    .limit(6);
  const applicableCircles = (circleRows ?? []) as Array<{
    id: string;
    slug: string;
    name: string;
    member_count: number;
    status: string;
  }>;

  // If this blueprint anchors exactly one active public mission, prefill the new
  // circle's mission link. (mission_solution_blueprints has no DB FK → two queries.)
  let anchorMissionId: string | null = null;
  const { data: msbRows } = await supabase
    .from('mission_solution_blueprints')
    .select('mission_id')
    .eq('content_id', template.id);
  const missionIds = ((msbRows ?? []) as Array<{ mission_id: string }>).map((r) => r.mission_id);
  if (missionIds.length > 0) {
    const { data: ms } = await supabase
      .from('missions')
      .select('id')
      .in('id', missionIds)
      .eq('visibility', 'public')
      .neq('status', 'draft')
      .is('deleted_at', null);
    if ((ms ?? []).length === 1) anchorMissionId = (ms![0] as { id: string }).id;
  }
  const circleStartHref = `/action-circles/new?from=${template.slug}${anchorMissionId ? `&mission=${anchorMissionId}` : ''}`;

  // P3.13 Slice 5 — Problems this blueprint addresses (curated problem_solution_blueprints).
  const { data: psbRows } = await supabase
    .from('problem_solution_blueprints')
    .select('problem_content_id')
    .eq('blueprint_content_id', template.id)
    .order('position', { ascending: true });
  const addressedProblemIds = ((psbRows ?? []) as Array<{ problem_content_id: string }>).map(
    (r) => r.problem_content_id,
  );
  let addressedProblems: Array<{ slug: string; title: string }> = [];
  if (addressedProblemIds.length > 0) {
    const { data: probs } = await supabase
      .from('content')
      .select('id, slug, content_i18n ( locale, title )')
      .in('id', addressedProblemIds)
      .eq('type', 'problem')
      .eq('visibility', 'public')
      .eq('moderation_state', 'visible');
    const byId = new Map<string, { slug: string; title: string }>();
    for (const p of (probs ?? []) as Array<Record<string, unknown>>) {
      const pi18n = (p.content_i18n as Array<{ locale: string; title: string }>) ?? [];
      const title =
        (pi18n.find((x) => x.locale === locale) ?? pi18n.find((x) => x.locale === 'en') ?? pi18n[0])
          ?.title ?? (p.slug as string);
      byId.set(p.id as string, { slug: p.slug as string, title });
    }
    // Preserve the curator's position order (the .in() content query doesn't).
    addressedProblems = addressedProblemIds
      .map((id) => byId.get(id))
      .filter((x): x is { slug: string; title: string } => Boolean(x));
  }

  const hasFilledSections = BLUEPRINT_OUTLINE.some((s) => sectionMap.get(s.key)?.body);
  // The lens control only earns its space when there is something to filter.
  const hasFacetedSections = BLUEPRINT_OUTLINE.some(
    (s) => isFacetedSectionKey(s.key) && sectionMap.get(s.key)?.facets,
  );
  const verifiedDate = template.verified_at ? formatDate(template.verified_at) : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href="/solution-blueprints"
            className="text-ink-muted hover:text-ink focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1 text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('detail.backToList')}
          </Link>
        </nav>

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <header className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            {status === 'active' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t('card.verifiedBadge')}
              </span>
            ) : status === 'in_review' ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                {t('detail.statusInReview')}
              </span>
            ) : status === 'draft' ? (
              <span className="text-ink-muted rounded-full bg-black/5 px-2.5 py-1 text-xs font-medium">
                {t('detail.statusDraft')}
              </span>
            ) : status === 'rejected' ? (
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                {t('detail.statusRejected')}
              </span>
            ) : (
              <span className="text-ink-muted rounded-full bg-black/5 px-2.5 py-1 text-xs font-medium">
                {t('detail.statusRetired')}
              </span>
            )}
            {priceChip && (
              <span className="text-ink rounded-full bg-black/5 px-2.5 py-1 text-xs font-semibold">
                {priceChip}
              </span>
            )}
            {template.tags.map((tag) => (
              <span
                key={tag}
                className="text-brand-800 bg-brand-50 rounded-full px-2.5 py-1 text-xs font-medium"
              >
                {tagLabel(tag)}
              </span>
            ))}
          </div>

          <h1 className="font-display text-ink text-title-lg sm:text-display mt-4 font-bold tracking-tight">
            <HelpAnchor slug="solution">{template.title}</HelpAnchor>
          </h1>

          {template.body && (
            <p className="text-ink-muted mt-4 text-base leading-relaxed sm:text-lg">
              {template.body}
            </p>
          )}

          <p className="text-ink-muted mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span>
              By <span className="text-ink font-medium">{authorName}</span>
            </span>
            {verifiedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Expert-verified {verifiedDate}
                </span>
              </>
            )}
            {applicableCircles.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {applicableCircles.length} Action{' '}
                  {applicableCircles.length === 1 ? 'Circle' : 'Circles'} applying it
                </span>
              </>
            )}
            {template.adopted_count > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Adopted {template.adopted_count} {template.adopted_count === 1 ? 'time' : 'times'}
                </span>
              </>
            )}
          </p>
        </header>

        {/* ── Two-column body: document + sticky facts rail ─────────────── */}
        <div className="mt-8 gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          {/* At-a-glance rail — renders first on mobile, right column on lg. */}
          <aside
            aria-label="Blueprint at a glance"
            className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:order-2"
          >
            <div className="bg-surface-raised rounded-2xl p-5 shadow-sm ring-1 ring-black/5">
              <h2 className="font-display text-ink text-heading font-bold tracking-tight">
                At a glance
              </h2>
              <dl className="mt-4 space-y-3.5 text-sm">
                {template.estimated_duration_days != null && (
                  <div className="flex items-start gap-3">
                    <CalendarDays
                      className="text-saffron-700 mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-ink-muted text-xs font-medium uppercase tracking-wide">
                        Setup time
                      </dt>
                      <dd className="text-ink mt-0.5 font-medium">
                        ~{template.estimated_duration_days} days
                      </dd>
                    </div>
                  </div>
                )}
                {costRange && (
                  <div className="flex items-start gap-3">
                    <IndianRupee
                      className="text-saffron-700 mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-ink-muted text-xs font-medium uppercase tracking-wide">
                        Budget envelope
                      </dt>
                      <dd className="text-ink mt-0.5 font-medium">{costRange}</dd>
                    </div>
                  </div>
                )}
                {template.estimated_volunteers_min != null && (
                  <div className="flex items-start gap-3">
                    <Users
                      className="text-saffron-700 mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-ink-muted text-xs font-medium uppercase tracking-wide">
                        Core team
                      </dt>
                      <dd className="text-ink mt-0.5 font-medium">
                        {template.estimated_volunteers_min}+ volunteers
                      </dd>
                    </div>
                  </div>
                )}
                {template.materials_required.length > 0 && (
                  <div className="flex items-start gap-3">
                    <Wrench
                      className="text-saffron-700 mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-ink-muted text-xs font-medium uppercase tracking-wide">
                        {t('detail.materials')}
                      </dt>
                      <dd className="mt-1">
                        <ul className="text-ink space-y-1" role="list">
                          {template.materials_required.map((m) => (
                            <li key={m} className="flex gap-2">
                              <span
                                className="bg-saffron-400 mt-2 h-1 w-1 shrink-0 rounded-full"
                                aria-hidden="true"
                              />
                              {m}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              {(status === 'active' || status === 'archived') && (
                <div className="border-border mt-5 flex flex-col gap-2.5 border-t pt-5">
                  {ctas.map((cta) => {
                    if (cta.action === 'mission:from-template' && status === 'active') {
                      return (
                        <StartCircleButton
                          key={cta.action}
                          href={circleStartHref}
                          blueprintId={template.id}
                          locale={locale}
                          className="w-full"
                        />
                      );
                    }
                    if (cta.action === 'template:draft') {
                      return (
                        <Link
                          key={cta.action}
                          href="/solution-blueprints/new"
                          className={cn(
                            buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' }),
                            'w-full',
                          )}
                        >
                          Author your own blueprint
                        </Link>
                      );
                    }
                    return null;
                  })}
                </div>
              )}
            </div>

            {/* Problems this blueprint addresses (P3.13 Slice 5). */}
            {addressedProblems.length > 0 && (
              <section
                aria-label="Problems this blueprint addresses"
                className="bg-surface-raised mt-4 rounded-2xl p-5 shadow-sm ring-1 ring-black/5"
              >
                <h2 className="text-ink-muted text-xs font-semibold uppercase tracking-wider">
                  Problems addressed
                </h2>
                <ul className="mt-2.5 flex flex-wrap gap-1.5" role="list">
                  {addressedProblems.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/problems/${p.slug}` as never}
                        className="text-brand-800 bg-brand-50 hover:bg-brand-100 focus-visible:outline-ring inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Powered by — innovator credits (P3.13 Slice 8). Public; links to profiles. */}
            {publicInnovators.length > 0 && (
              <section
                aria-label="Powered by"
                className="bg-surface-raised mt-4 rounded-2xl p-5 shadow-sm ring-1 ring-black/5"
              >
                <h2 className="text-ink-muted text-xs font-semibold uppercase tracking-wider">
                  Powered by
                </h2>
                <ul className="mt-2.5 flex flex-wrap gap-1.5" role="list">
                  {publicInnovators.map((n) => (
                    <li key={n.innovator_profile_id}>
                      <Link
                        href={`/solution-innovators/${n.username}` as never}
                        className="bg-saffron-50 text-saffron-800 hover:bg-saffron-100 focus-visible:outline-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                        {n.venture_name ?? n.display_name ?? n.username}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          {/* Main document column */}
          <div className="mt-8 min-w-0 lg:order-1 lg:mt-0">
            {/* Inspired-by backlink */}
            {template.inspired_by_slug && (
              <div className="border-sevapremi-saffronRule bg-surface-sunken mb-8 rounded-r-xl border-l-2 p-4">
                <p className="text-saffron-800 text-xs font-semibold uppercase tracking-wider">
                  {t('detail.inspiredByLabel')}
                </p>
                <Link
                  href={`/inspiration/${template.inspired_by_slug}`}
                  className="text-ink mt-1 inline-block text-sm font-medium underline-offset-4 hover:underline"
                >
                  {t('detail.inspiredByLink')}
                </Link>
              </div>
            )}

            {/* How it works — methodology_md rendered as real markdown. */}
            {template.methodology_md && (
              <section aria-labelledby="how-it-works" className="mb-10">
                <SectionHeader tone="saffron" headingId="how-it-works" title="How it works" />
                <div className="text-[0.9375rem]">{renderMarkdown(template.methodology_md)}</div>
              </section>
            )}

            {/* Blueprint sections — BLUEPRINT_OUTLINE (P3.13 Slice 2/3). Public
                viewers read a document of filled sections; authors/editorial get the
                full scaffold + completeness meter + per-section editor links. */}
            {hasFilledSections && (
              <div className="border-border mb-6 border-t pt-8">
                <SectionHeader
                  tone="saffron"
                  title="The full blueprint"
                  subtitle="Strategy, mobilization and evidence — composed by the author and verifying experts."
                />
              </div>
            )}
            {canEditBlueprint && (
              <div className="mb-4 flex justify-end">
                <BlueprintEditLauncher
                  blueprintContentId={template.id}
                  slug={slug}
                  locale={locale}
                  initial={initialSections}
                />
              </div>
            )}
            {/* P4.17: the lens filters the three faceted sections in place.
                Everything inside is server-rendered in full — the provider only
                narrows what is already in the DOM, so no-JS readers and crawlers
                get the whole document. */}
            <ParticipationLensProvider
              initialAge={lensAge.success ? lensAge.data : null}
              initialPlace={lensPlace.success ? lensPlace.data : null}
            >
              {hasFacetedSections && <ParticipationLensControl />}
              <BlueprintOutlineRender
                sections={sectionMap}
                lockedKeys={lockedKeys}
                isAuthor={isAuthor}
                unlockLabel={unlockLabel}
                editHref={canEditBlueprint ? `/solution-blueprints/${slug}/edit` : undefined}
              />
            </ParticipationLensProvider>

            {/* Unlock CTA panel — active paid listing, viewer not entitled to premium. */}
            {lockedKeys.size > 0 && listing && (
              <div className="border-saffron-200 bg-saffron-50/60 mb-10 rounded-2xl border p-5">
                <p className="text-saffron-900 text-sm font-semibold">
                  {listing.pricing_mode === 'fixed' && listing.price_paise != null
                    ? `Full Blueprint access · ${formatPaise(listing.price_paise)}`
                    : listing.pricing_mode === 'pwyw' && listing.min_pwyw_paise != null
                      ? `Pay what you wish · from ${formatPaise(listing.min_pwyw_paise)}`
                      : 'Full Blueprint access'}
                </p>
                {/* P3.12 Slice 6 — buyer checkout (NGO picker + amount + Razorpay
                    Route split). Gated by the checkout flag; signed-out viewers get
                    a sign-in nudge; a blueprint with no designated NGO can't be sold. */}
                {checkoutEnabled && viewer && ngoOptions.length > 0 ? (
                  <BlueprintCheckout
                    locale={locale}
                    blueprintContentId={template.id}
                    blueprintTitle={template.title}
                    pricingMode={listing.pricing_mode as 'fixed' | 'pwyw'}
                    pricePaise={listing.price_paise}
                    minPwywPaise={listing.min_pwyw_paise}
                    ngoPct={listing.ngo_pct}
                    platformPct={listing.platform_pct}
                    ngoOptions={ngoOptions}
                  />
                ) : !viewer ? (
                  <p className="text-saffron-800/90 mt-1 text-xs">
                    <Link href="/login" className="font-medium underline">
                      Sign in
                    </Link>{' '}
                    to unlock the full Blueprint.
                  </p>
                ) : ngoOptions.length === 0 ? (
                  <p className="text-saffron-800/90 mt-1 text-xs">
                    This Blueprint isn’t available for purchase yet.
                  </p>
                ) : (
                  <p className="text-saffron-800/90 mt-1 text-xs">
                    Checkout coming soon — powered by Razorpay Route.
                  </p>
                )}
              </div>
            )}

            {/* Static teaser — active blueprint, no published listing yet */}
            {!isAuthor && status === 'active' && !listing && (
              <div className="bg-surface-sunken border-border mb-10 rounded-2xl border p-5">
                <p className="text-ink text-sm font-semibold">
                  Playbooks, SOPs &amp; toolkits — premium
                </p>
                <p className="text-ink-muted mt-1 text-sm">
                  The step-by-step execution kit unlocks with purchase once paid Blueprints launch.
                  Everything above stays free.
                </p>
              </div>
            )}

            {/* Action Circles — the conversion loop (P3.13 Slice 4). Shown for published
                blueprints: join a circle already applying this, or start your own. */}
            {status === 'active' && (
              <section aria-labelledby="where-its-running" className="border-border border-t pt-8">
                <SectionHeader
                  tone="primary"
                  headingId="where-its-running"
                  title="Make it happen near you"
                  subtitle={
                    applicableCircles.length > 0
                      ? `${applicableCircles.length} Action ${
                          applicableCircles.length === 1 ? 'Circle is' : 'Circles are'
                        } already applying this blueprint. Join one, or start your own.`
                      : 'No Action Circle is applying this blueprint yet — be the first to put it to work in your locality.'
                  }
                />
                {applicableCircles.length > 0 && (
                  <ul className="divide-border divide-y" role="list">
                    {applicableCircles.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link
                            href={`/action-circles/${c.slug}` as never}
                            className="text-ink block truncate text-sm font-semibold underline-offset-4 hover:underline"
                          >
                            {c.name}
                          </Link>
                          <p className="text-ink-muted text-xs">
                            {c.member_count} {c.member_count === 1 ? 'member' : 'members'} ·{' '}
                            {c.status}
                          </p>
                        </div>
                        <JoinCircleButton circleId={c.id} circleSlug={c.slug} locale={locale} />
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-5">
                  <StartCircleButton
                    href={circleStartHref}
                    blueprintId={template.id}
                    locale={locale}
                  />
                </div>
              </section>
            )}

            {/* Author listing panel — pricing management (P3.12 Slice 3).
                Only visible to the blueprint author on active blueprints. */}
            {isAuthor && status === 'active' && (
              <AuthorListingPanel
                blueprintContentId={template.id}
                blueprintSlug={template.slug}
                locale={locale}
                listing={listing}
              />
            )}

            {/* Author NGO designation panel — P3.12 Slice 4. */}
            {isAuthor && status === 'active' && (
              <AuthorNgoPanel
                blueprintContentId={template.id}
                blueprintSlug={template.slug}
                locale={locale}
                ngoOptions={ngoOptions}
              />
            )}

            {/* Author innovator-credit panel — P3.13 Slice 8. */}
            {isAuthor && status === 'active' && (
              <AuthorInnovatorPanel
                blueprintContentId={template.id}
                blueprintSlug={template.slug}
                locale={locale}
                innovators={blueprintInnovators}
              />
            )}

            {/* Author CTAs — shown only when viewer is the post author. Status
                gates which actions appear: draft → submit, in_review → waiting,
                rejected → revise. Verified/retired use the public CTAs. */}
            {isAuthor && status !== 'active' && status !== 'archived' && (
              <AuthorActions
                postId={template.id}
                slug={template.slug}
                status={status as 'draft' | 'in_review' | 'rejected'}
                locale={locale}
              />
            )}
          </div>
        </div>

        {/* Sticky mobile action bar — the primary conversion stays reachable while
            reading the document. Desktop gets the same CTAs in the sticky rail. */}
        {status === 'active' && (
          <div className="sticky bottom-3 z-10 mt-8 lg:hidden">
            <div className="bg-surface-raised flex items-center justify-between gap-3 rounded-2xl p-3 shadow-lg ring-1 ring-black/10">
              <p className="text-ink-muted min-w-0 truncate pl-1 text-xs">
                {priceChip ?? 'Free blueprint'} · ~{template.estimated_duration_days ?? '—'} days
              </p>
              <StartCircleButton
                href={circleStartHref}
                blueprintId={template.id}
                locale={locale}
                className="shrink-0"
              />
            </div>
          </div>
        )}
      </div>
      <DetailLoginNudgeClient
        entityType="template"
        entityId={template.id}
        returnTo={`/${locale}/solution-blueprints/${template.slug}`}
        locale={locale}
      />
    </>
  );
}
