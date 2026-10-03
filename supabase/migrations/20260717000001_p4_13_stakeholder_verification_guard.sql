-- =============================================================================
-- P4.13 · Stakeholder verification guard
-- Plan: .claude/plans/p4.13-stakeholder-verification-guard.md
--
-- Closes a v2-cutover regression on the Trust layer's central act: a member
-- could publish a stakeholder as `verified` themselves. There are two doors —
-- INSERT and UPDATE — and they need different mechanisms.
--
-- DOOR 1 — INSERT (the live one). stakeholders_insert (…c7_stakeholders.sql:91)
-- constrains auth.uid() and created_by but says nothing about `verified`, and
-- 20260526000001_v2_grants.sql:52 grants INSERT to `authenticated`. So any
-- signed-in member could POST straight to PostgREST with {"verified": true}
-- and land a row that stakeholders_select (:84) then serves to anon, because
-- that policy publishes anything with verified = true. No app code involved —
-- the broken createStakeholder server action is irrelevant to this path.
-- v1 blocked it at 20260425000001_stakeholders.sql:174-181; v2 dropped the
-- clause. Restored below. A WITH CHECK *can* gate a column on INSERT: there is
-- no OLD row, so the row-level/column-level problem below simply doesn't arise.
--
-- DOOR 2 — UPDATE. stakeholders_update (…c7_stakeholders.sql:97) is
--   for update using (created_by = auth.uid() or public.can_moderate())
-- with no WITH CHECK — which Postgres defaults to the USING expression, so the
-- creator passes both. Adding an explicit WITH CHECK identical to USING is a
-- no-op. Here the guard must compare NEW against OLD to see *which column*
-- changed, which no policy can express, so it lives in a BEFORE UPDATE trigger
-- (same shape as the P4 profile_items UPDATE guard).
--
-- v1 also stamped provenance via stakeholders_stamp_verification_trigger; the
-- v2 clean-slate `drop table ... cascade` took it and never replaced it, so
-- verified_by has been NULL on every verification since 23 May 2026. The
-- trigger below restores the guard and the stamping in one object.
--
-- Schema freeze: adds a function + trigger and replaces one policy. No tables,
-- no columns.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Door 1 — INSERT. Verification is never self-service, at any entry point.
-- RLS does not apply to service_role, so seeds may still insert verified rows.
-- ---------------------------------------------------------------------------
drop policy if exists "stakeholders_insert" on public.stakeholders;

create policy "stakeholders_insert" on public.stakeholders
  for insert with check (
    auth.uid() is not null
    and (created_by = auth.uid() or created_by is null)
    and verified = false
    and verified_by is null
    and verified_at is null
  );

create or replace function public.guard_stakeholder_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Carve-out for callers with no JWT, i.e. auth.uid() is null: service_role,
  -- seeds and migrations. can_moderate() is false for them, so without this
  -- branch any seed that UPDATEs a verified row would throw — and that is not
  -- hypothetical, since `on conflict (...) do update` fires BEFORE UPDATE
  -- triggers, which is how idempotent re-seeding writes.
  --
  -- `anon` also has no auth.uid() and so also lands here. That is safe only
  -- because 20260526000001_v2_grants.sql:51 withholds UPDATE from anon — the
  -- grant is the gate on that path, not this function. Do not read this branch
  -- as "service_role only".
  --
  -- Trade-off accepted: anything holding the service-role key bypasses this
  -- guard entirely, consistent with how service_role is trusted schema-wide.
  if auth.uid() is null then
    return new;
  end if;

  if (new.verified    is distinct from old.verified
   or new.verified_by is distinct from old.verified_by
   or new.verified_at is distinct from old.verified_at)
   and not public.can_moderate() then
    raise exception 'Only editorial may change stakeholder verification'
      using errcode = '42501';
  end if;

  -- On a verified flip, provenance is stamped from the session rather than
  -- from client input. Scope of that claim: it binds the flip itself. An
  -- editorial user can still set verified_by to an arbitrary uid *without*
  -- touching verified — the branch above lets them through and this one does
  -- not fire — so this is not a defence against a moderator forging an
  -- attribution. It is not meant to be; moderators are trusted here.
  if new.verified is distinct from old.verified then
    new.verified_by := case when new.verified then auth.uid() end;
    new.verified_at := case when new.verified then now()      end;
  end if;

  return new;
end;
$$;

comment on function public.guard_stakeholder_verification() is
  'P4.13: rejects non-editorial writes to stakeholders.verified/_by/_at on '
  'UPDATE and stamps provenance from auth.uid(). Bypassed when auth.uid() is '
  'null (service_role/seeds/anon). A policy cannot express this: it needs to '
  'compare NEW against OLD. The INSERT half of the same rule lives in the '
  'stakeholders_insert WITH CHECK, where no OLD row exists. '
  'can_moderate() is defined at 20260523000002_v2_c1_identity.sql:92, which '
  'is the definition that survives replay (it re-creates the c0:365 one).';

-- Fires before set_stakeholders_updated_at (BEFORE triggers run in name order);
-- they touch disjoint columns, so the order is immaterial.
drop trigger if exists guard_stakeholders_verification on public.stakeholders;

create trigger guard_stakeholders_verification
  before update on public.stakeholders
  for each row execute function public.guard_stakeholder_verification();
