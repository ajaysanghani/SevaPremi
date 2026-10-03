import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, Target, Users, CheckCircle2, LogIn } from 'lucide-react';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { SectionCrossLinks } from '@/components/section-cross-links';
import { joinActionCircle } from './actions';
import {
  ActionPlanSection,
  type SubprojectRow,
  type MilestoneRow,
  type TaskRow,
  type MemberOption,
} from './_components/ActionPlanSection';
import {
  ProgressSection,
  type StageTransitionRow,
  type ImpactMetricRow,
} from './_components/ProgressSection';
import { OrgAssociationPanel, type CircleOrg } from './_components/OrgAssociationPanel';

// Dynamic — reads auth cookies to personalise the join section.
export const dynamic = 'force-dynamic';

export const personas = ['sevapremi', 'leader', 'expert', 'connector'] as const;

const STATUS_LABELS: Record<string, string> = {
  recruiting: 'Recruiting',
  running: 'Active',
  stalled: 'Needs help',
  completed: 'Completed',
  archived: 'Archived',
  draft: 'Draft',
};

const STATUS_COLORS: Record<string, string> = {
  recruiting: 'bg-blue-50 text-blue-700',
  running: 'bg-emerald-50 text-emerald-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
  archived: 'bg-gray-100 text-gray-500',
  draft: 'bg-gray-50 text-gray-500',
};

const ROLE_LABELS: Record<string, string> = {
  leader: 'SevaLeader',
  coordinator: 'Coordinator',
  contributor: 'Contributor',
  volunteer: 'Volunteer',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('action_circles')
    .select('name, description_md')
    .eq('slug', slug)
    .eq('visibility', 'public')
    .maybeSingle();

  if (!data) return { title: 'Action Circle | SevaPremi' };

  const canonical = `/${locale}/action-circles/${slug}`;
  return {
    title: `${data.name} | Action Circle | SevaPremi`,
    description: data.description_md?.slice(0, 160) ?? undefined,
    alternates: { canonical, languages: { 'en-IN': `/en/action-circles/${slug}` } },
    openGraph: { title: data.name as string, url: canonical, type: 'website' },
  };
}

