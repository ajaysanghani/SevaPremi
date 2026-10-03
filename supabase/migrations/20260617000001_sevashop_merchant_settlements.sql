-- =============================================================================
-- P3.9 · SevaShop merchant settlements ledger (ADR 011 cluster · ADR 012 D3)
--
-- SevaPremi captures the full payment (ADR 012 D3) and settles merchants out of
-- band. This adds the `merchant_settlements` ledger (authorised by ADR 011
-- Decision A — it was specced but never built; only catalogue/inventory/checkout
-- shipped) and ACCRUES a settlement the moment an order is confirmed (payment
-- captured), via a SECURITY DEFINER trigger — no re-edit of the payment function.
--
-- Accrual policy (founder-confirmed 17 Jun 2026): accrue AT CAPTURE as 'accruing',
-- become 'due' after a 7-day return-window hold, 'paid' by the payout engine
-- (RazorpayX — separate slice, gated on the PA/nodal compliance sign-off).
--
-- Ledger is SERVICE/trigger-write only (no client INSERT/UPDATE). Read = merchant
-- owner + SevaShop admin/steward. Financial data → no anon grant.
-- =============================================================================

create table if not exists public.merchant_settlements (
  id                uuid primary key default gen_random_uuid(),
  merchant_id       uuid not null references public.merchants (id),
  order_id          uuid references public.sevashop_orders (id),
  source            text not null default 'sale' check (source in ('sale', 'return_adj')),
  gross_paise       integer not null check (gross_paise >= 0),
  commission_paise  integer not null default 0 check (commission_paise >= 0),
  net_payable_paise integer not null check (net_payable_paise >= 0),
  status            text not null default 'accruing'
                    check (status in ('accruing', 'due', 'paid', 'reversed')),
  due_on            timestamptz,
  paid_at           timestamptz,
  payout_id         uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists merchant_settlements_merchant_idx
  on public.merchant_settlements (merchant_id, status);
create index if not exists merchant_settlements_order_idx
  on public.merchant_settlements (order_id);

create trigger set_merchant_settlements_updated_at
  before update on public.merchant_settlements
  for each row execute function public.set_updated_at();

alter table public.merchant_settlements enable row level security;

-- Merchant owner reads own settlements; SevaShop admin/steward read all. No client
-- INSERT/UPDATE policy — the accrual trigger + payout engine (both SECURITY DEFINER)
-- are the only writers.
create policy "merchant_settlements_owner_read" on public.merchant_settlements
  for select using (
    exists (
      select 1 from public.merchants m
       where m.id = merchant_id and m.owner_profile_id = auth.uid()
    )
    or public.is_unit_admin('sevashop')
    or public.is_steward()
  );

grant select on public.merchant_settlements to authenticated;

-- ---------------------------------------------------------------------------
-- Accrue settlements when an order becomes 'confirmed' (payment captured). One
-- row per merchant on the order: gross = Σ line_total, commission = Σ(line_total
-- − merchant_payable), net = Σ merchant_payable. Idempotent (guarded on the
-- status edge + a not-exists check, so a re-confirm or double webhook is a no-op).
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_accrue_on_confirm()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'confirmed'
     and old.status is distinct from 'confirmed'
     and not exists (select 1 from public.merchant_settlements where order_id = new.id) then
    insert into public.merchant_settlements
      (merchant_id, order_id, source, gross_paise, commission_paise, net_payable_paise,
       status, due_on)
    select oi.merchant_id, new.id, 'sale',
           sum(oi.line_total_paise),
           sum(oi.line_total_paise - oi.merchant_payable_paise),
           sum(oi.merchant_payable_paise),
           'accruing', now() + interval '7 days'
      from public.sevashop_order_items oi
     where oi.order_id = new.id
     group by oi.merchant_id;
  end if;
  return new;
end;
$$;

create trigger sevashop_accrue_settlements
  after update of status on public.sevashop_orders
  for each row execute function public.sevashop_accrue_on_confirm();

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
