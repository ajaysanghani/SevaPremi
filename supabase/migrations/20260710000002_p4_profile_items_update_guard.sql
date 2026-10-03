-- =============================================================================
-- P4 hardening — UPDATE guard for the per-item profile sections:
-- member_opportunities (ADR 019, Slice G) + portfolio_items (ADR 020, Slice H).
-- No new ADR: no table or column changes — this pins down the UPDATE semantics
-- both ADRs already state ("moderation must be able to unlist or remove").
--
-- Finding (Slice H adversarial review, 10 Jul 2026): both tables' UPDATE
-- policies are USING (profile_id = auth.uid() OR can_moderate()) with no
-- WITH CHECK, so Postgres reuses USING as the new-row check. Owners could not
-- re-parent a row — but any can_moderate() caller could set profile_id to
-- another member's uuid (planting content in their public profile and, on
-- portfolio_items, landing rows past the 20-item cap, whose trigger only
-- fires BEFORE INSERT), or flip a member's private draft public. A WITH CHECK
-- clause cannot close this: RLS checks see only the new row, never OLD, so
-- "profile_id unchanged" is inexpressible in a policy — hence a trigger.
--
-- One shared BEFORE UPDATE guard, two rules:
--   1. profile_id is immutable. Nobody re-parents a row — not owners (already
--      blocked via the implicit check), not moderators, not service paths.
--      A future data-fix that truly must re-parent disables the trigger in
--      its own migration. This also keeps the portfolio cap INSERT-only
--      sound: with profile_id pinned, an UPDATE can never change any
--      member's row count, so no UPDATE leg on the cap is needed.
--   2. Publishing stays owner-only. An authenticated non-owner (i.e. a
--      moderator — RLS USING admits nobody else to foreign rows) cannot take
--      a row from not-publicly-visible to publicly-visible: the visibility
--      flip, or on member_opportunities the status → 'active' republish of a
--      public-visibility row. The reverse direction (unlist) stays open —
--      that is the ADR 019/020 moderation mandate. Service paths
--      (auth.uid() IS NULL: seeds, data fixes) are exempt from this rule.
--
-- Raises 42501 (insufficient_privilege) — the code Postgres uses for the
-- WITH CHECK denial this trigger stands in for, and the code every RLS
-- negative in supabase/tests asserts.
-- TEST only — Live applied via GitHub Actions workflow_dispatch.
-- =============================================================================

begin;

create or replace function public.enforce_profile_item_update_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_was_public boolean;
  v_is_public  boolean;
begin
  if new.profile_id is distinct from old.profile_id then
    raise exception 'profile items cannot be re-parented (profile_id is immutable)'
      using errcode = 'insufficient_privilege';
  end if;

  -- Publicly-visible predicate per table. The branch keeps portfolio_items
  -- (which has no status column) from ever touching old.status — plpgsql
  -- resolves record fields only when the branch actually runs.
  if tg_table_name = 'member_opportunities' then
    v_was_public := old.visibility = 'public' and old.status = 'active';
    v_is_public  := new.visibility = 'public' and new.status = 'active';
  else
    v_was_public := old.visibility = 'public';
    v_is_public  := new.visibility = 'public';
  end if;

  if v_is_public and not v_was_public
     and auth.uid() is not null
     and auth.uid() <> new.profile_id then
    raise exception 'only the owner can publish a profile item'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

create trigger enforce_member_opportunities_update_guard
  before update on public.member_opportunities
  for each row execute function public.enforce_profile_item_update_guard();

create trigger enforce_portfolio_items_update_guard
  before update on public.portfolio_items
  for each row execute function public.enforce_profile_item_update_guard();

commit;
