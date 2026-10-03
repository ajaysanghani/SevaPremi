import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import {
  ArrowLeft,
  Flame,
  Target,
  Users,
  FileText,
  BarChart2,
  GitBranch,
  CheckCircle2,
  HandCoins,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { getMissionDetail } from '@/lib/missions/get-mission-detail';
import { checkMissionStall } from '@/lib/missions/check-mission-stall';
import { missionScopeLayerLabel } from '@/lib/missions/scope-layer';
import { FollowButton } from './_components/FollowButton';
import { ReactionBar } from './_components/ReactionBar';
import { CommentSection, type CommentRow } from './_components/CommentSection';
import { FundButton } from './_components/FundButton';

// Dynamic — reads auth cookies to personalise the engagement surface.
export const dynamic = 'force-dynamic';

export const personas = ['sevapremi', 'leader', 'expert', 'connector'] as const;

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  stalled: 'Needs help',
  completed: 'Completed',
  archived: 'Archived',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
  archived: 'bg-gray-100 text-gray-500',
};

const INITIATOR_LABELS: Record<string, string> = {
  govt_body: 'Government',
  ngo: 'NGO',
  individual: 'Individual',
  corporate: 'Corporate',
  school: 'Academia',
  other: 'Other',
};

const CIRCLE_STATUS_LABELS: Record<string, string> = {
  recruiting: 'Recruiting',
  running: 'Active',
  stalled: 'Needs help',
  completed: 'Completed',
  archived: 'Archived',
  draft: 'Draft',
};

const CIRCLE_STATUS_COLORS: Record<string, string> = {
  recruiting: 'bg-blue-50 text-blue-700',
  running: 'bg-emerald-50 text-emerald-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
  archived: 'bg-gray-100 text-gray-500',
};

const TEMPLATE_ROLE_LABELS: Record<string, string> = {
  anchor: 'Anchor template',
  recommended: 'Recommended',
  adopted: 'Adopted',
};

const STORY_KIND_LABELS: Record<string, string> = {
  success: 'Success',
  failure: 'Failure',
  interim: 'Interim',
};

const STORY_KIND_COLORS: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  failure: 'bg-red-50 text-red-700',
  interim: 'bg-amber-50 text-amber-700',
};

function formatMetricValue(value: number): string {
  if (value >= 1_00_000) {
    return (value / 1_00_000).toFixed(1).replace(/\.0$/, '') + ' lakh';
  }
  if (value >= 1000) {
    return value.toLocaleString('en-IN');
  }
  return value % 1 === 0 ? String(value) : value.toFixed(2);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('missions')
    .select('name, description_md')
    .eq('slug', slug)
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .maybeSingle();

  if (!data) return { title: 'Mission | SevaPremi' };

  const canonical = `/${locale}/missions/${slug}`;
  return {
    title: `${data.name} | Mission | SevaPremi`,
    description: (data.description_md as string | null)?.slice(0, 160) ?? undefined,
    alternates: {
      canonical,
      languages: { 'en-IN': `/en/missions/${slug}` },
    },
    openGraph: {
      title: data.name as string,
      description: (data.description_md as string | null)?.slice(0, 160) ?? undefined,
      url: canonical,
      type: 'website',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: data.name as string }],
    },
  };
}

