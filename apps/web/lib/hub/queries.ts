import 'server-only';
import { createPublicClient, createClient } from '@/lib/supabase/server';

// Section row types returned by hub fetchers — consumed by HubSection / EntityMiniCard.

export type HubProblemRow = {
  id: string;
  slug: string;
  title: string | null;
  excerpt: string | null;
  localityName: string | null;
  likeCount: number;
  verifyCount: number;
  createdAt: string;
};

export type HubCircleRow = {
  id: string;
  slug: string;
  name: string;
  status: string;
  memberCount: number;
  changeleaderCount: number;
  createdAt: string;
};

export type HubMissionRow = {
  id: string;
  slug: string;
  name: string;
  status: string;
  scopeLayer: string | null;
  circleCount: number;
  memberCount: number;
  createdAt: string;
};

export type HubEventRow = {
  id: string;
  slug: string;
  name: string;
  startsAt: string;
  localityName: string | null;
  format: string | null;
};

export type HubOrgRow = {
  id: string;
  name: string;
  mandateType: string | null;
  localityName: string | null;
};

export type HubTagStats = {
  problemCount: number;
  circleCount: number;
  missionCount: number;
  eventCount: number;
  orgCount: number;
};

// ---------------------------------------------------------------------------
// Tag hub — resolve UUID from canonical_tag slug
// ---------------------------------------------------------------------------

