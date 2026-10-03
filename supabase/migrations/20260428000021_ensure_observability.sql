-- =============================================================================
-- P2.0: repair — ensure audit_log + ai_interactions exist on Live.
--
-- Migration 20260428000020 was recorded as applied in the Live migration-history
-- table but the DDL did not execute (inconsistent state).  This migration is
-- fully idempotent so it is safe to apply to both Test and Live.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. audit_log
-- ---------------------------------------------------------------------------

create table if not exists public.audit_log (
  id            uuid primary key default gen_random_uuid(),
  entity_type   text not null,
  entity_id     uuid,
  event         text not null,
  actor_id      uuid references public.profiles(id),
  payload_jsonb jsonb not null default '{}',
  created_at    timestamptz not null default now()
);

create index if not exists audit_log_entity_idx
  on public.audit_log (entity_type, entity_id, created_at desc);

create index if not exists audit_log_event_idx
  on public.audit_log (event, created_at desc);

alter table public.audit_log enable row level security;

do $$ begin
  create policy "editorial can read audit_log"
    on public.audit_log for select
    using (is_editorial());
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 2. ai_interactions
-- ---------------------------------------------------------------------------

create table if not exists public.ai_interactions (
  id                 uuid primary key default gen_random_uuid(),
  surface            text not null,
  model              text not null,
  input_tokens       int not null default 0,
  output_tokens      int not null default 0,
  cost_usd           numeric(10,6) not null default 0,
  latency_ms         int not null default 0,
  source_entity_type text,
  source_entity_id   uuid,
  actor_id           uuid references public.profiles(id),
  created_at         timestamptz not null default now()
);

create index if not exists ai_interactions_surface_idx
  on public.ai_interactions (surface, created_at desc);

alter table public.ai_interactions enable row level security;

do $$ begin
  create policy "editorial can read ai_interactions"
    on public.ai_interactions for select
    using (is_editorial());
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Triggers (create or replace + drop if exists = idempotent)
-- ---------------------------------------------------------------------------

create or replace function public.log_inspiration_verification_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.verification_status is distinct from old.verification_status then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    values (
      'inspiration',
      new.post_id,
      'inspiration_verification_status_changed',
      new.verified_by,
      jsonb_build_object(
        'from_status', old.verification_status,
        'to_status',   new.verification_status,
        'verified_at', new.verified_at
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists log_inspiration_verification_change_trigger
  on public.inspiration_details;

create trigger log_inspiration_verification_change_trigger
after update on public.inspiration_details
for each row execute function public.log_inspiration_verification_change();

create or replace function public.log_crisis_event_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    values (
      'crisis_event',
      new.id,
      'crisis_event_declared',
      new.declared_by,
      jsonb_build_object('category', new.category, 'slug', new.slug)
    );
  elsif tg_op = 'UPDATE'
    and new.closed_at is not null
    and old.closed_at is null then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    values (
      'crisis_event',
      new.id,
      'crisis_event_closed',
      new.on_shift_editor_id,
      jsonb_build_object('slug', new.slug, 'closed_at', new.closed_at)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists log_crisis_event_change_trigger on public.crisis_events;

create trigger log_crisis_event_change_trigger
after insert or update on public.crisis_events
for each row execute function public.log_crisis_event_change();

create or replace function public.log_ai_suggestion_decision()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.decided_at is not null and old.decided_at is null then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    values (
      'ai_suggestion',
      new.ai_suggestion_id,
      'ai_suggestion_decision',
      new.assigned_to,
      jsonb_build_object(
        'decision',      new.decision,
        'decision_note', new.decision_note,
        'decided_at',    new.decided_at
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists log_ai_suggestion_decision_trigger on public.editorial_inbox;

create trigger log_ai_suggestion_decision_trigger
after update on public.editorial_inbox
for each row execute function public.log_ai_suggestion_decision();

create or replace function public.log_digest_subscriber_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
    values (
      'locality_digest_subscriber',
      new.id,
      'locality_digest_subscriber_status_changed',
      new.user_id,
      jsonb_build_object(
        'from_status', old.status,
        'to_status',   new.status,
        'locality_id', new.locality_id,
        'locale',      new.locale
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists log_digest_subscriber_status_change_trigger
  on public.locality_digest_subscribers;

create trigger log_digest_subscriber_status_change_trigger
after update on public.locality_digest_subscribers
for each row execute function public.log_digest_subscriber_status_change();