export default async function MissionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const detail = await getMissionDetail(slug);
  if (!detail) notFound();

  const {
    mission,
    childCircles,
    solutionBlueprints,
    impactMetrics,
    childStories,
    replicationParent,
    replicationChildren,
    isFundingOpen,
    ngoStakeholderId,
    similarMissions,
  } = detail;

  // Fire-and-forget stall check — runs server-side, non-blocking for client.
  await checkMissionStall(mission.id, mission.created_at);

  // Auth + engagement personalisation
  const authSupabase = await createClient();
  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  let isFollowing = false;
  let userReactionKinds: ('like' | 'save' | 'share')[] = [];
  if (user) {
    const [followResult, reactionsResult] = await Promise.all([
      authSupabase
        .from('user_follows')
        .select('created_at')
        .eq('follower_id', user.id)
        .eq('entity_type', 'mission')
        .eq('entity_id', mission.id)
        .maybeSingle(),
      authSupabase
        .from('reactions')
        .select('kind')
        .eq('entity_type', 'mission')
        .eq('entity_id', mission.id)
        .eq('user_id', user.id),
    ]);
    isFollowing = !!followResult.data;
    userReactionKinds = ((reactionsResult.data ?? []) as { kind: string }[]).map(
      (r) => r.kind as 'like' | 'save' | 'share',
    );
  }

  // Fetch visible comments (anon-accessible via RLS)
  const publicSupabase = createPublicClient();
  const { data: commentsRaw } = await publicSupabase
    .from('comments')
    .select('id, author_id, body_md, parent_comment_id, moderation_state, created_at')
    .eq('commentable_type', 'mission')
    .eq('commentable_id', mission.id)
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(100);
  const comments = (commentsRaw ?? []) as CommentRow[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Project',
    name: mission.name,
    description: mission.description_md ?? undefined,
    url: `https://sevapremi.com/${locale}/missions/${slug}`,
    inLanguage: 'en-IN',
    ...(mission.status === 'active' && { status: 'Active' }),
    ...(mission.scope_layer && {
      areaServed: missionScopeLayerLabel(mission.scope_layer),
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {/* Back link */}
        <Link
          href="/missions"
          className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Missions
        </Link>

        {/* ── Hero ── */}
        <header className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            {mission.scope_layer && (
              <span className="rounded-full bg-[rgb(var(--brand-50))] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[rgb(var(--brand-700))]">
                {missionScopeLayerLabel(mission.scope_layer)}
              </span>
            )}
            <span
              className={[
                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                STATUS_COLORS[mission.status] ?? 'bg-gray-100 text-gray-600',
              ].join(' ')}
            >
              {STATUS_LABELS[mission.status] ?? mission.status}
            </span>
            {mission.initiator_kind && (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] text-gray-600">
                {INITIATOR_LABELS[mission.initiator_kind] ?? mission.initiator_kind}
              </span>
            )}
            {mission.current_stage && (
              <span className="text-xs text-[rgb(var(--muted-foreground))]">
                Stage: {mission.current_stage}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{mission.name}</h1>

          {mission.description_md && (
            <p className="mt-3 max-w-prose text-base text-[rgb(var(--muted-foreground))]">
              {mission.description_md}
            </p>
          )}

          {mission.goal_md && (
            <div className="mt-4 rounded-xl border-l-4 border-[rgb(var(--brand-400))] bg-[rgb(var(--brand-50))] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-700))]">
                Goal
              </p>
              <p className="mt-1 text-sm text-[rgb(var(--brand-900))]">{mission.goal_md}</p>
            </div>
          )}
        </header>

        {/* ── Stats row ── */}
        <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-1.5">
            <Target size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
            <dt className="sr-only">Action Circles</dt>
            <dd>
              <strong>{mission.circle_count}</strong>{' '}
              {mission.circle_count === 1 ? 'circle' : 'circles'}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Users size={14} aria-hidden="true" className="text-[rgb(var(--muted-foreground))]" />
            <dt className="sr-only">Members</dt>
            <dd>
              <strong>{mission.member_count}</strong>{' '}
              {mission.member_count === 1 ? 'member' : 'members'}
            </dd>
          </div>
          {mission.follower_count > 0 && (
            <div className="flex items-center gap-1.5">
              <Flame size={14} aria-hidden="true" className="text-[rgb(var(--muted-foreground))]" />
              <dt className="sr-only">Followers</dt>
              <dd>
                <strong>{mission.follower_count}</strong>{' '}
                {mission.follower_count === 1 ? 'follower' : 'followers'}
              </dd>
            </div>
          )}
          {isFundingOpen && (
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <HandCoins size={12} aria-hidden="true" />
              <dt className="sr-only">Funding</dt>
              <dd>Funding open</dd>
            </div>
          )}
        </dl>

        {/* ── Tags ── */}
        {mission.tags_cache.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
            {mission.tags_cache.map((tag) => (
              <span
                key={tag}
                className="rounded px-2 py-0.5 text-xs text-[rgb(var(--muted-foreground))] ring-1 ring-[rgb(var(--border))]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* ── Engagement bar ── */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <FollowButton
            missionId={mission.id}
            missionSlug={slug}
            locale={locale}
            isFollowing={isFollowing}
            followerCount={mission.follower_count}
            userId={user?.id ?? null}
          />
          <ReactionBar
            missionId={mission.id}
            missionSlug={slug}
            likeCount={mission.like_count}
            saveCount={mission.save_count}
            shareCount={mission.share_count}
            userReactions={userReactionKinds}
            userId={user?.id ?? null}
          />
          {/* Fund CTA — visible to non-owners when an NGO stakeholder is linked (rule 6) */}
          {ngoStakeholderId &&
            !(user && (mission.owner_profile_id === user.id || mission.created_by === user.id)) && (
              <FundButton
                missionId={mission.id}
                missionSlug={slug}
                locale={locale}
                ngoStakeholderId={ngoStakeholderId}
                userId={user?.id ?? null}
              />
            )}
        </div>

        <div className="mt-8 space-y-6">
          {/* ── Replication lineage (parent) ── */}
          {replicationParent && (
            <section
              aria-label="Parent mission"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <div className="flex items-center gap-2">
                <GitBranch
                  size={14}
                  aria-hidden="true"
                  className="text-[rgb(var(--muted-foreground))]"
                />
                <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                  Replicated from
                </p>
              </div>
              <Link
                href={`/missions/${replicationParent.slug}` as never}
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                {replicationParent.name}
              </Link>
              <span
                className={[
                  'ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  STATUS_COLORS[replicationParent.status] ?? 'bg-gray-100 text-gray-600',
                ].join(' ')}
              >
                {STATUS_LABELS[replicationParent.status] ?? replicationParent.status}
              </span>
            </section>
          )}

          {/* ── Solution blueprints ── */}
          {solutionBlueprints.length > 0 && (
            <section
              aria-labelledby="templates-heading"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <div className="flex items-center gap-2">
                <FileText size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
                <h2
                  id="templates-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
                >
                  Solution Blueprints
                </h2>
              </div>
              <ol className="mt-3 space-y-2" aria-label="Attached solution blueprints">
                {solutionBlueprints.map((tl) => {
                  const isPrimary = tl.content_id === mission.primary_solution_blueprint_id;
                  return (
                    <li
                      key={tl.content_id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[rgb(var(--border))] bg-white px-3 py-2.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {isPrimary && (
                          <span className="shrink-0 rounded-full bg-[rgb(var(--brand-600))] px-2 py-0.5 text-[10px] font-semibold text-white">
                            Primary
                          </span>
                        )}
                        {tl.content_slug ? (
                          <Link
                            href={`/solution-blueprints/${tl.content_slug}` as never}
                            className="truncate text-sm font-medium text-[rgb(var(--foreground))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                          >
                            {tl.title}
                          </Link>
                        ) : (
                          <span className="truncate text-sm font-medium">{tl.title}</span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="text-[10px] text-[rgb(var(--muted-foreground))]">
                          #{tl.position + 1}
                        </span>
                        <span
                          className={[
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            tl.role === 'anchor'
                              ? 'bg-[rgb(var(--brand-50))] text-[rgb(var(--brand-700))]'
                              : tl.role === 'adopted'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-gray-100 text-gray-600',
                          ].join(' ')}
                        >
                          {TEMPLATE_ROLE_LABELS[tl.role] ?? tl.role}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-3 text-xs text-[rgb(var(--muted-foreground))]">
                Solution Blueprints drive each Action Circle&apos;s execution plan.
              </p>
            </section>
          )}

          {/* ── Action Circles ── */}
          <section aria-labelledby="circles-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="circles-heading" className="flex items-center gap-2 text-base font-semibold">
                <Target size={16} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
                Action Circles
              </h2>
              <Link
                href="/action-circles"
                className="text-xs text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                Browse all circles
              </Link>
            </div>

            {childCircles.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[rgb(var(--border))] p-5 text-center text-sm text-[rgb(var(--muted-foreground))]">
                No Action Circles are linked to this Mission yet.
              </div>
            ) : (
              <ul className="mt-3 space-y-3">
                {childCircles.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/action-circles/${c.slug}` as never}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3 transition-colors hover:border-[rgb(var(--brand-300))] hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      <div className="min-w-0">
                        <span className="truncate text-sm font-medium">{c.name}</span>
                        <dl className="mt-1 flex flex-wrap gap-3 text-xs text-[rgb(var(--muted-foreground))]">
                          <div className="flex items-center gap-1">
                            <Target size={10} aria-hidden="true" />
                            <dd>{c.changeleader_count} leaders</dd>
                          </div>
                          <div className="flex items-center gap-1">
                            <Users size={10} aria-hidden="true" />
                            <dd>{c.member_count} members</dd>
                          </div>
                          {c.anchor_solution_id ? (
                            <div className="flex items-center gap-1 text-[rgb(var(--brand-600))]">
                              <CheckCircle2 size={10} aria-hidden="true" />
                              <dd>
                                Running template:{' '}
                                <span className="font-medium">
                                  {c.anchor_solution_title ?? 'Solution blueprint'}
                                </span>
                              </dd>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <dd>Independent plan</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          CIRCLE_STATUS_COLORS[c.status] ?? 'bg-gray-100 text-gray-600',
                        ].join(' ')}
                      >
                        {CIRCLE_STATUS_LABELS[c.status] ?? c.status}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── Impact metrics (mission-level + child-circle roll-up) ── */}
          {impactMetrics.length > 0 && (
            <section
              aria-labelledby="impact-heading"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart2
                    size={14}
                    aria-hidden="true"
                    className="text-[rgb(var(--brand-600))]"
                  />
                  <h2
                    id="impact-heading"
                    className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
                  >
                    Impact Metrics
                  </h2>
                </div>
                {childCircles.length > 0 && (
                  <span className="flex items-center gap-1 text-[10px] text-[rgb(var(--muted-foreground))]">
                    <TrendingUp size={10} aria-hidden="true" />
                    Mission + circles
                  </span>
                )}
              </div>
              <ul className="mt-3 divide-y divide-[rgb(var(--border))]">
                {impactMetrics.map((metric) => (
                  <li
                    key={metric.metric_name}
                    className="flex items-baseline justify-between gap-4 py-2"
                  >
                    <span className="text-sm text-[rgb(var(--foreground))]">
                      {metric.metric_name}
                      {metric.source_count > 1 && (
                        <span className="ml-1.5 text-[10px] text-[rgb(var(--muted-foreground))]">
                          ({metric.source_count} sources)
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-semibold text-[rgb(var(--brand-700))]">
                      {formatMetricValue(metric.total_value)}
                      {metric.unit && (
                        <span className="ml-0.5 text-xs font-normal text-[rgb(var(--muted-foreground))]">
                          {' '}
                          {metric.unit}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── Stories from child circles ── */}
          {childStories.length > 0 && (
            <section
              aria-labelledby="stories-heading"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <div className="flex items-center gap-2">
                <BookOpen size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
                <h2
                  id="stories-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
                >
                  Stories from this Mission
                </h2>
              </div>
              <ul className="mt-3 space-y-2" aria-label="Mission stories">
                {childStories.map((story) => (
                  <li key={story.content_id}>
                    <Link
                      href={`/stories/${story.slug}` as never}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[rgb(var(--border))] px-3 py-2.5 transition-colors hover:border-[rgb(var(--brand-300))] hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      <span className="min-w-0 truncate text-sm font-medium text-[rgb(var(--foreground))]">
                        {story.title}
                      </span>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          STORY_KIND_COLORS[story.kind] ?? 'bg-gray-100 text-gray-600',
                        ].join(' ')}
                      >
                        {STORY_KIND_LABELS[story.kind] ?? story.kind}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[rgb(var(--muted-foreground))]">
                Stories are written by the Action Circles executing this Mission.
              </p>
            </section>
          )}

          {/* ── Replication children ── */}
          {replicationChildren.length > 0 && (
            <section
              aria-labelledby="replications-heading"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <div className="flex items-center gap-2">
                <GitBranch
                  size={14}
                  aria-hidden="true"
                  className="text-[rgb(var(--muted-foreground))]"
                />
                <h2
                  id="replications-heading"
                  className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
                >
                  Replicated missions ({replicationChildren.length})
                </h2>
              </div>
              <ul className="mt-3 space-y-2">
                {replicationChildren.map((child) => (
                  <li key={child.id}>
                    <Link
                      href={`/missions/${child.slug}` as never}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[rgb(var(--border))] px-3 py-2 text-sm hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      <span className="font-medium">{child.name}</span>
                      <div className="flex items-center gap-2">
                        {child.scope_layer && (
                          <span className="text-xs text-[rgb(var(--muted-foreground))]">
                            {missionScopeLayerLabel(child.scope_layer)}
                          </span>
                        )}
                        <span
                          className={[
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            STATUS_COLORS[child.status] ?? 'bg-gray-100 text-gray-600',
                          ].join(' ')}
                        >
                          {STATUS_LABELS[child.status] ?? child.status}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* ── Similar missions ── */}
        {similarMissions.length > 0 && (
          <section
            aria-labelledby="similar-heading"
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          >
            <div className="flex items-center gap-2">
              <Flame size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
              <h2
                id="similar-heading"
                className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
              >
                You might also be interested in
              </h2>
            </div>
            <ul className="mt-3 space-y-2" aria-label="Similar missions">
              {similarMissions.map((m) => (
                <li key={m.id}>
                  <Link
                    href={`/missions/${m.slug}` as never}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[rgb(var(--border))] px-3 py-2.5 transition-colors hover:border-[rgb(var(--brand-300))] hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-[rgb(var(--foreground))]">
                      {m.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {m.scope_layer && (
                        <span className="text-[10px] text-[rgb(var(--muted-foreground))]">
                          {missionScopeLayerLabel(m.scope_layer)}
                        </span>
                      )}
                      <span
                        className={[
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          STATUS_COLORS[m.status] ?? 'bg-gray-100 text-gray-600',
                        ].join(' ')}
                      >
                        {STATUS_LABELS[m.status] ?? m.status}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Comments ── */}
        <CommentSection
          missionId={mission.id}
          missionSlug={slug}
          locale={locale}
          userId={user?.id ?? null}
          commentCount={mission.comment_count}
          comments={comments}
        />

        {/* ── Footer cross-links ── */}
        <div className="mt-12 rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
            How these connect
          </p>
          <p className="mt-1 max-w-prose text-sm text-[rgb(var(--muted-foreground))]">
            Missions are the strategic layer. Action Circles are the local execution units. Solution
            Templates are the verified plans they run from.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/action-circles"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              <Target size={14} aria-hidden="true" />
              Action Circles
            </Link>
            <Link
              href="/solution-blueprints"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              <FileText size={14} aria-hidden="true" />
              Solution Blueprints
            </Link>
            <Link
              href="/missions"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
            >
              <Flame size={14} aria-hidden="true" />
              All Missions
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
