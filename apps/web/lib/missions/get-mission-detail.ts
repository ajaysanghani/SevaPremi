import { createPublicClient } from '@/lib/supabase/server';
import { getSimilarMissions } from '@sevapremi/db/helpers';

export type MissionDetail = {
  id: string;
  slug: string;
  name: string;
  description_md: string | null;
  goal_md: string | null;
  scope_layer: string | null;
  initiator_kind: string | null;
  status: string;
  current_stage: string | null;
  locality_id: string | null;
  category_id: string | null;
  primary_solution_blueprint_id: string | null;
  replicated_from_mission_id: string | null;
  owner_profile_id: string | null;
  created_by: string;
  target_end_at: string | null;
  circle_count: number;
  member_count: number;
  follower_count: number;
  comment_count: number;
  like_count: number;
  save_count: number;
  share_count: number;
  tags_cache: string[];
  created_at: string;
};

export type ChildCircle = {
  id: string;
  slug: string;
  name: string;
  status: string;
  changeleader_count: number;
  member_count: number;
  anchor_solution_id: string | null;
  anchor_solution_title: string | null;
};

export type SolutionBlueprintLink = {
  content_id: string;
  content_slug: string;
  title: string;
  role: string;
  position: number;
};

// Aggregated across mission-level AND child-circle impact_metrics rows.
// Rows with the same metric_name are summed; unit assumed consistent per metric.
export type AggregatedImpactMetric = {
  metric_name: string;
  total_value: number;
  unit: string | null;
  source_count: number;
  latest_recorded_at: string;
};

export type ChildStory = {
  content_id: string;
  slug: string;
  title: string;
  kind: 'success' | 'failure' | 'interim';
  captured_at: string | null;
};

export type ReplicationSummary = {
  id: string;
  slug: string;
  name: string;
  scope_layer: string | null;
  status: string;
};

export type MissionFullDetail = {
  mission: MissionDetail;
  childCircles: ChildCircle[];
  solutionBlueprints: SolutionBlueprintLink[];
  impactMetrics: AggregatedImpactMetric[];
  childStories: ChildStory[];
  replicationParent: ReplicationSummary | null;
  replicationChildren: ReplicationSummary[];
  isFundingOpen: boolean;
  ngoStakeholderId: string | null;
  similarMissions: ReplicationSummary[];
};

type ContentI18nRow = { locale: string; title: string };
type ContentRow = { id: string; slug: string; content_i18n: ContentI18nRow[] };

function buildTitleMap(rows: ContentRow[]): Map<string, { slug: string; title: string }> {
  const map = new Map<string, { slug: string; title: string }>();
  for (const row of rows) {
    const i18n = row.content_i18n ?? [];
    const title = (i18n.find((x) => x.locale === 'en') ?? i18n[0])?.title ?? row.slug;
    map.set(row.id, { slug: row.slug, title });
  }
  return map;
}

type RawImpactRow = {
  id: string;
  metric_name: string;
  value: string;
  unit: string | null;
  recorded_at: string;
};

function aggregateMetrics(rows: RawImpactRow[]): AggregatedImpactMetric[] {
  const map = new Map<
    string,
    { total: number; unit: string | null; count: number; latest: string }
  >();
  for (const row of rows) {
    const existing = map.get(row.metric_name);
    const value = parseFloat(row.value);
    if (existing) {
      existing.total += value;
      existing.count++;
      if (row.recorded_at > existing.latest) existing.latest = row.recorded_at;
    } else {
      map.set(row.metric_name, {
        total: value,
        unit: row.unit,
        count: 1,
        latest: row.recorded_at,
      });
    }
  }
  return Array.from(map.entries())
    .map(([metric_name, { total, unit, count, latest }]) => ({
      metric_name,
      total_value: total,
      unit,
      source_count: count,
      latest_recorded_at: latest,
    }))
    .sort((a, b) => b.latest_recorded_at.localeCompare(a.latest_recorded_at));
}

