-- =============================================================================
-- P3.3 · Hub groundwork (4/5) · Read-only views (ADR 009 · D3 + D4 + D5)
--
-- All are DEFINER views (plain views, owner = postgres — NOT security_invoker):
-- they bypass owner-only RLS on user_follows to expose AGGREGATES ONLY, and read
-- through each section's public-visibility filter so counts match what a visitor
-- sees. None exposes follower identity or private rows.
-- Freeze waiver: ADR 009 (read-only; not a freeze concern). HR1 holds.
-- TEST first; Live via GitHub Actions workflow_dispatch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- D3 · profile_interests_named — interests joined to display labels (kills the
-- profile-page interests N+1). Inherits profile_interests' privacy gate.
-- ---------------------------------------------------------------------------
create or replace view public.profile_interests_named as
  select
    pi.follower_id,
    pi.entity_type,
    pi.entity_id,
    pi.created_at,
    case pi.entity_type
      when 'locality' then loc.name
      when 'category' then cat.label
      when 'tag'      then t.canonical_tag
      else null
    end as label,
    case pi.entity_type
      when 'locality' then loc.canonical_url_path
      when 'category' then cat.slug
      when 'tag'      then t.canonical_tag
      else null
    end as slug
  from public.profile_interests pi
  left join public.localities loc
    on pi.entity_type = 'locality' and loc.id = pi.entity_id
  left join public.categories cat
    on pi.entity_type = 'category' and cat.id = pi.entity_id
  left join public.tags t
    on pi.entity_type = 'tag' and t.id = pi.entity_id;

comment on view public.profile_interests_named is
  'P3.3 (ADR 009 D3): profile_interests + display labels (locality.name / category.label / '
  'tag.canonical_tag) so the profile page reads interests in ONE query. swavikas_* labels are '
  'null until those tables ship. Privacy gate inherited from profile_interests.';

grant select on public.profile_interests_named to anon, authenticated;

-- ---------------------------------------------------------------------------
-- D4 · entity_follow_counts — aggregate follower counts, NO follower identity.
-- ---------------------------------------------------------------------------
create or replace view public.entity_follow_counts as
  select
    entity_type,
    entity_id,
    count(*)::bigint as follower_count
  from public.user_follows
  group by entity_type, entity_id;

comment on view public.entity_follow_counts is
  'P3.3 (ADR 009 D4): aggregate-only follower counts over user_follows for hub/profile headers. '
  'DEFINER view — bypasses user_follows owner-only RLS but exposes counts only, never identity.';

grant select on public.entity_follow_counts to anon, authenticated;

-- ---------------------------------------------------------------------------
-- D5 · hub_locality_stats — per-section counts for a locality header.
-- Each subquery applies the section's public-visibility filter.
-- ---------------------------------------------------------------------------
create or replace view public.hub_locality_stats as
  select
    l.id as locality_id,
    (select count(*) from public.profiles p
       where p.primary_locality_id = l.id and p.is_public = true)            as member_count,
    (select count(*) from public.content c
       where c.locality_id = l.id and c.type = 'problem'
         and c.moderation_state = 'visible' and c.visibility = 'public'
         and c.deleted_at is null)                                           as problem_count,
    (select count(*) from public.action_circles ac
       where ac.locality_id = l.id and ac.visibility = 'public'
         and ac.deleted_at is null)                                          as circle_count,
    (select count(*) from public.missions m
       where m.locality_id = l.id and m.visibility = 'public'
         and m.deleted_at is null and m.status <> 'draft')                   as mission_count,
    (select count(*) from public.events e
       where e.locality_id = l.id and e.visibility = 'public'
         and e.status <> 'cancelled')                                        as event_count,
    (select count(*) from public.local_circles lc
       where lc.locality_id = l.id and lc.is_active = true)                  as local_circle_count,
    (select count(*) from public.stakeholders s
       where s.locality_id = l.id and s.deleted_at is null)                  as org_count
  from public.localities l;

comment on view public.hub_locality_stats is
  'P3.3 (ADR 009 D5): one-row-per-locality section counts for the locality hub header. '
  'DEFINER + public-visibility filters; filter by locality_id (correlated subqueries run for one row).';

