-- =============================================================================
-- P3.0 · Restore FK constraints v2 omitted on content/events
-- Apply to: SevaPremi-Test AND SevaPremi-Live
--
-- v2 created content.author_id / content.locality_id / events.locality_id as
-- bare uuid columns with NO foreign key. PostgREST therefore cannot embed
-- profiles/localities from those tables, which is why the seva-milan events
-- list is empty and problem/tag hubs show no locality name and ideas show
-- "anonymous". Adding the FKs restores those embeds.
--
-- NOT VALID: the constraint is enforced for new/updated rows and IS detected
-- by PostgREST for relationship embedding, but existing rows are not
-- re-checked — so this can never fail on a pre-existing orphan. (Run a
-- VALIDATE CONSTRAINT later if/when the data is known clean.)
--
-- No RLS change: adds constraints only, no new tables.
-- Idempotent: guarded on pg_constraint.
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'content_author_id_fkey') then
    alter table public.content
      add constraint content_author_id_fkey
      foreign key (author_id) references public.profiles (id) not valid;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'content_locality_id_fkey') then
    alter table public.content
      add constraint content_locality_id_fkey
      foreign key (locality_id) references public.localities (id) on delete set null not valid;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'events_locality_id_fkey') then
    alter table public.events
      add constraint events_locality_id_fkey
      foreign key (locality_id) references public.localities (id) not valid;
  end if;
end $$;
