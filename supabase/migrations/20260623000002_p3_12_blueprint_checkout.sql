-- =============================================================================
-- P3.12 Slice 6 — Blueprint checkout + 3-way Razorpay Route split-at-capture
-- ADR 014 Decisions C (Route, no principal custody) + D (split algorithm).
-- Additive new tables → ADR 014 freeze waiver.
--
-- New tables:
--   blueprint_orders         — one row per purchase. Snapshots the split pcts AND
--                              the rupee amounts at order time (never recomputed).
--   blueprint_payment_splits — the 3-way record (designer / ngo / platform),
--                              mirrors sevashop_payment_splits.
--
-- Custody (Hard Rule 6): Razorpay Route splits the payment AT CAPTURE to the
-- designer + NGO linked accounts; the platform commission is the remainder that
-- stays in the SevaPremi account. SevaPremi never holds the designer/NGO
-- principal. Deliberately diverges from ADR 012 collect-then-settle.
--
-- Split (ADR Decision D, snapshot per order):
--   ngo_amt      = round(amount * ngo_pct/100)
--   platform_amt = round(amount * platform_pct/100)
--   designer_amt = amount - ngo_amt - platform_amt   (absorbs rounding)
--   Free mode never reaches checkout (RLS already unlocks active free listings).
--
-- Flow (mirrors SevaShop place → attach → record):
--   blueprint_place_order   (authenticated buyer): validates listing/amount/NGO,
--     asserts both payees are payable (Slice 5 gate), snapshots the split, writes
--     the order ('created') + 3 split rows ('pending'). No money yet.
--   blueprint_attach_payment (service-role): links the Razorpay order id.
--   blueprint_record_payment (service-role, webhook): on capture → order 'paid',
--     splits 'settled', GRANT blueprint_entitlements. Idempotent.
--
-- Hard rules: HR1 RLS-first, HR3 no client/agent write to orders/splits/
-- entitlements (SECURITY DEFINER only), HR6 non-custody, HR10 n/a (no PII here).
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- blueprint_orders
-- ---------------------------------------------------------------------------
create table if not exists public.blueprint_orders (
  id                     uuid        primary key default gen_random_uuid(),
  order_no               text        not null unique,
  buyer_id               uuid        not null references public.profiles (id) on delete restrict,
  blueprint_content_id   uuid        not null references public.content (id) on delete restrict,
  ngo_stakeholder_id     uuid        not null references public.stakeholders (id) on delete restrict,
  designer_id            uuid        not null references public.profiles (id) on delete restrict,
  pricing_mode           text        not null check (pricing_mode in ('fixed', 'pwyw')),
  amount_paise           integer     not null check (amount_paise > 0),
  -- split pct snapshot (copied from blueprint_listings at order time)
  ngo_pct                integer     not null,
  platform_pct           integer     not null,
  designer_pct           integer     not null,
  -- split rupee snapshot
  ngo_amount_paise       integer     not null check (ngo_amount_paise >= 0),
  platform_amount_paise  integer     not null check (platform_amount_paise >= 0),
  designer_amount_paise  integer     not null check (designer_amount_paise >= 0),
  razorpay_order_id      text        unique,
  razorpay_payment_id    text,
  status                 text        not null default 'created'
                           check (status in ('created', 'payment_pending', 'paid', 'failed', 'cancelled')),
  promo_code             text,       -- reserved for Slice 7 (unused here)
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint blueprint_orders_pct_sum
    check (ngo_pct + platform_pct + designer_pct = 100),
  constraint blueprint_orders_amount_split
    check (ngo_amount_paise + platform_amount_paise + designer_amount_paise = amount_paise)
);

create index if not exists blueprint_orders_buyer_idx
  on public.blueprint_orders (buyer_id, status);
create index if not exists blueprint_orders_content_idx
  on public.blueprint_orders (blueprint_content_id);
create index if not exists blueprint_orders_designer_idx
  on public.blueprint_orders (designer_id);

create trigger set_blueprint_orders_updated_at
  before update on public.blueprint_orders
  for each row execute function public.set_updated_at();

alter table public.blueprint_orders enable row level security;

