-- =============================================================================
-- P3.12 Slice 5 — Blueprint payout / KYC onboarding
-- ADR 014 Decisions A + C (Route carve-out extended to designer + ngo payees).
-- Additive (extends the existing razorpay_linked_accounts table) → ADR 014
-- freeze waiver. No new domain table is created.
--
-- WHAT THIS DOES
--   1. Extends razorpay_linked_accounts.owner_kind with 'designer' + 'ngo'
--      (reuse — the SevaShop Route linked-account table, NOT a parallel table).
--   2. Adds KYC capture columns. PII design (founder decision 22 Jun 2026):
--      we do NOT store full PAN / bank account — Razorpay Route is the KYC
--      system-of-record. We persist only pan_last4 / bank_account_last4
--      (HR10 PII → RLS-gated + redacted in the _safe view), account_holder_name,
--      bank_ifsc, razorpay_account_id, and review metadata.
--   3. redact_bank_account_last4() helper (mirrors redact_pan_last4 from c0).
--   4. razorpay_linked_accounts_safe view (security_invoker = true) wrapping the
--      two last4 columns in redact_*(); admin/editorial read PII through this.
--   5. RLS: designer/ngo owners read their own row; content-admins read all
--      (so the KYC review surface works through the _safe view). No client write
--      policy — writes go through SECURITY DEFINER RPCs only (HR3).
--   6. SECURITY DEFINER RPCs:
--        blueprint_payout_submit_kyc   — designer/ngo submits/updates KYC details
--        blueprint_payout_review_kyc   — content-admin activates / rejects
--        blueprint_payee_payable       — boolean gate (no PII), used at checkout
--        blueprint_assert_payee_payable— raises if not payable (on-ship refusal)
--
-- Payable contract (mirrors SevaShop's "refuse unless active linked account"):
--   kyc_status = 'activated' AND status = 'active' AND razorpay_account_id NOT NULL
--
-- Hard rules: HR1 RLS-first, HR3 no client/agent writes to the ledger,
-- HR6 non-custody (Route split, no principal held), HR10 PII column-level.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Extend owner_kind to cover blueprint payees.
-- ---------------------------------------------------------------------------
alter table public.razorpay_linked_accounts
  drop constraint if exists razorpay_linked_accounts_owner_kind_check;

alter table public.razorpay_linked_accounts
  add constraint razorpay_linked_accounts_owner_kind_check
  check (owner_kind in ('merchant', 'kendra_operator', 'delivery_partner', 'designer', 'ngo'));

-- ---------------------------------------------------------------------------
-- 2. KYC capture columns (additive, nullable — merchant rows are unaffected).
--    Full PAN / bank account are intentionally NOT stored (Razorpay holds KYC).
-- ---------------------------------------------------------------------------
alter table public.razorpay_linked_accounts
  add column if not exists account_holder_name  text
    check (account_holder_name is null or char_length(account_holder_name) between 2 and 120),
  add column if not exists pan_last4             text
    check (pan_last4 is null or pan_last4 ~ '^[0-9A-Z]{4}$'),
  add column if not exists bank_account_last4    text
    check (bank_account_last4 is null or bank_account_last4 ~ '^[0-9]{4}$'),
  add column if not exists bank_ifsc             text
    check (bank_ifsc is null or bank_ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  add column if not exists kyc_submitted_at      timestamptz,
  add column if not exists kyc_reviewed_at       timestamptz,
  add column if not exists kyc_reviewed_by       uuid references public.profiles (id),
  add column if not exists kyc_rejection_reason  text
    check (kyc_rejection_reason is null or char_length(kyc_rejection_reason) between 10 and 500);

-- ---------------------------------------------------------------------------
-- 3. redact_bank_account_last4 (mirrors redact_pan_last4 from
--    20260523000001_v2_c0_extensions.sql). IMMUTABLE PARALLEL SAFE.
-- ---------------------------------------------------------------------------
create or replace function public.redact_bank_account_last4(bank_account_last4 text)
returns text
language sql immutable parallel safe security definer set search_path = public
as $$
  select case
    when bank_account_last4 is null then null
    else 'XXXX'
  end;
$$;

-- ---------------------------------------------------------------------------
-- 4. RLS — designer/ngo owner read + content-admin read.
--    Existing policies (merchant owner read, sevashop admin read) are untouched;
--    RLS policies are permissive (OR'd), so we only ADD arms.
-- ---------------------------------------------------------------------------

-- Designer reads their own payout account; an NGO's payout account is readable
-- by the profile that registered that NGO stakeholder (stakeholders.created_by).
drop policy if exists "razorpay_linked_accounts_blueprint_owner_read"
  on public.razorpay_linked_accounts;
create policy "razorpay_linked_accounts_blueprint_owner_read"
  on public.razorpay_linked_accounts
  for select using (
    (owner_kind = 'designer' and owner_id = auth.uid())
    or (
      owner_kind = 'ngo'
      and exists (
        select 1 from public.stakeholders s
        where s.id = owner_id and s.created_by = auth.uid()
      )
    )
  );

-- Content-admins (super_admin / content_admin) read designer/ngo rows so the KYC
-- review surface can read them through razorpay_linked_accounts_safe. Scoped to
-- this slice's owner kinds — merchant/kendra/delivery rows stay gated to the
-- existing sevashop-admin policy (this arm must NOT widen their trust boundary).
drop policy if exists "razorpay_linked_accounts_blueprint_admin_read"
  on public.razorpay_linked_accounts;
create policy "razorpay_linked_accounts_blueprint_admin_read"
  on public.razorpay_linked_accounts
  for select using (
    public.is_content_admin() and owner_kind in ('designer', 'ngo')
  );

-- ---------------------------------------------------------------------------
-- 5. PII-safe projection. security_invoker = true → inherits the RLS above.
--    pan_last4 / bank_account_last4 are masked; full PAN/bank are not stored at
--    all (column allowlist is moot for them). Admin/editorial read via this view.
-- ---------------------------------------------------------------------------
create or replace view public.razorpay_linked_accounts_safe
with (security_invoker = true) as
select
  id,
  owner_kind,
  owner_id,
  razorpay_account_id,
  account_holder_name,
  public.redact_pan_last4(pan_last4)                 as pan_last4,
  public.redact_bank_account_last4(bank_account_last4) as bank_account_last4,
  bank_ifsc,
  kyc_status,
  status,
  kyc_submitted_at,
  kyc_reviewed_at,
  kyc_reviewed_by,
  kyc_rejection_reason,
  created_at,
  updated_at
from public.razorpay_linked_accounts;

comment on view public.razorpay_linked_accounts_safe is
  'P3.12 Slice 5 (23 Jun 2026): PII-safe projection of razorpay_linked_accounts. '
  'pan_last4 / bank_account_last4 are masked via redact_*(). Full PAN/bank are '
  'never stored (Razorpay Route is the KYC system-of-record). security_invoker=true '
  'inherits the underlying owner-and-admin RLS — admin/editorial KYC review reads '
  'through this view, never the raw table.';

grant select on public.razorpay_linked_accounts_safe to authenticated;

-- ---------------------------------------------------------------------------
-- 6. SECURITY DEFINER write/gate functions.
-- ---------------------------------------------------------------------------

-- 6a. Designer / NGO submits or updates their KYC details.
--     Authorises: designer → owner_id must be the caller; ngo → caller must be
--     the stakeholder's created_by, and the stakeholder must be a verified NGO.
--     Any submit (re)sets kyc_status to 'under_review' and clears prior review.
create or replace function public.blueprint_payout_submit_kyc(
  p_owner_kind          text,
  p_owner_id            uuid,
  p_account_holder_name text,
  p_pan_last4           text,
  p_bank_account_last4  text,
  p_bank_ifsc           text
)
returns public.razorpay_linked_accounts
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_row    public.razorpay_linked_accounts;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if p_owner_kind not in ('designer', 'ngo') then
    raise exception 'owner_kind must be designer or ngo (got %)', p_owner_kind
      using errcode = '22023';
  end if;

  -- Authorisation per owner kind.
  if p_owner_kind = 'designer' then
    if p_owner_id <> v_caller then
      raise exception 'a designer may only onboard their own payout account'
        using errcode = '42501';
    end if;
  else  -- ngo
    if not exists (
      select 1 from public.stakeholders s
      where s.id = p_owner_id
        and s.created_by = v_caller
        and s.kind = 'ngo'
        and s.verified = true
        and s.deleted_at is null
    ) then
      raise exception 'NGO payout requires a verified NGO stakeholder you registered'
        using errcode = '42501';
    end if;
  end if;

  -- Field-format defence (mirrors the column CHECKs + the Zod validator).
  if p_account_holder_name is null or char_length(p_account_holder_name) not between 2 and 120 then
    raise exception 'account holder name must be 2..120 chars' using errcode = '22023';
  end if;
  if p_pan_last4 !~ '^[0-9A-Z]{4}$' then
    raise exception 'pan_last4 must be 4 uppercase alphanumeric chars' using errcode = '22023';
  end if;
  if p_bank_account_last4 !~ '^[0-9]{4}$' then
    raise exception 'bank_account_last4 must be 4 digits' using errcode = '22023';
  end if;
  if p_bank_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then
    raise exception 'bank_ifsc is not a valid IFSC' using errcode = '22023';
  end if;

  insert into public.razorpay_linked_accounts as la (
    owner_kind, owner_id, account_holder_name, pan_last4, bank_account_last4,
    bank_ifsc, kyc_status, status, kyc_submitted_at
  )
  values (
    p_owner_kind, p_owner_id, p_account_holder_name, p_pan_last4, p_bank_account_last4,
    p_bank_ifsc, 'under_review', 'active', now()
  )
  on conflict (owner_kind, owner_id) do update
    set account_holder_name = excluded.account_holder_name,
        pan_last4           = excluded.pan_last4,
        bank_account_last4  = excluded.bank_account_last4,
        bank_ifsc           = excluded.bank_ifsc,
        kyc_status          = 'under_review',
        -- Resubmission fully resets the review state: drop the prior Route
        -- linked-account id so a stale activation can't be reused by Slice 6.
        razorpay_account_id  = null,
        kyc_submitted_at    = now(),
        kyc_reviewed_at     = null,
        kyc_reviewed_by     = null,
        kyc_rejection_reason = null
  returning la.* into v_row;

  insert into public.audit_log (entity_type, entity_id, action, actor_id, actor_kind, metadata)
  values (
    'razorpay_linked_account', v_row.id, 'other', v_caller, 'user',
    jsonb_build_object(
      'event', 'blueprint_payout_kyc_submitted',
      'owner_kind', p_owner_kind,
      'owner_id', p_owner_id
    )::text
  );

  return v_row;
end;
$$;

-- 6b. Content-admin activates or rejects a designer/ngo KYC submission.
--     'activated' requires a Razorpay linked-account id (the Route sub-account);
--     'rejected' requires a reason. Only operates on designer/ngo rows.
create or replace function public.blueprint_payout_review_kyc(
  p_account_id          uuid,
  p_decision            text,
  p_razorpay_account_id text default null,
  p_rejection_reason    text default null
)
returns public.razorpay_linked_accounts
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_row    public.razorpay_linked_accounts;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not public.is_content_admin() then
    raise exception 'not a content admin' using errcode = '42501';
  end if;
  if p_decision not in ('activated', 'rejected') then
    raise exception 'decision must be activated or rejected (got %)', p_decision
      using errcode = '22023';
  end if;
  if p_decision = 'activated'
     and (p_razorpay_account_id is null or char_length(p_razorpay_account_id) < 3) then
    raise exception 'activation requires a Razorpay linked-account id' using errcode = '22023';
  end if;
  if p_decision = 'rejected'
     and (p_rejection_reason is null or char_length(p_rejection_reason) < 10) then
    raise exception 'rejection requires a reason (>= 10 chars)' using errcode = '22023';
  end if;

  update public.razorpay_linked_accounts
     set kyc_status           = p_decision,
         razorpay_account_id  = case when p_decision = 'activated'
                                     then p_razorpay_account_id else razorpay_account_id end,
         kyc_rejection_reason = case when p_decision = 'rejected'
                                     then p_rejection_reason else null end,
         kyc_reviewed_at      = now(),
         kyc_reviewed_by      = v_caller
   where id = p_account_id
     and owner_kind in ('designer', 'ngo')
   returning * into v_row;

  if not found then
    raise exception 'blueprint payout account % not found', p_account_id using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, action, actor_id, actor_kind, metadata)
  values (
    'razorpay_linked_account', v_row.id, 'other', v_caller, 'user',
    jsonb_build_object(
      'event', 'blueprint_payout_kyc_' || p_decision,
      'owner_kind', v_row.owner_kind,
      'owner_id', v_row.owner_id
    )::text
  );

  return v_row;
end;
$$;

-- 6c. Payable gate (boolean, no PII). SECURITY DEFINER so the checkout path can
--     check a payee the buyer cannot otherwise read under RLS.
create or replace function public.blueprint_payee_payable(
  p_owner_kind text,
  p_owner_id   uuid
)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.razorpay_linked_accounts la
    where la.owner_kind = p_owner_kind
      and la.owner_id = p_owner_id
      and la.kyc_status = 'activated'
      and la.status = 'active'
      and la.razorpay_account_id is not null
  );
$$;

-- 6d. On-ship refusal: raises unless the payee is payable. The Slice 6 checkout
--     RPC calls this for the designer (content.author_id) and the chosen NGO.
create or replace function public.blueprint_assert_payee_payable(
  p_owner_kind text,
  p_owner_id   uuid
)
returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.blueprint_payee_payable(p_owner_kind, p_owner_id) then
    raise exception '% payout account is not ready (KYC not activated)', p_owner_kind
      using errcode = 'P0001';
  end if;
end;
$$;

grant execute on function
  public.blueprint_payout_submit_kyc(text, uuid, text, text, text, text) to authenticated;
grant execute on function
  public.blueprint_payout_review_kyc(uuid, text, text, text) to authenticated;
grant execute on function
  public.blueprint_payee_payable(text, uuid) to anon, authenticated;
grant execute on function
  public.blueprint_assert_payee_payable(text, uuid) to anon, authenticated;

commit;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
