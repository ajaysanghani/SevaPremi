import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Lightbulb, MapPin, ShieldCheck, ThumbsUp } from 'lucide-react';
import { Card, Chip, EntityMiniCard, SectionHeader, toCategoryChipTone } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import type { PersonaKey } from '@sevapremi/validators';
import { HubShareBar } from '@/components/hub';
import { StakeholderSection, type LinkedStakeholder } from './StakeholderSection';
import { IdeasSection, type IdeaItem } from './IdeasSection';
import { NorthStarStepper } from './NorthStarStepper';
import { ProblemActionsClient } from './ProblemActionsClient';
import { ProblemStickyBarClient } from './ProblemStickyBarClient';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'connector'];

export const revalidate = 3600;

export async function generateStaticParams() {
  // Pre-render only the newest problems at build; long-tail resolves on demand (ISR).
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('content')
    .select('slug')
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .limit(24);
  return (data ?? []).map((row) => ({ slug: row.slug as string }));
}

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

const STATUS_LABELS: Record<string, string> = {
  reported: 'Reported',
  acknowledged: 'Acknowledged',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  archived: 'Archived',
};

const SEVERITY_LABELS = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'];
// Severity is meaning-bearing (§5.1): the ramp ends on the danger token.
const SEVERITY_DOTS = [
  '',
  'bg-ink-muted/40',
  'bg-blue-400',
  'bg-amber-400',
  'bg-orange-500',
  'bg-danger',
];

