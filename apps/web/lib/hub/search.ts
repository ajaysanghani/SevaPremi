import 'server-only';
import { createPublicClient } from '@/lib/supabase/server';
import type { HubKind } from './registry';
import type {
  HubProblemRow,
  HubCircleRow,
  HubMissionRow,
  HubEventRow,
  HubOrgRow,
  HubMemberRow,
} from './queries';

export type HubSort = 'recent' | 'active' | 'top';

export type HubSearchFilters = {
  sort?: HubSort;
};

export type HubSearchSection<T> = {
  rows: T[];
  count: number;
};

export type HubSearchResults = {
  problems: HubSearchSection<HubProblemRow>;
  circles: HubSearchSection<HubCircleRow>;
  missions: HubSearchSection<HubMissionRow>;
  events: HubSearchSection<HubEventRow>;
  orgs: HubSearchSection<HubOrgRow>;
  members: HubSearchSection<HubMemberRow>;
  total: number;
};

const LIMIT = 6;

// ---------------------------------------------------------------------------
// Sort helpers
// ---------------------------------------------------------------------------

type SortSpec = { col: string; asc: boolean };

function sortSpec(section: string, sort: HubSort): SortSpec {
  switch (sort) {
    case 'active':
      if (section === 'problems') return { col: 'like_count', asc: false };
      if (section === 'events') return { col: 'starts_at', asc: true };
      return { col: 'member_count', asc: false };
    case 'top':
      if (section === 'problems') return { col: 'verify_count', asc: false };
      if (section === 'missions') return { col: 'circle_count', asc: false };
      if (section === 'events') return { col: 'starts_at', asc: true };
      return { col: 'member_count', asc: false };
    default: // recent
      if (section === 'events') return { col: 'starts_at', asc: true };
      return { col: 'created_at', asc: false };
  }
}

// ---------------------------------------------------------------------------
// Shared safe empty
// ---------------------------------------------------------------------------

const EMPTY = { rows: [], count: 0 };

// ---------------------------------------------------------------------------
// Problem search (content table) — used by all three hub kinds
// ---------------------------------------------------------------------------

function buildProblemBase(supabase: ReturnType<typeof createPublicClient>) {
  return supabase
    .from('content')
    .select('id, slug, title, excerpt, localities(name), like_count, verify_count, created_at', {
      count: 'exact',
    })
    .eq('type', 'problem')
    .eq('moderation_state', 'visible')
    .eq('visibility', 'public')
    .is('deleted_at', null);
}

type ProblemBase = ReturnType<typeof buildProblemBase>;