export async function getMissionDetail(slug: string): Promise<MissionFullDetail | null> {
  const supabase = createPublicClient();

  const { data: mission } = await supabase
    .from('missions')
    .select(
      'id, slug, name, description_md, goal_md, scope_layer, initiator_kind, status, current_stage, locality_id, category_id, primary_solution_blueprint_id, replicated_from_mission_id, owner_profile_id, created_by, target_end_at, circle_count, member_count, follower_count, comment_count, like_count, save_count, share_count, tags_cache, created_at',
    )
    .eq('slug', slug)
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .maybeSingle();

  if (!mission) return null;

  const missionId = mission.id as string;
  const replicatedFromId = mission.replicated_from_mission_id as string | null;

  const [
    childCirclesResult,
    solutionBlueprintsResult,
    missionImpactMetricsResult,
    replicationChildrenResult,
    fundingOpenResult,
    ngoStakeholderResult,
  ] = await Promise.all([
    supabase
      .from('action_circles')
      .select('id, slug, name, status, changeleader_count, member_count, anchor_solution_id')
      .eq('mission_id', missionId)
      .eq('visibility', 'public')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(20),

    supabase
      .from('mission_solution_blueprints')
      .select('content_id, role, position')
      .eq('mission_id', missionId)
      .order('position', { ascending: true }),

    // Mission-level impact metrics (entity_type='mission')
    supabase
      .from('impact_metrics')
      .select('id, metric_name, value, unit, recorded_at')
      .eq('entity_type', 'mission')
      .eq('entity_id', missionId)
      .order('recorded_at', { ascending: false })
      .limit(20),

    supabase
      .from('missions')
      .select('id, slug, name, scope_layer, status')
      .eq('replicated_from_mission_id', missionId)
      .eq('visibility', 'public')
      .neq('status', 'draft')
      .is('deleted_at', null)
      .limit(10),

    // Funding-open: at least one fund_committed endorsement, not revoked
    supabase
      .from('endorsements')
      .select('entity_id')
      .eq('entity_type', 'mission')
      .eq('entity_id', missionId)
      .eq('kind', 'fund_committed')
      .is('revoked_at', null)
      .limit(1),

    // NGO stakeholder: responsible stakeholder of kind='ngo' for Fund CTA
    supabase
      .from('entity_stakeholders')
      .select('stakeholder_id, stakeholders!inner(kind)')
      .eq('entity_type', 'mission')
      .eq('entity_id', missionId)
      .eq('relation', 'responsible')
      .limit(10),
  ]);

  // ── Child-circle roll-up: impact metrics + stories ────────────────────────
  const childCircleIds = (childCirclesResult.data ?? []).map((c) => c.id as string);

  const [childCircleMetricsResult, childStoriesResult] = await Promise.all([
    childCircleIds.length > 0
      ? supabase
          .from('impact_metrics')
          .select('id, metric_name, value, unit, recorded_at')
          .eq('entity_type', 'action_circle')
          .in('entity_id', childCircleIds)
          .order('recorded_at', { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [] as RawImpactRow[] }),

    // Stories from story_details where action_circle_id is a child of this mission.
    // Only final, publicly-visible stories are surfaced.
    childCircleIds.length > 0
      ? supabase
          .from('story_details')
          .select('content_id, kind, captured_at')
          .in('action_circle_id', childCircleIds)
          .eq('is_final', true)
          .order('captured_at', { ascending: false })
          .limit(5)
      : Promise.resolve({
          data: [] as { content_id: string; kind: string; captured_at: string | null }[],
        }),
  ]);

  // ── Batch-fetch content titles for templates + child-circle anchor solutions + stories ──
  const templateContentIds = (solutionBlueprintsResult.data ?? []).map(
    (r) => r.content_id as string,
  );
  const circleAnchorIds = (childCirclesResult.data ?? [])
    .map((r) => r.anchor_solution_id as string | null)
    .filter((id): id is string => id !== null);
  const storyContentIds = (childStoriesResult.data ?? []).map(
    (r) => (r as { content_id: string }).content_id,
  );
  const allContentIds = [
    ...new Set([...templateContentIds, ...circleAnchorIds, ...storyContentIds]),
  ];

  let contentTitleMap = new Map<string, { slug: string; title: string }>();
  if (allContentIds.length > 0) {
    const { data: contentRows } = await supabase
      .from('content')
      .select('id, slug, content_i18n(locale, title)')
      .in('id', allContentIds)
      .eq('visibility', 'public')
      .eq('moderation_state', 'visible')
      .is('deleted_at', null);
    contentTitleMap = buildTitleMap((contentRows ?? []) as ContentRow[]);
  }

  // ── Assemble results ──────────────────────────────────────────────────────

  const solutionBlueprints: SolutionBlueprintLink[] = (solutionBlueprintsResult.data ?? []).map(
    (t) => {
      const info = contentTitleMap.get(t.content_id as string);
      return {
        content_id: t.content_id as string,
        content_slug: info?.slug ?? '',
        title: info?.title ?? (t.content_id as string).slice(0, 8) + '…',
        role: t.role as string,
        position: t.position as number,
      };
    },
  );

  const childCircles: ChildCircle[] = (childCirclesResult.data ?? []).map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    name: c.name as string,
    status: c.status as string,
    changeleader_count: c.changeleader_count as number,
    member_count: c.member_count as number,
    anchor_solution_id: c.anchor_solution_id as string | null,
    anchor_solution_title: c.anchor_solution_id
      ? (contentTitleMap.get(c.anchor_solution_id as string)?.title ?? null)
      : null,
  }));

  // Unified impact metrics: mission-level + child-circle rows, aggregated by metric_name
  const allImpactRows: RawImpactRow[] = [
    ...((missionImpactMetricsResult.data ?? []) as RawImpactRow[]),
    ...((childCircleMetricsResult.data ?? []) as RawImpactRow[]),
  ];
  const impactMetrics = aggregateMetrics(allImpactRows);

  // Child stories: only those whose content is publicly visible (filtered via contentTitleMap)
  const childStories: ChildStory[] = (
    (childStoriesResult.data ?? []) as {
      content_id: string;
      kind: string;
      captured_at: string | null;
    }[]
  )
    .filter((row) => contentTitleMap.has(row.content_id)) // skip stories with non-public content
    .map((row) => {
      const info = contentTitleMap.get(row.content_id)!;
      return {
        content_id: row.content_id,
        slug: info.slug,
        title: info.title,
        kind: row.kind as 'success' | 'failure' | 'interim',
        captured_at: row.captured_at,
      };
    });

  let replicationParent: ReplicationSummary | null = null;
  if (replicatedFromId) {
    const { data: parent } = await supabase
      .from('missions')
      .select('id, slug, name, scope_layer, status')
      .eq('id', replicatedFromId)
      .eq('visibility', 'public')
      .maybeSingle();
    replicationParent = (parent as ReplicationSummary | null) ?? null;
  }

  const isFundingOpen = ((fundingOpenResult.data ?? []) as unknown[]).length > 0;

  // Resolve the responsible NGO stakeholder (first ngo-kind match).
  type StakeholderRow = { stakeholder_id: string; stakeholders: { kind: string }[] };
  const ngoRow = ((ngoStakeholderResult.data ?? []) as unknown as StakeholderRow[]).find((r) =>
    (r.stakeholders ?? []).some((s) => s.kind === 'ngo'),
  );
  const ngoStakeholderId = ngoRow?.stakeholder_id ?? null;

  // Fetch similar missions via pgvector cosine distance (no-op when no embedding exists).
  const similarMissions = await getSimilarMissions(missionId);

  return {
    mission: mission as MissionDetail,
    childCircles,
    solutionBlueprints,
    impactMetrics,
    childStories,
    replicationParent,
    replicationChildren: (replicationChildrenResult.data ?? []) as ReplicationSummary[],
    isFundingOpen,
    ngoStakeholderId,
    similarMissions,
  };
}
