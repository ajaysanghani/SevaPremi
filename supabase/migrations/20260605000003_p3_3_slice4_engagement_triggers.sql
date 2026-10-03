-- =============================================================================
-- P3.3 · Slice 4 — Engagement denorm triggers for missions
-- Maintains missions.follower_count, comment_count, like_count, save_count, share_count
-- from the shared polymorphic tables (user_follows, comments, reactions).
-- These tables already include 'mission' as a valid entity/commentable_type
-- via the ADR-006 widening migration (20260605000001).
-- Freeze waiver: ADR 006 (docs/adr/006-missions-first-class-entity.md).
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. missions.follower_count  ← user_follows (entity_type='mission')
-- ---------------------------------------------------------------------------
create or replace function public.maintain_mission_follower_count()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid;
  v_delta int;
begin
  if tg_op = 'INSERT' then
    if new.entity_type <> 'mission' then return new; end if;
    v_id := new.entity_id; v_delta := 1;
  elsif tg_op = 'DELETE' then
    if old.entity_type <> 'mission' then return old; end if;
    v_id := old.entity_id; v_delta := -1;
  else
    return coalesce(new, old);
  end if;

  update public.missions
  set follower_count = greatest(0, follower_count + v_delta)
  where id = v_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists user_follows_mission_follower_count on public.user_follows;
create trigger user_follows_mission_follower_count
after insert or delete on public.user_follows
for each row execute function public.maintain_mission_follower_count();

-- ---------------------------------------------------------------------------
-- 2. missions.comment_count  ← comments (commentable_type='mission')
-- ---------------------------------------------------------------------------
create or replace function public.maintain_mission_comment_count()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid;
  v_delta int;
begin
  if tg_op = 'INSERT' then
    if new.commentable_type <> 'mission' then return new; end if;
    v_id := new.commentable_id; v_delta := 1;
  elsif tg_op = 'DELETE' then
    if old.commentable_type <> 'mission' then return old; end if;
    v_id := old.commentable_id; v_delta := -1;
  else
    return coalesce(new, old);
  end if;

  update public.missions
  set comment_count = greatest(0, comment_count + v_delta)
  where id = v_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists comments_mission_comment_count on public.comments;
create trigger comments_mission_comment_count
after insert or delete on public.comments
for each row execute function public.maintain_mission_comment_count();

-- ---------------------------------------------------------------------------
-- 3. missions.like_count / save_count / share_count  ← reactions (entity_type='mission')
-- ---------------------------------------------------------------------------
create or replace function public.maintain_mission_reaction_counts()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid;
  v_delta int;
  v_kind  text;
begin
  if tg_op = 'INSERT' then
    if new.entity_type <> 'mission' then return new; end if;
    v_id := new.entity_id; v_delta := 1; v_kind := new.kind;
  elsif tg_op = 'DELETE' then
    if old.entity_type <> 'mission' then return old; end if;
    v_id := old.entity_id; v_delta := -1; v_kind := old.kind;
  else
    return coalesce(new, old);
  end if;

  case v_kind
    when 'like'  then
      update public.missions set like_count  = greatest(0, like_count  + v_delta) where id = v_id;
    when 'save'  then
      update public.missions set save_count  = greatest(0, save_count  + v_delta) where id = v_id;
    when 'share' then
      update public.missions set share_count = greatest(0, share_count + v_delta) where id = v_id;
    else null;
  end case;

  return coalesce(new, old);
end;
$$;

drop trigger if exists reactions_mission_counts on public.reactions;
create trigger reactions_mission_counts
after insert or delete on public.reactions
for each row execute function public.maintain_mission_reaction_counts();