async function searchProblems(
  scopeFilter: (base: ProblemBase) => ProblemBase,
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubProblemRow>> {
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('problems', sort);
    const base = buildProblemBase(supabase);
    const scoped = scopeFilter(base);

    const { data, count } = await scoped
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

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
    const rows: HubProblemRow[] = ((data ?? []) as unknown as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      localityName: r.localities?.name ?? null,
      likeCount: r.like_count,
      verifyCount: r.verify_count,
      createdAt: r.created_at,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// Circles search
// ---------------------------------------------------------------------------

async function searchCirclesById(
  ids: string[],
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubCircleRow>> {
  if (ids.length === 0) return EMPTY;
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('circles', sort);
    const { data, count } = await supabase
      .from('action_circles')
      .select('id, slug, name, status, member_count, changeleader_count, created_at', {
        count: 'exact',
      })
      .in('id', ids)
      .eq('visibility', 'public')
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

    type R = {
      id: string;
      slug: string;
      name: string;
      status: string;
      member_count: number;
      changeleader_count: number;
      created_at: string;
    };
    const rows: HubCircleRow[] = ((data ?? []) as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      status: r.status,
      memberCount: r.member_count,
      changeleaderCount: r.changeleader_count,
      createdAt: r.created_at,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

async function searchCirclesByLocality(
  localityId: string,
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubCircleRow>> {
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('circles', sort);
    const { data, count } = await supabase
      .from('action_circles')
      .select('id, slug, name, status, member_count, changeleader_count, created_at', {
        count: 'exact',
      })
      .eq('locality_id', localityId)
      .eq('visibility', 'public')
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

    type R = {
      id: string;
      slug: string;
      name: string;
      status: string;
      member_count: number;
      changeleader_count: number;
      created_at: string;
    };
    const rows: HubCircleRow[] = ((data ?? []) as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      status: r.status,
      memberCount: r.member_count,
      changeleaderCount: r.changeleader_count,
      createdAt: r.created_at,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// Missions search
// ---------------------------------------------------------------------------

async function searchMissionsById(
  ids: string[],
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubMissionRow>> {
  if (ids.length === 0) return EMPTY;
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('missions', sort);
    const { data, count } = await supabase
      .from('missions')
      .select('id, slug, name, status, scope_layer, circle_count, member_count, created_at', {
        count: 'exact',
      })
      .in('id', ids)
      .eq('visibility', 'public')
      .neq('status', 'draft')
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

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
    const rows: HubMissionRow[] = ((data ?? []) as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      status: r.status,
      scopeLayer: r.scope_layer,
      circleCount: r.circle_count,
      memberCount: r.member_count,
      createdAt: r.created_at,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

async function searchMissionsByColumn(
  col: 'locality_id' | 'category_id',
  val: string,
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubMissionRow>> {
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('missions', sort);
    const { data, count } = await supabase
      .from('missions')
      .select('id, slug, name, status, scope_layer, circle_count, member_count, created_at', {
        count: 'exact',
      })
      .eq(col, val)
      .eq('visibility', 'public')
      .neq('status', 'draft')
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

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
    const rows: HubMissionRow[] = ((data ?? []) as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      status: r.status,
      scopeLayer: r.scope_layer,
      circleCount: r.circle_count,
      memberCount: r.member_count,
      createdAt: r.created_at,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// Events search
// ---------------------------------------------------------------------------

async function searchEventsById(
  ids: string[],
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubEventRow>> {
  if (ids.length === 0) return EMPTY;
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('events', sort);
    const { data, count } = await supabase
      .from('events')
      .select('id, slug, title, starts_at, format, localities(name)', { count: 'exact' })
      .in('id', ids)
      .eq('visibility', 'public')
      .neq('status', 'cancelled')
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

    type R = {
      id: string;
      slug: string;
      title: string;
      starts_at: string;
      format: string | null;
      localities: { name: string } | null;
    };
    const rows: HubEventRow[] = ((data ?? []) as unknown as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.title,
      startsAt: r.starts_at,
      localityName: r.localities?.name ?? null,
      format: r.format,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

async function searchEventsByLocality(
  localityId: string,
  q: string,
  sort: HubSort,
): Promise<HubSearchSection<HubEventRow>> {
  try {
    const supabase = createPublicClient();
    const spec = sortSpec('events', sort);
    const { data, count } = await supabase
      .from('events')
      .select('id, slug, title, starts_at, format, localities(name)', { count: 'exact' })
      .eq('locality_id', localityId)
      .eq('visibility', 'public')
      .neq('status', 'cancelled')
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order(spec.col, { ascending: spec.asc })
      .limit(LIMIT);

    type R = {
      id: string;
      slug: string;
      title: string;
      starts_at: string;
      format: string | null;
      localities: { name: string } | null;
    };
    const rows: HubEventRow[] = ((data ?? []) as unknown as R[]).map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.title,
      startsAt: r.starts_at,
      localityName: r.localities?.name ?? null,
      format: r.format,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// Orgs search
// ---------------------------------------------------------------------------

async function searchOrgsById(ids: string[], q: string): Promise<HubSearchSection<HubOrgRow>> {
  if (ids.length === 0) return EMPTY;
  try {
    const supabase = createPublicClient();
    const { data, count } = await supabase
      .from('stakeholders')
      .select('id, name, mandate_type, localities(name)', { count: 'exact' })
      .in('id', ids)
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order('name')
      .limit(LIMIT);

    type R = {
      id: string;
      name: string;
      mandate_type: string | null;
      localities: { name: string } | null;
    };
    const rows: HubOrgRow[] = ((data ?? []) as unknown as R[]).map((r) => ({
      id: r.id,
      name: r.name,
      mandateType: r.mandate_type,
      localityName: r.localities?.name ?? null,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

async function searchOrgsByLocality(
  localityId: string,
  q: string,
): Promise<HubSearchSection<HubOrgRow>> {
  try {
    const supabase = createPublicClient();
    const { data, count } = await supabase
      .from('stakeholders')
      .select('id, name, mandate_type, localities(name)', { count: 'exact' })
      .eq('locality_id', localityId)
      .is('deleted_at', null)
      .textSearch('search_tsv', q, { type: 'websearch', config: 'simple' })
      .order('name')
      .limit(LIMIT);

    type R = {
      id: string;
      name: string;
      mandate_type: string | null;
      localities: { name: string } | null;
    };
    const rows: HubOrgRow[] = ((data ?? []) as unknown as R[]).map((r) => ({
      id: r.id,
      name: r.name,
      mandateType: r.mandate_type,
      localityName: r.localities?.name ?? null,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// Members search (ilike — members_directory may not have search_tsv)
// ---------------------------------------------------------------------------

async function searchMembersByLocality(
  localityId: string,
  q: string,
): Promise<HubSearchSection<HubMemberRow>> {
  try {
    const supabase = createPublicClient();
    // Use ilike per spec ("keep it simple: ilike or tsv if available")
    const pattern = `%${q}%`;
    const { data, count } = await supabase
      .from('members_directory')
      .select('id, username, display_name, avatar_url, default_persona', { count: 'exact' })
      .eq('primary_locality_id', localityId)
      .or(`display_name.ilike.${pattern},username.ilike.${pattern}`)
      .order('created_at', { ascending: false })
      .limit(LIMIT);

    type R = {
      id: string;
      username: string;
      display_name: string | null;
      avatar_url: string | null;
      default_persona: string | null;
    };
    const rows: HubMemberRow[] = ((data ?? []) as R[]).map((r) => ({
      id: r.id,
      username: r.username,
      displayName: r.display_name,
      avatarUrl: r.avatar_url,
      defaultPersona: r.default_persona,
    }));
    return { rows, count: count ?? 0 };
  } catch {
    return EMPTY;
  }
}

// ---------------------------------------------------------------------------
// entity_tags ID helpers
// ---------------------------------------------------------------------------

async function getTaggedIds(tagId: string, entityType: string): Promise<string[]> {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('entity_tags')
      .select('entity_id')
      .eq('entity_type', entityType)
      .eq('tag_id', tagId);
    return (data ?? []).map((r) => (r as { entity_id: string }).entity_id);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// entity_categories ID helpers
// ---------------------------------------------------------------------------

async function getCategoryIds(categoryId: string, entityType: string): Promise<string[]> {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('entity_categories')
      .select('entity_id')
      .eq('entity_type', entityType)
      .eq('category_id', categoryId);
    return (data ?? []).map((r) => (r as { entity_id: string }).entity_id);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Main hubSearch entry point
// ---------------------------------------------------------------------------

export async function hubSearch(
  kind: HubKind,
  id: string,
  q: string,
  filters: HubSearchFilters = {},
): Promise<HubSearchResults> {
  const trimmed = q.trim();
  if (trimmed.length < 2) {
    return {
      problems: EMPTY,
      circles: EMPTY,
      missions: EMPTY,
      events: EMPTY,
      orgs: EMPTY,
      members: EMPTY,
      total: 0,
    };
  }

  const sort = filters.sort ?? 'recent';

  if (kind === 'locality') {
    // id = localityId (UUID)
    const [problems, circles, missions, events, orgs, members] = await Promise.all([
      searchProblems((base) => base.eq('locality_id', id), trimmed, sort),
      searchCirclesByLocality(id, trimmed, sort),
      searchMissionsByColumn('locality_id', id, trimmed, sort),
      searchEventsByLocality(id, trimmed, sort),
      searchOrgsByLocality(id, trimmed),
      searchMembersByLocality(id, trimmed),
    ]);

    const total =
      problems.count + circles.count + missions.count + events.count + orgs.count + members.count;
    return { problems, circles, missions, events, orgs, members, total };
  }

  if (kind === 'category') {
    // id = categoryId (UUID)
    const [circleIds, eventIds, orgIds] = await Promise.all([
      getCategoryIds(id, 'action_circle'),
      getCategoryIds(id, 'event'),
      getCategoryIds(id, 'stakeholder'),
    ]);

    const [problems, circles, missions, events, orgs] = await Promise.all([
      searchProblems((base) => base.eq('category_id', id), trimmed, sort),
      searchCirclesById(circleIds, trimmed, sort),
      searchMissionsByColumn('category_id', id, trimmed, sort),
      searchEventsById(eventIds, trimmed, sort),
      searchOrgsById(orgIds, trimmed),
    ]);

    const total = problems.count + circles.count + missions.count + events.count + orgs.count;
    return {
      problems,
      circles,
      missions,
      events,
      orgs,
      members: EMPTY,
      total,
    };
  }

  if (kind === 'tag') {
    // id = tagId (UUID); also need tagSlug for content.tags_cache
    // For tag hub, problems use tags_cache @> [tagSlug].
    // We receive id=tagId but need tagSlug for content — resolve from tags table.
    const supabase = createPublicClient();
    const tagSlugRes = await supabase
      .from('tags')
      .select('canonical_tag')
      .eq('id', id)
      .maybeSingle();
    const tagSlug = (tagSlugRes.data as { canonical_tag: string } | null)?.canonical_tag ?? null;

    const [circleIds, missionIds, eventIds, orgIds] = await Promise.all([
      getTaggedIds(id, 'action_circle'),
      getTaggedIds(id, 'mission'),
      getTaggedIds(id, 'event'),
      getTaggedIds(id, 'stakeholder'),
    ]);

    const problemsPromise = tagSlug
      ? searchProblems((base) => base.contains('tags_cache', [tagSlug]), trimmed, sort)
      : Promise.resolve(EMPTY);

    const [problems, circles, missions, events, orgs] = await Promise.all([
      problemsPromise,
      searchCirclesById(circleIds, trimmed, sort),
      searchMissionsById(missionIds, trimmed, sort),
      searchEventsById(eventIds, trimmed, sort),
      searchOrgsById(orgIds, trimmed),
    ]);

    const total = problems.count + circles.count + missions.count + events.count + orgs.count;
    return {
      problems,
      circles,
      missions,
      events,
      orgs,
      members: EMPTY,
      total,
    };
  }

  // Unreachable — all HubKind values handled above
  return {
    problems: EMPTY,
    circles: EMPTY,
    missions: EMPTY,
    events: EMPTY,
    orgs: EMPTY,
    members: EMPTY,
    total: 0,
  };
}