export default async function ActionCircleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  // Auth (needed for join personalisation — makes this page dynamic)
  const authSupabase = await createClient();
  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  // Circle data — anon read, RLS restricts to public circles
  const publicSupabase = createPublicClient();
  const { data: circle } = await publicSupabase
    .from('action_circles')
    .select(
      `
      id, slug, name, description_md, status, current_stage,
      changeleader_count, member_count, is_open, created_at,
      anchor_solution:content!action_circles_anchor_solution_id_fkey(
        id, slug, content_i18n(locale, title)
      )
    `,
    )
    .eq('slug', slug)
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .maybeSingle();

  if (!circle) notFound();

  // Live member count (anon can read public circle members)
  const { count: liveCount } = await publicSupabase
    .from('action_circle_members')
    .select('*', { count: 'exact', head: true })
    .eq('circle_id', circle.id)
    .is('left_at', null);

  // Membership check for the current user
  let membership: { role: string } | null = null;
  if (user) {
    const { data: mem } = await authSupabase
      .from('action_circle_members')
      .select('role')
      .eq('circle_id', circle.id)
      .eq('profile_id', user.id)
      .maybeSingle();
    membership = mem ?? null;
  }

  // Resolve anchor solution title from embed
  const anchorRaw = circle.anchor_solution as unknown as
    | { id: string; slug: string; content_i18n: { locale: string; title: string }[] }
    | null
    | undefined;
  let anchorSolution: { slug: string; title: string } | null = null;
  if (anchorRaw) {
    const i18n = anchorRaw.content_i18n ?? [];
    const title = (i18n.find((x) => x.locale === 'en') ?? i18n[0])?.title ?? anchorRaw.slug;
    anchorSolution = { slug: anchorRaw.slug, title };
  }

  // Action plan data — members can read; RLS gates writes
  const { data: subprojectsRaw } = await authSupabase
    .from('subprojects')
    .select('id, kind, name, status, budget_paise')
    .eq('circle_id', circle.id)
    .order('created_at');

  const { data: milestonesRaw } = await authSupabase
    .from('milestones')
    .select('id, subproject_id, title, target_date, status, completed_at, budget_paise')
    .eq('circle_id', circle.id)
    .order('target_date', { ascending: true, nullsFirst: false });

  const { data: tasksRaw } = await authSupabase
    .from('tasks')
    .select(
      'id, subproject_id, milestone_id, title, kind, assignee_profile_id, status, due_on, budget_paise',
    )
    .eq('circle_id', circle.id)
    .order('due_on', { ascending: true, nullsFirst: false });

  // Member profiles for the assignee picker
  const { data: membersRaw } = await publicSupabase
    .from('action_circle_members')
    .select('profile_id')
    .eq('circle_id', circle.id)
    .is('left_at', null);

  const memberIds = (membersRaw ?? []).map((m) => m.profile_id as string);
  let memberOptions: MemberOption[] = [];
  if (memberIds.length > 0) {
    const { data: memberProfiles } = await publicSupabase
      .from('profiles')
      .select('id, username, display_name')
      .in('id', memberIds);
    memberOptions = (memberProfiles ?? []).map((p) => ({
      profileId: p.id as string,
      displayName: (p.display_name as string | null) ?? (p.username as string),
    }));
  }

  const subprojects: SubprojectRow[] = (subprojectsRaw ?? []) as SubprojectRow[];
  const milestones: MilestoneRow[] = (milestonesRaw ?? []) as MilestoneRow[];
  const tasks: TaskRow[] = (tasksRaw ?? []) as TaskRow[];

  // Stage transitions (last 10)
  const { data: transitionsRaw } = await authSupabase
    .from('stage_transitions')
    .select('id, from_stage, to_stage, occurred_at, reason')
    .eq('entity_type', 'action_circle')
    .eq('entity_id', circle.id)
    .order('occurred_at', { ascending: false })
    .limit(10);

  // Impact metrics (newest first)
  const { data: metricsRaw } = await authSupabase
    .from('impact_metrics')
    .select('id, metric_name, value, unit, recorded_at')
    .eq('entity_type', 'action_circle')
    .eq('entity_id', circle.id)
    .order('recorded_at', { ascending: false });

  const transitions: StageTransitionRow[] = (transitionsRaw ?? []) as StageTransitionRow[];
  const metrics: ImpactMetricRow[] = (metricsRaw ?? []) as ImpactMetricRow[];

  // Associated orgs/NGOs (multiple teams can back one circle). Two reads to
  // avoid relying on a PostgREST embed FK: links first, then the stakeholders.
  const { data: orgLinks } = await publicSupabase
    .from('entity_stakeholders')
    .select('relation, stakeholder_id')
    .eq('entity_type', 'action_circle')
    .eq('entity_id', circle.id);

  let circleOrgs: CircleOrg[] = [];
  const orgIds = [...new Set((orgLinks ?? []).map((l) => l.stakeholder_id as string))];
  if (orgIds.length > 0) {
    const { data: orgRows } = await publicSupabase
      .from('stakeholders')
      .select('id, name, slug, kind, verified')
      .in('id', orgIds)
      .is('deleted_at', null);
    const byId = new Map((orgRows ?? []).map((o) => [o.id as string, o]));
    circleOrgs = (orgLinks ?? []).flatMap((l) => {
      const o = byId.get(l.stakeholder_id as string);
      if (!o) return [];
      return [
        {
          id: o.id as string,
          name: o.name as string,
          slug: o.slug as string,
          kind: (o.kind as string | null) ?? null,
          verified: Boolean(o.verified),
          relation: l.relation as string,
        },
      ];
    });
  }

  // notFound() throws above, so circle is non-null here; the closure can't see that narrowing.
  async function joinThisCircle() {
    'use server';
    await joinActionCircle(circle!.id as string, circle!.slug as string);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Project',
    name: circle.name,
    description: circle.description_md ?? undefined,
    url: `https://sevapremi.com/${locale}/action-circles/${slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-3xl px-6 py-10">
        {/* Back link */}
        <Link
          href="/action-circles"
          className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Action Circles
        </Link>

        {/* Hero */}
        <header className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={[
                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                STATUS_COLORS[circle.status as string] ?? 'bg-gray-100 text-gray-600',
              ].join(' ')}
            >
              {STATUS_LABELS[circle.status as string] ?? circle.status}
            </span>
            {circle.current_stage && (
              <span className="text-xs text-[rgb(var(--muted-foreground))]">
                Stage: {circle.current_stage}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            {circle.name as string}
          </h1>
          {circle.description_md && (
            <p className="mt-3 max-w-prose text-base text-[rgb(var(--muted-foreground))]">
              {circle.description_md as string}
            </p>
          )}
        </header>

        <div className="mt-8 space-y-4">
          {/* Anchor solution / Independent plan */}
          {anchorSolution ? (
            <section
              aria-label="Running from solution blueprint"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                Running template
              </p>
              <Link
                href={`/solution-blueprints/${anchorSolution.slug}` as never}
                className="mt-1 inline-flex items-center gap-1.5 text-base font-medium text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                {anchorSolution.title}
              </Link>
              <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                Verified Solution Blueprint
              </p>
            </section>
          ) : (
            <section
              aria-label="Plan type"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                Running from
              </p>
              <p className="mt-1 text-base font-medium text-[rgb(var(--foreground))]">
                Independent plan
              </p>
              <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                This circle follows its own custom plan, not anchored to a Solution Blueprint.
              </p>
            </section>
          )}

          {/* Team & join */}
          <section
            aria-label="Team and membership"
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Team
            </p>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
              <div className="flex items-center gap-1.5">
                <Target size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
                <dt className="sr-only">SevaLeaders</dt>
                <dd>
                  <strong>{circle.changeleader_count as number}</strong> SevaLeaders
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Users
                  size={14}
                  aria-hidden="true"
                  className="text-[rgb(var(--muted-foreground))]"
                />
                <dt className="sr-only">Members</dt>
                <dd>
                  <strong>{liveCount ?? (circle.member_count as number)}</strong> members
                </dd>
              </div>
            </dl>

            {/* Join section — personalised */}
            <div className="mt-5 border-t border-[rgb(var(--border))] pt-4">
              {membership ? (
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  You&apos;re a member — {ROLE_LABELS[membership.role] ?? membership.role}
                </p>
              ) : user ? (
                circle.is_open ? (
                  <form action={joinThisCircle}>
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                    >
                      <Users size={15} aria-hidden="true" />
                      Join this circle
                    </button>
                    <p className="mt-2 text-xs text-[rgb(var(--muted-foreground))]">
                      You&apos;ll join as a contributor.
                    </p>
                  </form>
                ) : (
                  <p className="text-sm text-[rgb(var(--muted-foreground))]">
                    This circle is not accepting new members right now.
                  </p>
                )
              ) : (
                <Link
                  href={`/login?next=/${locale}/action-circles/${slug}` as never}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                >
                  <LogIn size={15} aria-hidden="true" />
                  Sign in to join
                </Link>
              )}
            </div>
          </section>

          {/* Teams & organisations */}
          <OrgAssociationPanel
            circleId={circle.id as string}
            circleSlug={slug}
            isLeader={membership?.role === 'leader'}
            orgs={circleOrgs}
          />
        </div>

        {/* Progress & Impact */}
        <ProgressSection
          circleId={circle.id as string}
          circleSlug={slug}
          currentStage={(circle.current_stage as string | null) ?? null}
          isLeader={membership?.role === 'leader'}
          isMember={!!membership}
          transitions={transitions}
          metrics={metrics}
        />

        {/* Action plan */}
        <ActionPlanSection
          circleId={circle.id as string}
          circleSlug={slug}
          isMember={!!membership}
          subprojects={subprojects}
          milestones={milestones}
          tasks={tasks}
          members={memberOptions}
        />

        <div className="mt-10">
          <SectionCrossLinks current="circle" />
        </div>
      </div>
    </>
  );
}