export async function fetchTagEntityId(slug: string): Promise<string | null> {
  const supabase = createPublicClient();
  const { data } = await supabase.from('tags').select('id').eq('canonical_tag', slug).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

// ---------------------------------------------------------------------------
// Tag hub stats (one row from hub_tag_stats view)
// ---------------------------------------------------------------------------

export async function fetchHubTagStats(tagId: string): Promise<HubTagStats> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('hub_tag_stats')
    .select('problem_count, circle_count, mission_count, event_count, org_count')
    .eq('tag_id', tagId)
    .maybeSingle();
  if (!data)
    return { problemCount: 0, circleCount: 0, missionCount: 0, eventCount: 0, orgCount: 0 };
  type R = {
    problem_count: number;
    circle_count: number;
    mission_count: number;
    event_count: number;
    org_count: number;
  };
  const r = data as R;
  return {
    problemCount: r.problem_count ?? 0,
    circleCount: r.circle_count ?? 0,
    missionCount: r.mission_count ?? 0,
    eventCount: r.event_count ?? 0,
    orgCount: r.org_count ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Follower count (entity_follow_counts view — aggregate, no identity)
// ---------------------------------------------------------------------------

export async function fetchEntityFollowerCount(
  entityType: 'locality' | 'category' | 'tag',
  entityId: string,
): Promise<number> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('entity_follow_counts')
    .select('follower_count')
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .maybeSingle();
  return Number((data as { follower_count: number } | null)?.follower_count ?? 0);
}

// ---------------------------------------------------------------------------
// Check if signed-in user follows an entity (locality|category|tag)
// ---------------------------------------------------------------------------

export async function checkUserFollowsEntity(
  entityType: 'locality' | 'category' | 'tag',
  entityId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from('user_follows')
    .select('entity_id')
    .eq('follower_id', user.id)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .maybeSingle();
  return data != null;
}

// ---------------------------------------------------------------------------
// Tag hub — circles tagged via entity_tags
// ---------------------------------------------------------------------------

export async function fetchTagHubCircles(tagId: string, limit = 6): Promise<HubCircleRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_tags')
    .select('entity_id')
    .eq('entity_type', 'action_circle')
    .eq('tag_id', tagId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('action_circles')
    .select('id, slug, name, status, member_count, changeleader_count, created_at')
    .in('id', ids)
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    member_count: number;
    changeleader_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    memberCount: r.member_count,
    changeleaderCount: r.changeleader_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Tag hub — missions tagged via entity_tags
// ---------------------------------------------------------------------------

export async function fetchTagHubMissions(tagId: string, limit = 6): Promise<HubMissionRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_tags')
    .select('entity_id')
    .eq('entity_type', 'mission')
    .eq('tag_id', tagId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('missions')
    .select('id, slug, name, status, scope_layer, circle_count, member_count, created_at')
    .in('id', ids)
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    scope_layer: string | null;
    circle_count: number;
    member_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    scopeLayer: r.scope_layer,
    circleCount: r.circle_count,
    memberCount: r.member_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Tag hub — events tagged via entity_tags
// ---------------------------------------------------------------------------

export async function fetchTagHubEvents(tagId: string, limit = 6): Promise<HubEventRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_tags')
    .select('entity_id')
    .eq('entity_type', 'event')
    .eq('tag_id', tagId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('events')
    .select('id, slug, title, starts_at, format, localities(name)')
    .in('id', ids)
    .eq('visibility', 'public')
    .neq('status', 'cancelled')
    .order('starts_at', { ascending: true })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    title: string;
    starts_at: string;
    format: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.title,
    startsAt: r.starts_at,
    localityName: r.localities?.name ?? null,
    format: r.format,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — types
// ---------------------------------------------------------------------------

export type HubLocalityStats = {
  memberCount: number;
  problemCount: number;
  circleCount: number;
  missionCount: number;
  eventCount: number;
  localCircleCount: number;
  orgCount: number;
};

export type HubMemberRow = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  defaultPersona: string | null;
};

export type HubLocalCircleRow = {
  id: string;
  slug: string;
  name: string;
  memberCount: number;
};

export type ChildLocality = {
  id: string;
  slug: string;
  name: string;
};

// ---------------------------------------------------------------------------
// Tag hub — orgs (stakeholders) tagged via entity_tags
// ---------------------------------------------------------------------------

export async function fetchTagHubOrgs(tagId: string, limit = 6): Promise<HubOrgRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_tags')
    .select('entity_id')
    .eq('entity_type', 'stakeholder')
    .eq('tag_id', tagId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('stakeholders')
    .select('id, name, mandate_type, localities(name)')
    .in('id', ids)
    .is('deleted_at', null)
    .order('name')
    .limit(limit);

  type R = {
    id: string;
    name: string;
    mandate_type: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    name: r.name,
    mandateType: r.mandate_type,
    localityName: r.localities?.name ?? null,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub stats (hub_locality_stats view — one row per locality)
// ---------------------------------------------------------------------------

export async function fetchHubLocalityStats(localityId: string): Promise<HubLocalityStats> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('hub_locality_stats')
    .select(
      'member_count, problem_count, circle_count, mission_count, event_count, local_circle_count, org_count',
    )
    .eq('locality_id', localityId)
    .maybeSingle();
  if (!data)
    return {
      memberCount: 0,
      problemCount: 0,
      circleCount: 0,
      missionCount: 0,
      eventCount: 0,
      localCircleCount: 0,
      orgCount: 0,
    };
  type R = {
    member_count: number;
    problem_count: number;
    circle_count: number;
    mission_count: number;
    event_count: number;
    local_circle_count: number;
    org_count: number;
  };
  const r = data as R;
  return {
    memberCount: r.member_count ?? 0,
    problemCount: r.problem_count ?? 0,
    circleCount: r.circle_count ?? 0,
    missionCount: r.mission_count ?? 0,
    eventCount: r.event_count ?? 0,
    localCircleCount: r.local_circle_count ?? 0,
    orgCount: r.org_count ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Locality hub — members via members_directory view
// ---------------------------------------------------------------------------

export async function fetchLocalityHubMembers(
  localityId: string,
  limit = 6,
): Promise<HubMemberRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('members_directory')
    .select('id, username, display_name, avatar_url, default_persona')
    .eq('primary_locality_id', localityId)
    .order('created_at', { ascending: false })
    .limit(limit);
  type R = {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    default_persona: string | null;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    avatarUrl: r.avatar_url,
    defaultPersona: r.default_persona,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — action circles by locality_id
// ---------------------------------------------------------------------------

export async function fetchLocalityHubCircles(
  localityId: string,
  limit = 6,
): Promise<HubCircleRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('action_circles')
    .select('id, slug, name, status, member_count, changeleader_count, created_at')
    .eq('locality_id', localityId)
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);
  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    member_count: number;
    changeleader_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    memberCount: r.member_count,
    changeleaderCount: r.changeleader_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — missions by locality_id
// ---------------------------------------------------------------------------

export async function fetchLocalityHubMissions(
  localityId: string,
  limit = 6,
): Promise<HubMissionRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('missions')
    .select('id, slug, name, status, scope_layer, circle_count, member_count, created_at')
    .eq('locality_id', localityId)
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);
  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    scope_layer: string | null;
    circle_count: number;
    member_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    scopeLayer: r.scope_layer,
    circleCount: r.circle_count,
    memberCount: r.member_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — events by locality_id
// ---------------------------------------------------------------------------

export async function fetchLocalityHubEvents(
  localityId: string,
  limit = 6,
): Promise<HubEventRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('events')
    .select('id, slug, title, starts_at, format, localities(name)')
    .eq('locality_id', localityId)
    .eq('visibility', 'public')
    .neq('status', 'cancelled')
    .order('starts_at', { ascending: true })
    .limit(limit);
  type R = {
    id: string;
    slug: string;
    title: string;
    starts_at: string;
    format: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.title,
    startsAt: r.starts_at,
    localityName: r.localities?.name ?? null,
    format: r.format,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — local circles by locality_id
// ---------------------------------------------------------------------------

export async function fetchLocalityHubLocalCircles(
  localityId: string,
  limit = 6,
): Promise<HubLocalCircleRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('local_circles')
    .select('id, slug, name, member_count')
    .eq('locality_id', localityId)
    .eq('is_active', true)
    .order('member_count', { ascending: false })
    .limit(limit);
  type R = {
    id: string;
    slug: string;
    name: string;
    member_count: number;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    memberCount: r.member_count,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — orgs (stakeholders) by locality_id
// ---------------------------------------------------------------------------

export async function fetchLocalityHubOrgs(localityId: string, limit = 6): Promise<HubOrgRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('stakeholders')
    .select('id, name, mandate_type, localities(name)')
    .eq('locality_id', localityId)
    .is('deleted_at', null)
    .order('name')
    .limit(limit);
  type R = {
    id: string;
    name: string;
    mandate_type: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    name: r.name,
    mandateType: r.mandate_type,
    localityName: r.localities?.name ?? null,
  }));
}

// ---------------------------------------------------------------------------
// Locality hub — solution blueprints (P4.1.3): the "co-create once, replicate
// anywhere" proof made concrete. Two sources, own-locality first: blueprints
// curated for this locality's own problems (via problem_solution_blueprints,
// same join problems/[slug]/page.tsx already uses), then blueprints proven
// at sibling localities sharing the same archetype. `blueprint_card_view`
// (20260625000001_*.sql) already scopes to type='solution_blueprint' and
// workflow_state='active' — no need to re-filter here.
// ---------------------------------------------------------------------------

export type HubBlueprintRow = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  isVerified: boolean;
  adoptedCount: number;
  actionCircleCount: number;
  /** 'here' = curated for a problem raised in this locality; 'replicated' = proven at a sibling archetype locality. */
  source: 'here' | 'replicated';
};

type BlueprintCardRow = {
  content_id: string;
  slug: string;
  title: string | null;
  tagline: string | null;
  is_verified: boolean;
  adopted_count: number | null;
  action_circle_count: number | null;
};

function toHubBlueprintRow(r: BlueprintCardRow, source: 'here' | 'replicated'): HubBlueprintRow {
  return {
    id: r.content_id,
    slug: r.slug,
    title: r.title ?? r.slug,
    tagline: r.tagline,
    isVerified: Boolean(r.is_verified),
    adoptedCount: r.adopted_count ?? 0,
    actionCircleCount: r.action_circle_count ?? 0,
    source,
  };
}

export async function fetchLocalityHubBlueprints(
  localityId: string,
  archetype: string | null,
  limit = 6,
): Promise<HubBlueprintRow[]> {
  const supabase = createPublicClient();
  const rows: HubBlueprintRow[] = [];
  const seen = new Set<string>();

  const { data: ownProblems } = await supabase
    .from('content')
    .select('id')
    .eq('locality_id', localityId)
    .eq('type', 'problem')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null);
  const ownProblemIds = ((ownProblems ?? []) as Array<{ id: string }>).map((r) => r.id);

  if (ownProblemIds.length > 0) {
    const { data: psb } = await supabase
      .from('problem_solution_blueprints')
      .select('blueprint_content_id, position')
      .in('problem_content_id', ownProblemIds)
      .order('position', { ascending: true });
    const ownBlueprintIds = [
      ...new Set(
        ((psb ?? []) as Array<{ blueprint_content_id: string }>).map((r) => r.blueprint_content_id),
      ),
    ];
    if (ownBlueprintIds.length > 0) {
      const { data: ownCards } = await supabase
        .from('blueprint_card_view')
        .select('content_id, slug, title, tagline, is_verified, adopted_count, action_circle_count')
        .in('content_id', ownBlueprintIds);
      for (const r of (ownCards ?? []) as BlueprintCardRow[]) {
        if (seen.has(r.content_id)) continue;
        seen.add(r.content_id);
        rows.push(toHubBlueprintRow(r, 'here'));
      }
    }
  }

  if (rows.length < limit && archetype) {
    const { data: siblings } = await supabase
      .from('localities')
      .select('id')
      .eq('archetype', archetype)
      .neq('id', localityId);
    const siblingIds = ((siblings ?? []) as Array<{ id: string }>).map((r) => r.id);

    if (siblingIds.length > 0) {
      const { data: siblingCards } = await supabase
        .from('blueprint_card_view')
        .select('content_id, slug, title, tagline, is_verified, adopted_count, action_circle_count')
        .in('locality_id', siblingIds)
        .order('adopted_count', { ascending: false })
        .limit(limit);
      for (const r of (siblingCards ?? []) as BlueprintCardRow[]) {
        if (seen.has(r.content_id)) continue;
        seen.add(r.content_id);
        rows.push(toHubBlueprintRow(r, 'replicated'));
      }
    }
  }

  return rows.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Child localities (navigation chips on locality hub)
// ---------------------------------------------------------------------------

export async function fetchChildLocalities(parentId: string): Promise<ChildLocality[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('localities')
    .select('id, slug, name')
    .eq('parent_id', parentId)
    .order('name')
    .limit(20);
  return (data ?? []) as ChildLocality[];
}

// ---------------------------------------------------------------------------
// Category hub — types
// ---------------------------------------------------------------------------

export type HubCategoryStats = {
  problemCount: number;
  circleCount: number;
  missionCount: number;
  eventCount: number;
  orgCount: number;
};

export type HubTopTag = {
  id: string;
  canonicalTag: string;
  usageCount: number;
};

export type SubCategory = {
  id: string;
  slug: string;
  label: string;
  icon: string | null;
};

// ---------------------------------------------------------------------------
// Category hub — resolve UUID from slug
// ---------------------------------------------------------------------------

export async function fetchCategoryEntityId(slug: string): Promise<string | null> {
  const supabase = createPublicClient();
  const { data } = await supabase.from('categories').select('id').eq('slug', slug).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

// ---------------------------------------------------------------------------
// Category hub stats (hub_category_stats view)
// ---------------------------------------------------------------------------

export async function fetchHubCategoryStats(categoryId: string): Promise<HubCategoryStats> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('hub_category_stats')
    .select('problem_count, circle_count, mission_count, event_count, org_count')
    .eq('category_id', categoryId)
    .maybeSingle();
  if (!data)
    return { problemCount: 0, circleCount: 0, missionCount: 0, eventCount: 0, orgCount: 0 };
  type R = {
    problem_count: number;
    circle_count: number;
    mission_count: number;
    event_count: number;
    org_count: number;
  };
  const r = data as R;
  return {
    problemCount: r.problem_count ?? 0,
    circleCount: r.circle_count ?? 0,
    missionCount: r.mission_count ?? 0,
    eventCount: r.event_count ?? 0,
    orgCount: r.org_count ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Category hub — problems by category_id (content table)
// ---------------------------------------------------------------------------

export async function fetchCategoryHubProblems(
  categoryId: string,
  limit = 6,
): Promise<HubProblemRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('content')
    .select('id, slug, title, excerpt, localities(name), like_count, verify_count, created_at')
    .eq('category_id', categoryId)
    .eq('type', 'problem')
    .eq('moderation_state', 'visible')
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    title: string | null;
    excerpt: string | null;
    localities: { name: string } | null;
    like_count: number;
    verify_count: number;
    created_at: string;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    localityName: r.localities?.name ?? null,
    likeCount: r.like_count,
    verifyCount: r.verify_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — missions by category_id (missions table)
// ---------------------------------------------------------------------------

export async function fetchCategoryHubMissions(
  categoryId: string,
  limit = 6,
): Promise<HubMissionRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('missions')
    .select('id, slug, name, status, scope_layer, circle_count, member_count, created_at')
    .eq('category_id', categoryId)
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    scope_layer: string | null;
    circle_count: number;
    member_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    scopeLayer: r.scope_layer,
    circleCount: r.circle_count,
    memberCount: r.member_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — circles via entity_categories
// ---------------------------------------------------------------------------

export async function fetchCategoryHubCircles(
  categoryId: string,
  limit = 6,
): Promise<HubCircleRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_categories')
    .select('entity_id')
    .eq('entity_type', 'action_circle')
    .eq('category_id', categoryId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('action_circles')
    .select('id, slug, name, status, member_count, changeleader_count, created_at')
    .in('id', ids)
    .eq('visibility', 'public')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    name: string;
    status: string;
    member_count: number;
    changeleader_count: number;
    created_at: string;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    status: r.status,
    memberCount: r.member_count,
    changeleaderCount: r.changeleader_count,
    createdAt: r.created_at,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — events via entity_categories
// ---------------------------------------------------------------------------

export async function fetchCategoryHubEvents(
  categoryId: string,
  limit = 6,
): Promise<HubEventRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_categories')
    .select('entity_id')
    .eq('entity_type', 'event')
    .eq('category_id', categoryId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('events')
    .select('id, slug, title, starts_at, format, localities(name)')
    .in('id', ids)
    .eq('visibility', 'public')
    .neq('status', 'cancelled')
    .order('starts_at', { ascending: true })
    .limit(limit);

  type R = {
    id: string;
    slug: string;
    title: string;
    starts_at: string;
    format: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.title,
    startsAt: r.starts_at,
    localityName: r.localities?.name ?? null,
    format: r.format,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — orgs (stakeholders) via entity_categories
// ---------------------------------------------------------------------------

export async function fetchCategoryHubOrgs(categoryId: string, limit = 6): Promise<HubOrgRow[]> {
  const supabase = createPublicClient();
  const { data: links } = await supabase
    .from('entity_categories')
    .select('entity_id')
    .eq('entity_type', 'stakeholder')
    .eq('category_id', categoryId);

  const ids = (links ?? []).map((r) => (r as { entity_id: string }).entity_id);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from('stakeholders')
    .select('id, name, mandate_type, localities(name)')
    .in('id', ids)
    .is('deleted_at', null)
    .order('name')
    .limit(limit);

  type R = {
    id: string;
    name: string;
    mandate_type: string | null;
    localities: { name: string } | null;
  };
  return ((data ?? []) as unknown as R[]).map((r) => ({
    id: r.id,
    name: r.name,
    mandateType: r.mandate_type,
    localityName: r.localities?.name ?? null,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — top tags by category slug (tags.category = categorySlug)
// ---------------------------------------------------------------------------

export async function fetchCategoryHubTopTags(
  categorySlug: string,
  limit = 8,
): Promise<HubTopTag[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('tags')
    .select('id, canonical_tag, usage_count')
    .eq('category', categorySlug)
    .order('usage_count', { ascending: false })
    .limit(limit);

  type R = { id: string; canonical_tag: string; usage_count: number };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    canonicalTag: r.canonical_tag,
    usageCount: r.usage_count,
  }));
}

// ---------------------------------------------------------------------------
// Category hub — sub-categories (categories.parent_id = categoryId)
// ---------------------------------------------------------------------------

export async function fetchSubCategories(parentId: string): Promise<SubCategory[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('categories')
    .select('id, slug, label, icon')
    .eq('parent_id', parentId)
    .order('display_order')
    .limit(30);

  type R = { id: string; slug: string; label: string; icon: string | null };
  return (data ?? []) as R[];
}

// ---------------------------------------------------------------------------
// Fetch all top-level categories (for index page — DB-driven)
// ---------------------------------------------------------------------------

export type TopLevelCategory = {
  id: string;
  slug: string;
  label: string;
  icon: string | null;
  displayOrder: number;
};

export async function fetchTopLevelCategories(): Promise<TopLevelCategory[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('categories')
    .select('id, slug, label, icon, display_order')
    .is('parent_id', null)
    .order('display_order');

  type R = {
    id: string;
    slug: string;
    label: string;
    icon: string | null;
    display_order: number;
  };
  return ((data ?? []) as R[]).map((r) => ({
    id: r.id,
    slug: r.slug,
    label: r.label,
    icon: r.icon,
    displayOrder: r.display_order,
  }));
}
