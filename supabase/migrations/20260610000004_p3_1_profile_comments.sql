-- P3.1 Slice 6b: visitor comments on member profiles (ADR 007).
--
-- Widen comments.commentable_type to add 'profile'. The existing comments RLS is
-- polymorphic and gated by auth_can_see(commentable_type, commentable_id), which
-- defaults forward entity types (incl. 'profile') to public — so the select /
-- insert / update / delete policies already cover profile comments. No new
-- policy needed; this migration only clears the CHECK value.
--
-- Superset of the ADR-006 list — non-destructive (NOT VALID + VALIDATE, no backfill).

do $$
declare _n text;
begin
  select conname into _n from pg_constraint
  where conrelid = 'public.comments'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%commentable_type%';
  if _n is not null then
    execute 'alter table public.comments drop constraint ' || quote_ident(_n);
  end if;
end $$;

alter table public.comments
  add constraint comments_commentable_type_check
  check (commentable_type in (
    'content', 'action_circle', 'local_circle', 'event', 'sevashop_listing',
    'swavikas_track', 'swavikas_module', 'yatra', 'webinar', 'mission',
    'profile'
  )) not valid;
alter table public.comments validate constraint comments_commentable_type_check;