const PUBLIC_CONTENT_FILTER = {
  visibility: 'public',
  moderation_state: 'visible',
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();

  const { data } = (await supabase
    .from('content')
    .select('slug, post_i18n:content_i18n(locale, title, body:body_md)')
    .eq('slug', slug)
    .eq('type', 'problem')
    .single()) as any;

  if (!data) return { title: 'Problem not found' };

  const allI18n: any[] = Array.isArray(data.post_i18n)
    ? data.post_i18n
    : data.post_i18n
      ? [data.post_i18n]
      : [];
  const i18n =
    allI18n.find((x: any) => x.locale === locale) ??
    allI18n.find((x: any) => x.locale === 'en') ??
    allI18n[0];

  const title = i18n?.title ?? 'Civic Problem';
  const excerpt = (i18n?.body ?? '').replace(/\n+/g, ' ').slice(0, 160);
  const canonical = `/${locale}/problems/${slug}`;

  return {
    title,
    description: excerpt,
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/problems/${slug}` },
    },
    openGraph: {
      title,
      description: excerpt,
      url: canonical,
      type: 'article',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: title }],
    },
  };
}

type RelatedProblem = {
  id: string;
  slug: string;
  title: string;
  localityId: string | null;
  likeCount: number;
  verifyCount: number;
  createdAt: string;
};

function mapRelatedRows(rows: any[], locale: string): RelatedProblem[] {
  return (rows ?? []).map((row: any) => {
    const allI18n: any[] = Array.isArray(row.content_i18n)
      ? row.content_i18n
      : row.content_i18n
        ? [row.content_i18n]
        : [];
    const i18n = allI18n.find((x: any) => x.locale === locale) ??
      allI18n.find((x: any) => x.locale === 'en') ??
      allI18n[0] ?? { title: '' };
    return {
      id: row.id as string,
      slug: row.slug as string,
      title: (i18n.title as string) ?? '',
      localityId: (row.locality_id as string | null) ?? null,
      likeCount: (row.like_count as number) ?? 0,
      verifyCount: (row.verify_count as number) ?? 0,
      createdAt: row.created_at as string,
    };
  });
}

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const t = await getTranslations({ locale, namespace: 'problemDetail' });

  const { data: row } = (await supabase
    .from('content')
    .select(
      `
      id, slug, created_at, tags:tags_cache, author_id, locality_id,
      like_count, verify_count,
      author:author_id ( username ),
      post_i18n:content_i18n ( locale, title, body:body_md ),
      problem_details ( category, severity, status, pincode, lat, lng )
    `,
    )
    .eq('slug', slug)
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .single()) as any;

  if (!row) notFound();

  const tags = (row.tags as string[]) ?? [];
  const relatedSelect = `id, slug, created_at, locality_id, like_count, verify_count, content_i18n ( locale, title )`;

  const [
    { data: stakeholderRows },
    { data: ideaRows },
    { data: circleRows },
    { data: blueprintRows },
    { data: storyRows },
    { data: localityRow },
    { data: tagRelatedRows },
    { data: localityRelatedRows },
  ] = (await Promise.all([
    supabase
      .from('problem_stakeholders')
      .select(
        'stakeholder_id, relevance, notified_at, added_by, stakeholders ( name, slug, role, verified )',
      )
      .eq('post_id', row.id),
    supabase
      .from('idea_details')
      .select(
        `parent_problem_id, summary_md,
         post:content_id ( id, slug, created_at, profiles:author_id ( username ) )`,
      )
      .eq('parent_problem_id', row.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('action_circle_problems')
      .select('circle:circle_id ( id, slug, name, visibility, deleted_at )')
      .eq('content_id', row.id),
    supabase
      .from('solution_blueprint_details')
      .select('content:content_id ( id, slug, visibility, moderation_state, deleted_at )')
      .eq('inspired_by_content_id', row.id)
      .limit(3),
    supabase
      .from('story_details')
      .select(
        'kind, is_final, content:content_id ( id, slug, visibility, moderation_state, deleted_at )',
      )
      .eq('problem_content_id', row.id)
      .limit(3),
    row.locality_id
      ? supabase
          .from('localities')
          .select('id, name, slug, layer')
          .eq('id', row.locality_id)
          .single()
      : Promise.resolve({ data: null }),
    tags.length > 0
      ? supabase
          .from('content')
          .select(relatedSelect)
          .eq('type', 'problem')
          .match(PUBLIC_CONTENT_FILTER)
          .is('deleted_at', null)
          .neq('id', row.id)
          .overlaps('tags_cache', [tags[0]])
          .order('verify_count', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
    row.locality_id
      ? supabase
          .from('content')
          .select(relatedSelect)
          .eq('type', 'problem')
          .match(PUBLIC_CONTENT_FILTER)
          .is('deleted_at', null)
          .neq('id', row.id)
          .eq('locality_id', row.locality_id)
          .order('verify_count', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
  ])) as any[];

  const initialLinks: LinkedStakeholder[] = (stakeholderRows ?? []).map((l: any) => {
    const s = Array.isArray(l.stakeholders) ? l.stakeholders[0] : l.stakeholders;
    return {
      stakeholder_id: l.stakeholder_id,
      name: s?.name ?? '',
      slug: s?.slug ?? '',
      role: s?.role ?? '',
      verified: s?.verified ?? false,
      relevance: l.relevance as LinkedStakeholder['relevance'],
      notified_at: l.notified_at ?? null,
      added_by: l.added_by ?? '',
    };
  });

  const ideas: IdeaItem[] = (ideaRows ?? []).map((r: any) => {
    const post = Array.isArray(r.post) ? r.post[0] : r.post;
    const profile = Array.isArray(post?.profiles) ? post.profiles[0] : post?.profiles;
    return {
      id: post?.id ?? '',
      slug: post?.slug ?? '',
      summaryMd: r.summary_md ?? '',
      createdAt: post?.created_at ?? '',
      authorDisplay: profile?.username ?? 'anonymous',
    };
  });

  const liveCircles = (circleRows ?? [])
    .map((r: any) => (Array.isArray(r.circle) ? r.circle[0] : r.circle))
    .filter((c: any) => c && c.visibility === 'public' && !c.deleted_at);
  const liveBlueprints = (blueprintRows ?? [])
    .map((r: any) => (Array.isArray(r.content) ? r.content[0] : r.content))
    .filter(
      (c: any) =>
        c && c.visibility === 'public' && c.moderation_state === 'visible' && !c.deleted_at,
    );
  const liveStories = (storyRows ?? [])
    .map((r: any) => (Array.isArray(r.content) ? r.content[0] : r.content))
    .filter(
      (c: any) =>
        c && c.visibility === 'public' && c.moderation_state === 'visible' && !c.deleted_at,
    );

  const allI18n: any[] = Array.isArray(row.post_i18n)
    ? row.post_i18n
    : row.post_i18n
      ? [row.post_i18n]
      : [];
  const i18n = allI18n.find((x: any) => x.locale === locale) ??
    allI18n.find((x: any) => x.locale === 'en') ??
    allI18n[0] ?? { title: '', body: '' };

  const pd = Array.isArray(row.problem_details) ? row.problem_details[0] : row.problem_details;
  const author = Array.isArray(row.author) ? row.author[0] : row.author;

  const title = i18n.title ?? '';
  const body = i18n.body ?? '';
  const category = pd?.category ?? 'other';
  const severity = pd?.severity ?? 1;
  const status = pd?.status ?? 'reported';
  const likeCount = (row.like_count as number) ?? 0;
  const verifyCount = (row.verify_count as number) ?? 0;
  const locality = localityRow as { id: string; name: string; slug: string; layer: string } | null;

  // Related rows: locality row first claim on overlap, tag row dedupes against it.
  const relatedLocality = mapRelatedRows(localityRelatedRows ?? [], locale);
  const localityIds = new Set(relatedLocality.map((p) => p.id));
  const relatedTag = mapRelatedRows(tagRelatedRows ?? [], locale).filter(
    (p) => !localityIds.has(p.id),
  );

  // Batch-resolve locality names for related cards (the locality row shares this page's).
  const otherLocalityIds = [
    ...new Set(relatedTag.map((p) => p.localityId).filter((id): id is string => !!id)),
  ].filter((id) => id !== locality?.id);
  const localityNames = new Map<string, string>();
  if (locality) localityNames.set(locality.id, locality.name);
  if (otherLocalityIds.length > 0) {
    const { data: locs } = await supabase
      .from('localities')
      .select('id, name')
      .in('id', otherLocalityIds);
    for (const loc of locs ?? []) localityNames.set(loc.id as string, loc.name as string);
  }

  const dateStr = new Date(row.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const paragraphs = body.split(/\n{2,}/).filter(Boolean);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const pageUrl = `${baseUrl}/${locale}/problems/${slug}`;
  const returnTo = `/${locale}/problems/${row.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: body.slice(0, 200),
    url: pageUrl,
    datePublished: row.created_at,
  };

  const progress = {
    verified: verifyCount > 0 || ['acknowledged', 'in_progress', 'resolved'].includes(status),
    ideaCount: ideas.length,
    hasBlueprint: liveBlueprints.length > 0,
    hasCircle: liveCircles.length > 0,
    hasStory: liveStories.length > 0,
  };

  // P3.13 Slice 5 — curated Solution Blueprints for this problem
  // (problem_solution_blueprints). Distinct from the inspired-by blueprints above.
  const { data: curatedPsbRows } = await supabase
    .from('problem_solution_blueprints')
    .select('blueprint_content_id, position')
    .eq('problem_content_id', row.id)
    .order('position', { ascending: true });
  const curatedBpIds = ((curatedPsbRows ?? []) as Array<{ blueprint_content_id: string }>).map(
    (r) => r.blueprint_content_id,
  );
  let curatedBlueprints: Array<{ slug: string; title: string }> = [];
  if (curatedBpIds.length > 0) {
    const { data: bps } = await supabase
      .from('content')
      .select('id, slug, content_i18n ( locale, title )')
      .in('id', curatedBpIds)
      .eq('type', 'solution_blueprint')
      .eq('visibility', 'public')
      .eq('moderation_state', 'visible');
    const byId = new Map<string, { slug: string; title: string }>();
    for (const b of (bps ?? []) as Array<Record<string, unknown>>) {
      const i18n = (b.content_i18n as Array<{ locale: string; title: string }>) ?? [];
      const tt =
        (i18n.find((x) => x.locale === locale) ?? i18n.find((x) => x.locale === 'en') ?? i18n[0])
          ?.title ?? (b.slug as string);
      byId.set(b.id as string, { slug: b.slug as string, title: tt });
    }
    curatedBlueprints = curatedBpIds
      .map((id) => byId.get(id))
      .filter((x): x is { slug: string; title: string } => Boolean(x));
  }

  const relatedCard = (p: RelatedProblem) => (
    <EntityMiniCard
      key={p.id}
      variant="problem"
      href={`/${locale}/problems/${p.slug}`}
      data={{
        id: p.id,
        slug: p.slug,
        title: p.title,
        excerpt: null,
        localityName: p.localityId ? (localityNames.get(p.localityId) ?? null) : null,
        likeCount: p.likeCount,
        verifyCount: p.verifyCount,
        createdAt: p.createdAt,
      }}
    />
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 pb-40 sm:px-6 md:pb-12 lg:px-8">
        <Link
          href="/problems"
          className="text-ink-muted hover:text-ink text-meta inline-flex items-center gap-1.5"
        >
          ← {t('breadcrumb')}
        </Link>

        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0">
            {/* ── Page header (§6.3) ─────────────────────────────────── */}
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={toCategoryChipTone(category)}>
                {CATEGORY_LABELS[category] ?? category}
              </Chip>
              <Chip tone="label">{STATUS_LABELS[status] ?? status}</Chip>
              <Chip tone="label">
                <span
                  className={`h-2 w-2 rounded-full ${SEVERITY_DOTS[severity] ?? SEVERITY_DOTS[1]}`}
                  aria-hidden="true"
                />
                {t('severity', { label: SEVERITY_LABELS[severity] ?? 'Minor' })}
              </Chip>
            </div>

            <h1 className="font-display text-title sm:text-title-lg text-ink mt-4 font-bold tracking-tight">
              {title}
            </h1>

            <p className="text-ink-muted text-meta mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              {locality && (
                <Link
                  href={`/localities/${locality.slug}` as never}
                  className="hover:text-ink flex items-center gap-1"
                >
                  <MapPin size={14} aria-hidden="true" />
                  {locality.name}
                </Link>
              )}
              <span>{t('reportedOn', { date: dateStr })}</span>
              {author?.username && (
                <Link href={`/u/${author.username}` as never} className="hover:text-ink">
                  {t('reportedBy', { name: `@${author.username}` })}
                </Link>
              )}
            </p>

            {/* Action row — desktop; mobile gets the same actions in the sticky bar */}
            <ProblemActionsClient
              problemId={row.id}
              locale={locale}
              returnTo={returnTo}
              shareUrl={pageUrl}
              shareTitle={title}
              verifyCount={verifyCount}
              likeCount={likeCount}
              className="mt-5 hidden flex-wrap items-center gap-3 md:flex"
            />

            {/* ── Evidence ───────────────────────────────────────────── */}
            <div className="text-ink text-body mt-8 space-y-4 leading-relaxed">
              {paragraphs.map((para: string, i: number) => {
                const parts = para.split(/\*\*(.*?)\*\*/g);
                return (
                  <p key={i}>
                    {parts.map((part: string, j: number) =>
                      j % 2 === 1 ? <strong key={j}>{part}</strong> : part,
                    )}
                  </p>
                );
              })}
            </div>

            {tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Link key={tag} href={`/tags/${tag}` as never}>
                    <Chip tone="label" className="hover:text-brand-700">
                      #{tag}
                    </Chip>
                  </Link>
                ))}
              </div>
            )}

            {/* ── North-star progress (§6.4-3) ───────────────────────── */}
            <NorthStarStepper progress={progress} locale={locale} />

            {/* ── Participation ──────────────────────────────────────── */}
            <IdeasSection problemId={row.id} ideas={ideas} locale={locale} />
            <StakeholderSection
              postId={row.id}
              authorId={row.author_id}
              locale={locale}
              returnTo={returnTo}
              initialLinks={initialLinks}
            />

            {/* ── Solution Blueprints for this problem (P3.13 Slice 5) ── */}
            {curatedBlueprints.length > 0 && (
              <section className="mt-10" aria-label="Solution Blueprints for this problem">
                <SectionHeader
                  title="Solution Blueprints for this problem"
                  action={
                    <Link
                      href={`/solution-blueprints?problem=${row.slug}` as never}
                      className="text-brand-700 text-sm font-medium hover:underline"
                    >
                      Browse all
                    </Link>
                  }
                />
                <ul className="grid gap-3 sm:grid-cols-2" role="list">
                  {curatedBlueprints.map((b) => (
                    <li key={b.slug}>
                      <Link
                        href={`/solution-blueprints/${b.slug}` as never}
                        className="border-border hover:border-brand-300 block rounded-xl border bg-[rgb(var(--card))] p-4 text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {b.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* ── Related (SEO topical cluster) ───────────────────────── */}
            {relatedTag.length > 0 && tags[0] && (
              <section className="mt-10" aria-label={t('relatedTagTitle', { tag: tags[0] })}>
                <SectionHeader
                  title={t('relatedTagTitle', { tag: tags[0] })}
                  action={
                    <Link
                      href={`/tags/${tags[0]}` as never}
                      className="text-brand-700 text-sm font-medium hover:underline"
                    >
                      {t('seeAllTag')}
                    </Link>
                  }
                />
                <div className="grid gap-3 sm:grid-cols-2">{relatedTag.map(relatedCard)}</div>
              </section>
            )}
            {locality && relatedLocality.length > 0 && (
              <section
                className="mt-10"
                aria-label={t('relatedLocalityTitle', { locality: locality.name })}
              >
                <SectionHeader
                  title={t('relatedLocalityTitle', { locality: locality.name })}
                  action={
                    <Link
                      href={`/localities/${locality.slug}` as never}
                      className="text-brand-700 text-sm font-medium hover:underline"
                    >
                      {t('seeAllLocality', { locality: locality.name })}
                    </Link>
                  }
                />
                <div className="grid gap-3 sm:grid-cols-2">{relatedLocality.map(relatedCard)}</div>
              </section>
            )}

            {/* Escape hatch — demoted to quiet links (R10 fixed) */}
            <p className="border-border text-ink-muted text-meta mt-12 flex flex-wrap gap-x-4 gap-y-2 border-t pt-6">
              <Link href="/problems/new" className="text-brand-700 hover:underline">
                {t('reportSimilar')}
              </Link>
              <Link href="/problems" className="text-brand-700 hover:underline">
                {t('browseAll')}
              </Link>
            </p>
          </div>

          {/* ── Aside (lg+; collapses under Related on mobile) ─────────── */}
          <aside className="mt-10 space-y-5 lg:mt-0 lg:self-start">
            {locality && (
              <Card interactive={false} className="h-auto flex-col p-5">
                <p className="text-ink-muted text-meta">{t('asideLocalityTitle')}</p>
                <p className="text-ink mt-1 font-semibold">{locality.name}</p>
                <p className="text-ink-muted text-meta capitalize">
                  {locality.layer.replace(/_/g, ' ')}
                </p>
                <Link
                  href={`/localities/${locality.slug}` as never}
                  className="text-brand-700 mt-3 text-sm font-medium hover:underline"
                >
                  {t('asideLocalityLink', { locality: locality.name })}
                </Link>
              </Card>
            )}
            {/* Zero counts are never announced (§6.3/§8.2). */}
            {(verifyCount > 0 || likeCount > 0 || ideas.length > 0) && (
              <Card interactive={false} className="h-auto flex-col p-5">
                <p className="text-ink-muted text-meta">{t('asideCountsTitle')}</p>
                <ul className="text-ink-muted mt-2 space-y-2 text-sm">
                  {verifyCount > 0 && (
                    <li className="flex items-center gap-2">
                      <ShieldCheck size={15} aria-hidden="true" />
                      {t('verifiedCount', { count: verifyCount.toLocaleString('en-IN') })}
                    </li>
                  )}
                  {likeCount > 0 && (
                    <li className="flex items-center gap-2">
                      <ThumbsUp size={15} aria-hidden="true" />
                      {t('likeCount', { count: likeCount.toLocaleString('en-IN') })}
                    </li>
                  )}
                  {ideas.length > 0 && (
                    <li className="flex items-center gap-2">
                      <Lightbulb size={15} aria-hidden="true" />
                      {t('ideaCount', { count: ideas.length.toLocaleString('en-IN') })}
                    </li>
                  )}
                </ul>
              </Card>
            )}
            <Card interactive={false} className="h-auto flex-col p-5">
              <p className="text-ink-muted text-meta">{t('asideShareTitle')}</p>
              <HubShareBar
                url={pageUrl}
                title={title}
                entityType="problem"
                entitySlug={row.slug}
                className="mt-3"
              />
            </Card>
          </aside>
        </div>
      </div>

      {/* One page-owned sticky bar (§6.5) — replaces the old login-nudge bar */}
      <ProblemStickyBarClient
        problemId={row.id}
        locale={locale}
        returnTo={returnTo}
        shareUrl={pageUrl}
        shareTitle={title}
      />
    </>
  );
}
