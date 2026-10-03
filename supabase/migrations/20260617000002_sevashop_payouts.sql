-- =============================================================================
-- P3.9 · SevaShop payouts + settlement→payout lifecycle (ADR 011 cluster · ADR 012)
--
-- Completes the money record-keeping after capture-to-SevaPremi (ADR 012 D3):
--   merchant_settlements:  accruing --(hold elapsed)--> due --(bundled+paid)--> paid
--   payouts:               pending --(RazorpayX)--> processing/paid | failed
--
-- This slice builds the DB lifecycle (all SECURITY DEFINER, admin/service gated):
--   sevashop_mature_settlements()        accruing → due once due_on has passed
--   sevashop_create_merchant_payout()    bundle a merchant's due settlements → a
--                                        'pending' payout (links settlement.payout_id)
--   sevashop_mark_payout_paid()          payout + its settlements → paid
--
-- The actual RazorpayX transfer (pending → processing → paid) is an app-layer call
-- gated on the RBI Payment-Aggregator / nodal compliance sign-off (ADR 012 D3);
-- mark_paid records the post-transfer confirmation. `payouts` authorised by ADR 011
-- Decision A. Ledger is service/definer-write only; payee + admin read; no anon.
-- =============================================================================

create table if not exists public.payouts (
  id                  uuid primary key default gen_random_uuid(),
  payee_kind          text not null
                      check (payee_kind in ('merchant', 'kendra_operator', 'delivery_partner')),
  payee_id            uuid not null,
  razorpay_payout_ref text,
  amount_paise        integer not null check (amount_paise >= 0),
  status              text not null default 'pending'
                      check (status in ('pending', 'processing', 'paid', 'failed')),
  period_start        timestamptz,
  period_end          timestamptz,
  breakdown           jsonb not null default '{}'::jsonb,
  paid_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists payouts_payee_idx on public.payouts (payee_kind, payee_id, status);

create trigger set_payouts_updated_at
  before update on public.payouts
  for each row execute function public.set_updated_at();

-- Now that payouts exists, link the settlements ledger to it.
alter table public.merchant_settlements
  add constraint merchant_settlements_payout_fk
  foreign key (payout_id) references public.payouts (id);

alter table public.payouts enable row level security;

-- Payee reads own payouts (merchant payee for now); SevaShop admin/steward read all.
-- No client INSERT/UPDATE — the lifecycle functions are the only writers.
create policy "payouts_payee_read" on public.payouts
  for select using (
    (
      payee_kind = 'merchant'
      and exists (
        select 1 from public.merchants m
         where m.id = payee_id and m.owner_profile_id = auth.uid()
      )
    )
    or public.is_unit_admin('sevashop')
    or public.is_steward()
  );

grant select on public.payouts to authenticated;

-- Admin/service guard shared by the lifecycle functions: a service-role caller has
-- no auth.uid(); a user caller must be the SevaShop unit admin or platform steward.
-- ---------------------------------------------------------------------------
-- 1. Mature settlements whose return-window hold has elapsed: accruing → due.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_mature_settlements()
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  if auth.uid() is not null and not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not authorised' using errcode = '42501';
  end if;
  update public.merchant_settlements
     set status = 'due'
   where status = 'accruing' and due_on is not null and due_on <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.sevashop_mature_settlements() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Bundle a merchant's unlinked 'due' settlements into a single 'pending'
--    payout and link them (settlement.payout_id). Settlements stay 'due' until
--    the payout is marked paid.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_create_merchant_payout(p_merchant_id uuid)
returns public.payouts
language plpgsql security definer set search_path = public as $$
declare
  v_payout public.payouts;
  v_total  integer;
  v_from   timestamptz;
  v_count  integer;
begin
  if auth.uid() is not null and not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not authorised' using errcode = '42501';
  end if;

  select coalesce(sum(net_payable_paise), 0), min(created_at), count(*)
    into v_total, v_from, v_count
    from public.merchant_settlements
   where merchant_id = p_merchant_id and status = 'due' and payout_id is null;

  if v_total <= 0 then
    raise exception 'no due settlements for merchant %', p_merchant_id using errcode = 'P0001';
  end if;

  insert into public.payouts
    (payee_kind, payee_id, amount_paise, status, period_start, period_end, breakdown)
  values
    ('merchant', p_merchant_id, v_total, 'pending', v_from, now(),
     jsonb_build_object('settlement_count', v_count))
  returning * into v_payout;

  update public.merchant_settlements
     set payout_id = v_payout.id
   where merchant_id = p_merchant_id and status = 'due' and payout_id is null;

  return v_payout;
end;
$$;

grant execute on function public.sevashop_create_merchant_payout(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Mark a payout paid (records the post-RazorpayX confirmation) and settle its
--    linked settlements: due → paid.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_mark_payout_paid(p_payout_id uuid, p_ref text)
returns public.payouts
language plpgsql security definer set search_path = public as $$
declare
  v_payout public.payouts;
begin
  if auth.uid() is not null and not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not authorised' using errcode = '42501';
  end if;

  update public.payouts
     set status = 'paid',
         razorpay_payout_ref = coalesce(p_ref, razorpay_payout_ref),
         paid_at = now()
   where id = p_payout_id and status in ('pending', 'processing')
   returning * into v_payout;
  if not found then
    raise exception 'payout % not found or already finalised', p_payout_id using errcode = 'P0001';
  end if;

  update public.merchant_settlements
     set status = 'paid', paid_at = now()
   where payout_id = p_payout_id;

  return v_payout;
end;
$$;

grant execute on function public.sevashop_mark_payout_paid(uuid, text) to authenticated, service_role;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