-- SELECT: buyer sees own orders; the blueprint designer sees orders for their
-- blueprint (their earnings); moderators see all. No client write — orders are
-- written only by SECURITY DEFINER RPCs.
create policy "blueprint_orders_select" on public.blueprint_orders
  for select using (
    buyer_id = auth.uid()
    or designer_id = auth.uid()
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- blueprint_payment_splits (mirrors sevashop_payment_splits)
-- ---------------------------------------------------------------------------
create table if not exists public.blueprint_payment_splits (
  id                uuid        primary key default gen_random_uuid(),
  order_id          uuid        not null references public.blueprint_orders (id) on delete cascade,
  payee_kind        text        not null check (payee_kind in ('designer', 'ngo', 'platform')),
  -- stakeholder_id is set for the 'ngo' payee only; null for designer/platform
  stakeholder_id    uuid        references public.stakeholders (id),
  -- the Razorpay linked-account id the Route transfer targets (null for platform,
  -- whose share is the remainder kept in the SevaPremi account)
  payee_account_ref text,
  amount_paise      integer     not null check (amount_paise >= 0),
  transfer_ref      text,
  status            text        not null default 'pending'
                      check (status in ('pending', 'settled', 'failed', 'reversed')),
  created_at        timestamptz not null default now()
);

create index if not exists blueprint_payment_splits_order_idx
  on public.blueprint_payment_splits (order_id);

alter table public.blueprint_payment_splits enable row level security;

-- SELECT: the blueprint designer (payee) and moderators only. Splits carry the
-- payee_account_ref (the designer's / NGO's Razorpay linked-account id) which the
-- BUYER must not see — the buyer gets the rupee breakdown from blueprint_orders
-- (which holds no account refs). No client write — SECURITY DEFINER RPCs only.
create policy "blueprint_payment_splits_select" on public.blueprint_payment_splits
  for select using (
    exists (
      select 1 from public.blueprint_orders o
      where o.id = order_id and o.designer_id = auth.uid()
    )
    or public.can_moderate()
  );

-- ---------------------------------------------------------------------------
-- Grants. Both tables are read-only to authenticated (no anon — orders/splits
-- are never public). Writes are SECURITY DEFINER RPC only.
-- ---------------------------------------------------------------------------
grant select on public.blueprint_orders to authenticated;
grant select on public.blueprint_payment_splits to authenticated;

-- ---------------------------------------------------------------------------
-- blueprint_place_order — authenticated buyer places an order + records the
-- split snapshot. Returns the order; the server action then creates the Razorpay
-- order (with Route transfers) and calls blueprint_attach_payment.
-- ---------------------------------------------------------------------------
create or replace function public.blueprint_place_order(
  p_blueprint_content_id uuid,
  p_ngo_stakeholder_id   uuid,
  p_amount_paise         integer
)
returns public.blueprint_orders
language plpgsql security definer set search_path = public as $$
declare
  v_buyer        uuid := auth.uid();
  v_listing      public.blueprint_listings;
  v_author       uuid;
  v_designer_acct text;
  v_ngo_acct     text;
  v_ngo_amt      integer;
  v_platform_amt integer;
  v_designer_amt integer;
  v_order        public.blueprint_orders;
  v_order_no     text;
begin
  if v_buyer is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_listing from public.blueprint_listings
   where blueprint_content_id = p_blueprint_content_id;
  if not found or v_listing.status <> 'active' then
    raise exception 'blueprint is not for sale' using errcode = 'P0001';
  end if;
  if v_listing.pricing_mode = 'free' then
    raise exception 'free blueprints do not require checkout' using errcode = '22023';
  end if;

  -- Amount must match the listing's pricing rule.
  if v_listing.pricing_mode = 'fixed' then
    if p_amount_paise is distinct from v_listing.price_paise then
      raise exception 'amount must equal the fixed price' using errcode = '22023';
    end if;
  elsif v_listing.pricing_mode = 'pwyw' then
    if p_amount_paise < v_listing.min_pwyw_paise then
      raise exception 'amount is below the minimum' using errcode = '22023';
    end if;
  end if;

  select author_id into v_author from public.content where id = p_blueprint_content_id;
  if v_author is null then
    raise exception 'blueprint not found' using errcode = 'P0001';
  end if;
  if v_author = v_buyer then
    raise exception 'you cannot buy your own blueprint' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.blueprint_entitlements
    where buyer_id = v_buyer and blueprint_content_id = p_blueprint_content_id
  ) then
    raise exception 'you already own this blueprint' using errcode = 'P0001';
  end if;

  -- Chosen NGO must be a designer-designated option for this blueprint.
  if not exists (
    select 1 from public.blueprint_ngo_options
    where blueprint_content_id = p_blueprint_content_id
      and stakeholder_id = p_ngo_stakeholder_id
  ) then
    raise exception 'chosen NGO is not eligible for this blueprint' using errcode = '22023';
  end if;

  -- Slice 5 checkout gate: refuse if either payee's linked account is not active.
  perform public.blueprint_assert_payee_payable('designer', v_author);
  perform public.blueprint_assert_payee_payable('ngo', p_ngo_stakeholder_id);

  select razorpay_account_id into v_designer_acct from public.razorpay_linked_accounts
   where owner_kind = 'designer' and owner_id = v_author;
  select razorpay_account_id into v_ngo_acct from public.razorpay_linked_accounts
   where owner_kind = 'ngo' and owner_id = p_ngo_stakeholder_id;

  -- Deterministic coupled split; designer absorbs the rounding remainder.
  v_ngo_amt      := round(p_amount_paise * v_listing.ngo_pct      / 100.0)::integer;
  v_platform_amt := round(p_amount_paise * v_listing.platform_pct / 100.0)::integer;
  v_designer_amt := p_amount_paise - v_ngo_amt - v_platform_amt;

  v_order_no := 'BP' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.blueprint_orders (
    order_no, buyer_id, blueprint_content_id, ngo_stakeholder_id, designer_id,
    pricing_mode, amount_paise, ngo_pct, platform_pct, designer_pct,
    ngo_amount_paise, platform_amount_paise, designer_amount_paise, status
  ) values (
    v_order_no, v_buyer, p_blueprint_content_id, p_ngo_stakeholder_id, v_author,
    v_listing.pricing_mode, p_amount_paise, v_listing.ngo_pct, v_listing.platform_pct, v_listing.designer_pct,
    v_ngo_amt, v_platform_amt, v_designer_amt, 'created'
  )
  returning * into v_order;

  insert into public.blueprint_payment_splits
    (order_id, payee_kind, stakeholder_id, payee_account_ref, amount_paise)
  values
    (v_order.id, 'designer', null,                 v_designer_acct, v_designer_amt),
    (v_order.id, 'ngo',      p_ngo_stakeholder_id, v_ngo_acct,      v_ngo_amt),
    (v_order.id, 'platform', null,                 null,            v_platform_amt);

  insert into public.audit_log (entity_type, entity_id, action, actor_id, actor_kind, metadata)
  values (
    'blueprint_order', v_order.id, 'other', v_buyer, 'user',
    jsonb_build_object(
      'event', 'blueprint_order_placed',
      'amount_paise', p_amount_paise,
      'ngo_stakeholder_id', p_ngo_stakeholder_id
    )::text
  );

  return v_order;