grant select on public.hub_locality_stats to anon, authenticated;

-- ---------------------------------------------------------------------------
-- D5 · hub_category_stats — per-category counts.
-- problems/missions anchor via category_id; circles/events/orgs via entity_categories.
-- ---------------------------------------------------------------------------
create or replace view public.hub_category_stats as
  select
    cat.id as category_id,
    (select count(*) from public.content c
       where c.category_id = cat.id and c.type = 'problem'
         and c.moderation_state = 'visible' and c.visibility = 'public'
         and c.deleted_at is null)                                           as problem_count,
    (select count(*) from public.entity_categories ec
       join public.action_circles ac on ac.id = ec.entity_id
       where ec.entity_type = 'action_circle' and ec.category_id = cat.id
         and ac.visibility = 'public' and ac.deleted_at is null)            as circle_count,
    (select count(*) from public.missions m
       where m.category_id = cat.id and m.visibility = 'public'
         and m.deleted_at is null and m.status <> 'draft')                   as mission_count,
    (select count(*) from public.entity_categories ec
       join public.events e on e.id = ec.entity_id
       where ec.entity_type = 'event' and ec.category_id = cat.id
         and e.visibility = 'public' and e.status <> 'cancelled')           as event_count,
    (select count(*) from public.entity_categories ec
       join public.stakeholders s on s.id = ec.entity_id
       where ec.entity_type = 'stakeholder' and ec.category_id = cat.id
         and s.deleted_at is null)                                          as org_count
  from public.categories cat;

comment on view public.hub_category_stats is
  'P3.3 (ADR 009 D5): one-row-per-category section counts. circles/events/orgs join '
  'entity_categories (empty until Phase-5 add-flows populate it). DEFINER + visibility filters.';

grant select on public.hub_category_stats to anon, authenticated;

-- ---------------------------------------------------------------------------
-- D5 · hub_tag_stats — per-tag counts.
-- problems via content.tags_cache; circles/missions/events/orgs via entity_tags.
-- ---------------------------------------------------------------------------
create or replace view public.hub_tag_stats as
  select
    t.id as tag_id,
    (select count(*) from public.content c
       where c.tags_cache @> array[t.canonical_tag]
         and c.moderation_state = 'visible' and c.visibility = 'public'
         and c.deleted_at is null)                                           as problem_count,
    (select count(*) from public.entity_tags et
       join public.action_circles ac on ac.id = et.entity_id
       where et.entity_type = 'action_circle' and et.tag_id = t.id
         and ac.visibility = 'public' and ac.deleted_at is null)            as circle_count,
    (select count(*) from public.entity_tags et
       join public.missions m on m.id = et.entity_id
       where et.entity_type = 'mission' and et.tag_id = t.id
         and m.visibility = 'public' and m.deleted_at is null
         and m.status <> 'draft')                                           as mission_count,
    (select count(*) from public.entity_tags et
       join public.events e on e.id = et.entity_id
       where et.entity_type = 'event' and et.tag_id = t.id
         and e.visibility = 'public' and e.status <> 'cancelled')           as event_count,
    (select count(*) from public.entity_tags et
       join public.stakeholders s on s.id = et.entity_id
       where et.entity_type = 'stakeholder' and et.tag_id = t.id
         and s.deleted_at is null)                                          as org_count
  from public.tags t;

comment on view public.hub_tag_stats is
  'P3.3 (ADR 009 D5): one-row-per-tag section counts. problems via content.tags_cache; '
  'circles/missions/events/orgs via entity_tags. DEFINER + visibility filters.';

grant select on public.hub_tag_stats to anon, authenticated;

-- ---------------------------------------------------------------------------
-- D5 · persona_counts — member count per persona (replaces the 5k-row JS loop
-- on /admin/members). Aggregate, non-identifying.
-- ---------------------------------------------------------------------------
create or replace view public.persona_counts as
  select
    persona,
    count(*)::bigint as member_count
  from public.profiles p, unnest(p.personas) as persona
  group by persona;

comment on view public.persona_counts is
  'P3.3 (ADR 009 D5): member count per persona key for /admin/members. Aggregate over '
  'profiles.personas — no identity exposed.';

grant select on public.persona_counts to anon, authenticated;