end;
$$;

-- ---------------------------------------------------------------------------
-- blueprint_attach_payment — link the Razorpay order id (service-role only).
-- ---------------------------------------------------------------------------
create or replace function public.blueprint_attach_payment(
  p_order_id          uuid,
  p_razorpay_order_id text
)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.blueprint_orders
     set razorpay_order_id = p_razorpay_order_id,
         status = case when status = 'created' then 'payment_pending' else status end
   where id = p_order_id
     and (razorpay_order_id is null or razorpay_order_id = p_razorpay_order_id);
  if not found then
    raise exception 'blueprint order % not found or already linked to a different payment', p_order_id
      using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- blueprint_record_payment — webhook handler (service-role only). Idempotent.
-- On 'captured': order 'paid', splits 'settled', GRANT entitlement.
-- On 'failed':   order 'failed'. Refund handling is out of scope — ADR Decision
-- E sets blueprints as a non-refundable digital good.
-- ---------------------------------------------------------------------------
create or replace function public.blueprint_record_payment(
  p_razorpay_order_id   text,
  p_razorpay_payment_id text,
  p_status              text,
  p_raw                 jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_order public.blueprint_orders;
begin
  if p_status not in ('captured', 'failed') then
    raise exception 'invalid payment status %', p_status using errcode = '22023';
  end if;

  select * into v_order from public.blueprint_orders
   where razorpay_order_id = p_razorpay_order_id for update;
  if not found then
    raise exception 'no blueprint order for razorpay order %', p_razorpay_order_id
      using errcode = 'P0001';
  end if;

  -- Idempotency: 'paid' is terminal. A stale 'failed' after capture is ignored.
  if v_order.status = 'paid' then
    return;
  end if;

  if p_status = 'captured' then
    update public.blueprint_orders
       set status = 'paid', razorpay_payment_id = p_razorpay_payment_id
     where id = v_order.id;

    update public.blueprint_payment_splits
       set status = 'settled'
     where order_id = v_order.id;

    insert into public.blueprint_entitlements (buyer_id, blueprint_content_id, source)
    values (v_order.buyer_id, v_order.blueprint_content_id, 'purchase')
    on conflict (buyer_id, blueprint_content_id) do nothing;

  elsif p_status = 'failed' then
    update public.blueprint_orders
       set status = 'failed'
     where id = v_order.id and status in ('created', 'payment_pending');
  end if;

  -- Audit is best-effort: an audit_log failure (e.g. a missing monthly
  -- partition) must NEVER roll back a settled payment + entitlement grant on
  -- the money path. The buyer would otherwise be charged with no access.
  begin
    insert into public.audit_log (entity_type, entity_id, action, actor_id, actor_kind, metadata)
    values (
      'blueprint_order', v_order.id, 'other', null, 'service',
      jsonb_build_object(
        'event', 'blueprint_payment_' || p_status,
        'razorpay_payment_id', p_razorpay_payment_id
      )::text
    );
  exception when others then
    null;
  end;
end;
$$;

grant execute on function public.blueprint_place_order(uuid, uuid, integer)        to authenticated;
grant execute on function public.blueprint_attach_payment(uuid, text)             to service_role;
grant execute on function public.blueprint_record_payment(text, text, text, jsonb) to service_role;

commit;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
