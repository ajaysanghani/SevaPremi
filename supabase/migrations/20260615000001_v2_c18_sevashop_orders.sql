-- =============================================================================
-- P3.9.5 · Cluster 18 · SevaShop orders + prepaid checkout (DB foundation)
-- Branch: feat/p3.9.5-order-prepaid-checkout
-- Apply to: SevaPremi-Test (workflow_dispatch env=test) THEN Live (gated)
--
-- ADR 011 (Accepted 14 Jun 2026): scoped v2 freeze waiver + hard-rule-6 carve-out.
-- Additive — new tables only, no existing CHECK widened. Builds the order layer on
-- the 3a catalogue + 4a inventory:
--   sevashop_orders, sevashop_order_items, sevashop_payments,
--   sevashop_payment_splits
-- + SECURITY DEFINER engine:
--   sevashop_place_order()      — create order + items + RESERVE stock (atomic)
--   sevashop_order_transition() — buyer cancel / operator pack (reserve→sale or release)
--   sevashop_record_payment()   — webhook: capture/fail a prepaid payment → confirm order
--
-- HR1 (RLS-first): every table ships RLS + GRANTs here; pgTAP negatives in
--   supabase/tests/sevashop_orders_rls_test.sql.
-- HR3 (AI never writes): no agent grants. HR6 (custody): the prepaid principal is
--   Route-split to merchant linked accounts at capture — checkout REFUSES unless
--   RAZORPAY_ROUTE_ENABLED is on and every payee has an active linked account, so a
--   SevaPremi account never captures merchant principal (carve-out per ADR 011).
--   COD is a later slice (.7).
-- HR10 (PII): contact_phone + shipping_address on sevashop_orders are RLS-scoped to
--   the buyer, the fulfilling Kendra operator, and the SevaShop unit admin (the
--   custodial ops role) ONLY — NOT the platform-wide editorial `steward`. Redact-by-
--   default admin/dashboard reads use sevashop_orders_safe (redact_phone() + address
--   dropped). pgsodium encryption is reserved for aadhaar/pan/bank (none here).
--
-- Money/stock are SERVICE/FUNCTION-WRITE ONLY: no client INSERT/UPDATE policy on
-- orders/items/payments/splits — they move exclusively through the SECURITY
-- DEFINER functions below. Orders are private (no anon grant).
--
-- Admin gate: public.is_unit_admin('sevashop') OR public.is_steward().
-- Operator = the fulfilling Kendra steward (kendras.steward_profile_id).
-- =============================================================================

-- Human-friendly order numbers: SS0000001, SS0000002, …
create sequence if not exists public.sevashop_order_seq;

-- ---------------------------------------------------------------------------
-- sevashop_orders — one buyer order, fulfilled from a single serving Kendra.
-- PII: contact_phone, shipping_address (RLS-scoped; redacted in _safe view).
-- ---------------------------------------------------------------------------
create table if not exists public.sevashop_orders (
  id                 uuid    primary key default gen_random_uuid(),
  order_no           text    not null unique
                     default ('SS' || lpad(nextval('public.sevashop_order_seq')::text, 7, '0')),
  buyer_id           uuid    not null,
  kendra_id          uuid    not null references public.kendras (id),
  locality_id        uuid,
  fulfillment_method text    not null check (fulfillment_method in ('delivery', 'pickup')),
  payment_method     text    not null check (payment_method in ('prepaid', 'cod')),
  status             text    not null default 'created'
                     check (status in (
                       'created', 'payment_pending', 'confirmed', 'packed',
                       'dispatched', 'ready_for_pickup', 'out_for_delivery',
                       'delivered', 'picked_up', 'closed',
                       'cancelled', 'payment_failed', 'returned', 'rto', 'refunded')),
  subtotal_paise     integer not null default 0 check (subtotal_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  discount_paise     integer not null default 0 check (discount_paise >= 0),
  points_redeemed    integer not null default 0 check (points_redeemed >= 0),
  tax_paise          integer not null default 0 check (tax_paise >= 0),
  total_paise        integer not null default 0 check (total_paise >= 0),
  -- PII (HR10): scoped by RLS; redacted/omitted in sevashop_orders_safe.
  contact_name       text,
  contact_phone      text,
  shipping_address   text,
  pickup_at          timestamptz,
  cancel_reason      text,
  placed_at          timestamptz not null default now(),
  confirmed_at       timestamptz,
  packed_at          timestamptz,
  created_by         uuid    not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists sevashop_orders_buyer_idx  on public.sevashop_orders (buyer_id, status);
create index if not exists sevashop_orders_kendra_idx on public.sevashop_orders (kendra_id, status);

create trigger set_sevashop_orders_updated_at
  before update on public.sevashop_orders
  for each row execute function public.set_updated_at();

alter table public.sevashop_orders enable row level security;

-- PII-bearing table: read is the buyer (own), the fulfilling Kendra operator (must
-- see address/phone to fulfil), and the SevaShop unit admin (custodial ops/disputes).
-- The platform-wide editorial `steward` is intentionally NOT here — it reads the
-- redacted sevashop_orders_safe view instead (HR10).
create policy "sevashop_orders_buyer_read" on public.sevashop_orders
  for select using (buyer_id = auth.uid());
create policy "sevashop_orders_operator_read" on public.sevashop_orders
  for select using (
    public.is_unit_admin('sevashop')
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  );

-- No client INSERT/UPDATE — orders move only through the SECURITY DEFINER engine.
grant select on public.sevashop_orders to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_order_items — line items, with commission + payable snapshots.
-- ---------------------------------------------------------------------------
create table if not exists public.sevashop_order_items (
  id                     uuid    primary key default gen_random_uuid(),
  order_id               uuid    not null references public.sevashop_orders (id) on delete cascade,
  product_id             uuid    not null references public.sevashop_products (id),
  merchant_id            uuid    not null references public.merchants (id),
  agreement_id           uuid    references public.merchant_agreements (id),
  qty                    integer not null check (qty > 0),
  unit_price_paise       integer not null check (unit_price_paise >= 0),
  tax_paise              integer not null default 0 check (tax_paise >= 0),
  line_total_paise       integer not null check (line_total_paise >= 0),
  commission_pct_snapshot numeric(5, 2) not null default 0,
  merchant_payable_paise integer not null default 0 check (merchant_payable_paise >= 0),
  title_snapshot         text    not null,
  created_at             timestamptz not null default now()
);

create index if not exists sevashop_order_items_order_idx    on public.sevashop_order_items (order_id);
create index if not exists sevashop_order_items_merchant_idx on public.sevashop_order_items (merchant_id);

alter table public.sevashop_order_items enable row level security;

create policy "sevashop_order_items_read" on public.sevashop_order_items
  for select using (
    exists (
      select 1 from public.sevashop_orders o
      where o.id = order_id
        and (
          o.buyer_id = auth.uid()
          or public.is_unit_admin('sevashop') or public.is_steward()
          or exists (select 1 from public.kendras k where k.id = o.kendra_id and k.steward_profile_id = auth.uid())
          or exists (select 1 from public.merchants m where m.id = sevashop_order_items.merchant_id and m.owner_profile_id = auth.uid())
        )
    )
  );

grant select on public.sevashop_order_items to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_payments — one prepaid Razorpay payment attempt per order.
-- Service/function-write only (created server-side, captured via webhook).
-- ---------------------------------------------------------------------------
create table if not exists public.sevashop_payments (
  id                  uuid    primary key default gen_random_uuid(),
  order_id            uuid    not null references public.sevashop_orders (id) on delete cascade,
  razorpay_order_id   text    not null unique,
  razorpay_payment_id text,
  amount_paise        integer not null check (amount_paise >= 0),
  status              text    not null default 'created'
                      check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  method              text,
  raw                 jsonb   not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists sevashop_payments_order_idx on public.sevashop_payments (order_id);

create trigger set_sevashop_payments_updated_at
  before update on public.sevashop_payments
  for each row execute function public.set_updated_at();

alter table public.sevashop_payments enable row level security;

create policy "sevashop_payments_read" on public.sevashop_payments
  for select using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (
      select 1 from public.sevashop_orders o
      where o.id = order_id and o.buyer_id = auth.uid()
    )
  );

-- No client write policy — created/updated by service-role + SECURITY DEFINER only.
grant select on public.sevashop_payments to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_payment_splits — Razorpay Route transfers (merchant/operator/platform).
-- Admin-read only; service/function-write only.
-- ---------------------------------------------------------------------------
create table if not exists public.sevashop_payment_splits (
  id                uuid    primary key default gen_random_uuid(),
  payment_id        uuid    not null references public.sevashop_payments (id) on delete cascade,
  payee_kind        text    not null check (payee_kind in ('merchant', 'kendra_operator', 'platform')),
  payee_account_ref text,
  amount_paise      integer not null check (amount_paise >= 0),
  transfer_ref      text,
  status            text    not null default 'pending'
                    check (status in ('pending', 'processing', 'settled', 'failed', 'reversed')),
  created_at        timestamptz not null default now()
);

create index if not exists sevashop_payment_splits_payment_idx
  on public.sevashop_payment_splits (payment_id);

alter table public.sevashop_payment_splits enable row level security;

create policy "sevashop_payment_splits_admin_read" on public.sevashop_payment_splits
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

grant select on public.sevashop_payment_splits to authenticated;

-- redact_phone(phone text) already exists from the v2 baseline
-- (20260523000001_v2_c0_extensions.sql) — it masks to '***' || last 2 chars and is
-- shared by stakeholders_safe / saathi_applications_safe. We REUSE it here (do NOT
-- redefine: CREATE OR REPLACE cannot rename its 'phone' parameter, and other _safe
-- views depend on it). The view below calls public.redact_phone(contact_phone).

-- sevashop_orders_safe — redact-by-default editorial projection (HR10 column
-- allowlist): contact_phone masked, shipping_address dropped. Intentionally
-- security_invoker = false (a redacted-editorial *definer* view) so the platform
-- editorial `steward` — who is excluded from the raw table's RLS — can read orders
-- in redacted form WITHOUT ever touching raw PII. The WHERE predicate re-scopes
-- rows to buyer / fulfilling operator / SevaShop admin / steward, so it never
-- exposes all orders to every authenticated user.
create or replace view public.sevashop_orders_safe
with (security_invoker = false) as
select
  o.id, o.order_no, o.buyer_id, o.kendra_id, o.locality_id,
  o.fulfillment_method, o.payment_method, o.status,
  o.subtotal_paise, o.delivery_fee_paise, o.discount_paise, o.points_redeemed,
  o.tax_paise, o.total_paise,
  o.contact_name,
  public.redact_phone(o.contact_phone) as contact_phone,
  o.pickup_at, o.cancel_reason,
  o.placed_at, o.confirmed_at, o.packed_at, o.created_by, o.created_at, o.updated_at
from public.sevashop_orders o
where o.buyer_id = auth.uid()
   or public.is_unit_admin('sevashop')
   or public.is_steward()
   or exists (select 1 from public.kendras k where k.id = o.kendra_id and k.steward_profile_id = auth.uid());

comment on view public.sevashop_orders_safe is
  'P3.9.5: redact-by-default projection of sevashop_orders. contact_phone masked via '
  'redact_phone(); shipping_address omitted (allowlist). security_invoker=false '
  '(definer) with an explicit buyer/operator/admin/steward predicate so editorial '
  'stewards (excluded from the raw table RLS) read redacted PII only.';

grant select on public.sevashop_orders_safe to authenticated;

-- =============================================================================
-- ENGINE — SECURITY DEFINER functions (the only writers of orders/stock/payments)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- sevashop_place_order — create a prepaid order from a single serving Kendra,
-- reserving stock atomically. p_items: jsonb [{ "product_id": uuid, "qty": int }].
-- Returns the new order row (status 'created'). Caller then creates the Razorpay
-- order + payment record server-side and moves the order to 'payment_pending'.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_place_order(
  p_kendra_id        uuid,
  p_serviceability_id uuid,
  p_fulfillment      text,
  p_payment_method   text,
  p_contact_name     text,
  p_contact_phone    text,
  p_shipping_address text,
  p_items            jsonb
)
returns public.sevashop_orders
language plpgsql security definer set search_path = public as $$
declare
  v_caller   uuid := auth.uid();
  v_order    public.sevashop_orders;
  v_item     record;
  v_product  public.sevashop_products;
  v_inv      public.kendra_inventory;
  v_agreement public.merchant_agreements;
  v_qty      integer;
  v_line_total integer;
  v_line_tax integer;
  v_commission_pct numeric(5,2);
  v_commission integer;
  v_subtotal integer := 0;
  v_tax_total integer := 0;
  v_delivery_fee integer := 0;
  v_free_above integer;
  v_locality uuid;
  v_total    integer;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_fulfillment not in ('delivery', 'pickup') then
    raise exception 'invalid fulfillment_method %', p_fulfillment using errcode = '22023';
  end if;
  -- This slice (P3.9.5) ships prepaid only; COD is P3.9.7.
  if p_payment_method <> 'prepaid' then
    raise exception 'only prepaid checkout is available' using errcode = '22023';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'cart is empty' using errcode = '22023';
  end if;

  -- Serving Kendra must be active.
  perform 1 from public.kendras
   where id = p_kendra_id and status = 'active' and deleted_at is null;
  if not found then
    raise exception 'Kendra % is not available', p_kendra_id using errcode = 'P0001';
  end if;

  -- Resolve delivery fee from the serviceability row (tamper-proof; client may
  -- not set the fee). Pickup is always free.
  if p_fulfillment = 'delivery' then
    select delivery_fee_paise, free_above_paise, locality_id
      into v_delivery_fee, v_free_above, v_locality
      from public.kendra_serviceability
     where id = p_serviceability_id and kendra_id = p_kendra_id and is_active = true;
    if not found then
      raise exception 'delivery is not available for this area' using errcode = 'P0001';
    end if;
  else
    select locality_id into v_locality from public.kendras where id = p_kendra_id;
  end if;

  -- Create the order shell first so items can FK to it.
  insert into public.sevashop_orders
    (buyer_id, kendra_id, locality_id, fulfillment_method, payment_method, status,
     contact_name, contact_phone, shipping_address, created_by)
  values
    (v_caller, p_kendra_id, v_locality, p_fulfillment, 'prepaid', 'created',
     p_contact_name,
     p_contact_phone,
     case when p_fulfillment = 'delivery' then p_shipping_address else null end,
     v_caller)
  returning * into v_order;

  -- Walk the cart: validate, price, reserve.
  for v_item in
    select (elem->>'product_id')::uuid as product_id,
           (elem->>'qty')::integer     as qty
      from jsonb_array_elements(p_items) elem
  loop
    v_qty := v_item.qty;
    if v_qty is null or v_qty <= 0 then
      raise exception 'invalid quantity for product %', v_item.product_id using errcode = '22023';
    end if;

    select * into v_product from public.sevashop_products
     where id = v_item.product_id and status = 'active' and deleted_at is null;
    if not found then
      raise exception 'product % is not available', v_item.product_id using errcode = 'P0001';
    end if;

    -- Inventory at THIS Kendra for the product's merchant.
    select * into v_inv from public.kendra_inventory
     where kendra_id = p_kendra_id and product_id = v_product.id and merchant_id = v_product.merchant_id
     for update;
    if not found or (v_inv.qty_on_hand - v_inv.qty_reserved) < v_qty then
      raise exception 'insufficient stock for "%" at this Kendra', v_product.title using errcode = 'P0001';
    end if;

    -- Commission snapshot from the merchant's active agreement (if any).
    select * into v_agreement from public.merchant_agreements
     where merchant_id = v_product.merchant_id and status = 'active'
     order by effective_from desc limit 1;
    v_commission_pct := coalesce(v_agreement.commission_pct, 0);

    v_line_total := v_product.price_paise * v_qty;
    v_line_tax   := round(v_line_total::numeric * v_product.tax_rate_bps / 10000)::integer;
    v_commission := round(v_line_total::numeric * v_commission_pct / 100)::integer;

    insert into public.sevashop_order_items
      (order_id, product_id, merchant_id, agreement_id, qty, unit_price_paise, tax_paise,
       line_total_paise, commission_pct_snapshot, merchant_payable_paise, title_snapshot)
    values
      (v_order.id, v_product.id, v_product.merchant_id, v_agreement.id, v_qty,
       v_product.price_paise, v_line_tax, v_line_total, v_commission_pct,
       greatest(v_line_total - v_commission, 0), v_product.title);

    -- Reserve: qty_reserved += qty (qty_on_hand unchanged until 'packed').
    update public.kendra_inventory
       set qty_reserved = qty_reserved + v_qty, updated_at = now()
     where id = v_inv.id;

    insert into public.kendra_stock_ledger
      (kendra_id, product_id, merchant_id, delta, reason, ref_type, ref_id, balance_after, created_by)
    values
      (p_kendra_id, v_product.id, v_product.merchant_id, -v_qty, 'reserve',
       'sevashop_order', v_order.id, v_inv.qty_on_hand, v_caller);

    v_subtotal  := v_subtotal + v_line_total;
    v_tax_total := v_tax_total + v_line_tax;
  end loop;

  -- Free delivery over threshold.
  if p_fulfillment = 'delivery' and v_free_above is not null and v_subtotal >= v_free_above then
    v_delivery_fee := 0;
  end if;

  v_total := v_subtotal + v_tax_total + v_delivery_fee;

  update public.sevashop_orders
     set subtotal_paise = v_subtotal,
         tax_paise = v_tax_total,
         delivery_fee_paise = v_delivery_fee,
         total_paise = v_total
   where id = v_order.id
   returning * into v_order;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('sevashop_order', v_order.id, 'sevashop_order_created', v_caller,
          jsonb_build_object('total_paise', v_total, 'kendra_id', p_kendra_id));

  return v_order;
end;
$$;

grant execute on function public.sevashop_place_order(uuid, uuid, text, text, text, text, text, jsonb)
  to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_attach_payment — link a freshly-created Razorpay order (with its Route
-- transfer plan) to a SevaShop order and move it to 'payment_pending'. The split
-- intents (merchant principal via Route) are recorded so settlement (.7) can
-- reconcile them. Service-role only (called server-side after sevashop_place_order,
-- before the buyer pays). p_splits: jsonb [{ "payee_kind", "payee_account_ref",
-- "amount_paise" }].
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_attach_payment(
  p_order_id          uuid,
  p_razorpay_order_id text,
  p_amount_paise      integer,
  p_splits            jsonb default '[]'::jsonb
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_payment_id uuid;
begin
  insert into public.sevashop_payments (order_id, razorpay_order_id, amount_paise, status)
  values (p_order_id, p_razorpay_order_id, p_amount_paise, 'created')
  on conflict (razorpay_order_id) do nothing
  returning id into v_payment_id;

  if v_payment_id is null then
    select id into v_payment_id from public.sevashop_payments
     where razorpay_order_id = p_razorpay_order_id;
  end if;

  insert into public.sevashop_payment_splits (payment_id, payee_kind, payee_account_ref, amount_paise)
  select v_payment_id,
         elem->>'payee_kind',
         elem->>'payee_account_ref',
         (elem->>'amount_paise')::integer
    from jsonb_array_elements(coalesce(p_splits, '[]'::jsonb)) elem
   where (elem->>'amount_paise')::integer > 0;

  update public.sevashop_orders
     set status = 'payment_pending'
   where id = p_order_id and status = 'created';
end;
$$;

grant execute on function public.sevashop_attach_payment(uuid, text, integer, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- sevashop_record_payment — webhook handler: capture or fail a prepaid payment.
-- Idempotent. On 'captured' → order 'confirmed'. On 'failed' → 'payment_failed'
-- + release reserved stock. Service-role only.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_record_payment(
  p_razorpay_order_id   text,
  p_razorpay_payment_id text,
  p_status              text,
  p_method              text default null,
  p_raw                 jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_pay   public.sevashop_payments;
  v_order public.sevashop_orders;
  v_item  record;
  v_bal   integer;
begin
  if p_status not in ('captured', 'failed', 'authorized', 'refunded') then
    raise exception 'invalid payment status %', p_status using errcode = '22023';
  end if;

  select * into v_pay from public.sevashop_payments
   where razorpay_order_id = p_razorpay_order_id for update;
  if not found then
    raise exception 'no payment for razorpay order %', p_razorpay_order_id using errcode = 'P0001';
  end if;

  -- Idempotency: 'captured' is terminal. Once captured, ignore any later non-refund
  -- status (Razorpay can deliver a stale 'failed' for an earlier attempt after the
  -- successful capture on the same order — that must NOT release sold stock or flip
  -- the confirmed order). Only a 'refunded' event may follow (handled in .8).
  if v_pay.status in ('captured', 'refunded') and p_status <> 'refunded' then
    return;
  end if;

  update public.sevashop_payments
     set status = p_status,
         razorpay_payment_id = coalesce(p_razorpay_payment_id, razorpay_payment_id),
         method = coalesce(p_method, method),
         raw = coalesce(p_raw, raw)
   where id = v_pay.id;

  select * into v_order from public.sevashop_orders where id = v_pay.order_id for update;
  if not found then
    raise exception 'order % not found for payment', v_pay.order_id using errcode = 'P0001';
  end if;

  if p_status = 'captured' then
    if v_order.status in ('created', 'payment_pending') then
      update public.sevashop_orders
         set status = 'confirmed', confirmed_at = now()
       where id = v_order.id;
    end if;
  elsif p_status = 'failed' then
    if v_order.status in ('created', 'payment_pending') then
      -- Release reserved stock.
      for v_item in select * from public.sevashop_order_items where order_id = v_order.id loop
        update public.kendra_inventory
           set qty_reserved = greatest(qty_reserved - v_item.qty, 0), updated_at = now()
         where kendra_id = v_order.kendra_id
           and product_id = v_item.product_id
           and merchant_id = v_item.merchant_id
        returning qty_on_hand into v_bal;

        insert into public.kendra_stock_ledger
          (kendra_id, product_id, merchant_id, delta, reason, ref_type, ref_id, balance_after, created_by)
        values
          (v_order.kendra_id, v_item.product_id, v_item.merchant_id, v_item.qty, 'release',
           'sevashop_order', v_order.id, coalesce(v_bal, 0), null);
      end loop;

      update public.sevashop_orders
         set status = 'payment_failed'
       where id = v_order.id;
    end if;
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('sevashop_order', v_order.id, 'sevashop_payment_' || p_status, null,
          jsonb_build_object('razorpay_order_id', p_razorpay_order_id,
                             'razorpay_payment_id', p_razorpay_payment_id));
end;
$$;

grant execute on function public.sevashop_record_payment(text, text, text, text, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- sevashop_order_transition — buyer cancel (pre-payment) / operator pack.
-- P3.9.5 transitions:
--   buyer            : payment_pending|created → cancelled  (release stock)
--   operator/admin   : confirmed → packed                  (reserve → sale)
--   operator/admin   : created|payment_pending|confirmed → cancelled (release)
-- Dispatch/delivery transitions land in P3.9.6.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_order_transition(
  p_order_id uuid,
  p_status   text,
  p_reason   text default null
)
returns public.sevashop_orders
language plpgsql security definer set search_path = public as $$
declare
  v_caller   uuid := auth.uid();
  v_order    public.sevashop_orders;
  v_is_admin boolean;
  v_is_operator boolean;
  v_is_buyer boolean;
  v_item     record;
  v_bal      integer;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_order from public.sevashop_orders where id = p_order_id for update;
  if not found then
    raise exception 'order % not found', p_order_id using errcode = 'P0001';
  end if;

  v_is_admin := public.is_unit_admin('sevashop') or public.is_steward();
  v_is_operator := exists (
    select 1 from public.kendras k where k.id = v_order.kendra_id and k.steward_profile_id = v_caller
  );
  v_is_buyer := v_order.buyer_id = v_caller;

  if p_status = 'cancelled' then
    if not (v_is_admin or v_is_operator
            or (v_is_buyer and v_order.status in ('created', 'payment_pending'))) then
      raise exception 'you cannot cancel this order now' using errcode = '42501';
    end if;
    if v_order.status not in ('created', 'payment_pending', 'confirmed') then
      raise exception 'order cannot be cancelled from %', v_order.status using errcode = 'P0001';
    end if;
    -- Release reserved stock.
    for v_item in select * from public.sevashop_order_items where order_id = v_order.id loop
      update public.kendra_inventory
         set qty_reserved = greatest(qty_reserved - v_item.qty, 0), updated_at = now()
       where kendra_id = v_order.kendra_id and product_id = v_item.product_id
         and merchant_id = v_item.merchant_id
      returning qty_on_hand into v_bal;
      insert into public.kendra_stock_ledger
        (kendra_id, product_id, merchant_id, delta, reason, ref_type, ref_id, balance_after, created_by)
      values
        (v_order.kendra_id, v_item.product_id, v_item.merchant_id, v_item.qty, 'release',
         'sevashop_order', v_order.id, coalesce(v_bal, 0), v_caller);
    end loop;

    update public.sevashop_orders
       set status = 'cancelled', cancel_reason = p_reason
     where id = v_order.id returning * into v_order;

  elsif p_status = 'packed' then
    if not (v_is_admin or v_is_operator) then
      raise exception 'only the Kendra operator can pack orders' using errcode = '42501';
    end if;
    if v_order.status <> 'confirmed' then
      raise exception 'only confirmed orders can be packed (was %)', v_order.status using errcode = 'P0001';
    end if;
    -- Convert reservation → sale: qty_on_hand -= qty, qty_reserved -= qty.
    for v_item in select * from public.sevashop_order_items where order_id = v_order.id loop
      update public.kendra_inventory
         set qty_on_hand  = greatest(qty_on_hand - v_item.qty, 0),
             qty_reserved = greatest(qty_reserved - v_item.qty, 0),
             updated_at = now()
       where kendra_id = v_order.kendra_id and product_id = v_item.product_id
         and merchant_id = v_item.merchant_id
      returning qty_on_hand into v_bal;
      insert into public.kendra_stock_ledger
        (kendra_id, product_id, merchant_id, delta, reason, ref_type, ref_id, balance_after, created_by)
      values
        (v_order.kendra_id, v_item.product_id, v_item.merchant_id, -v_item.qty, 'sale',
         'sevashop_order', v_order.id, coalesce(v_bal, 0), v_caller);
    end loop;

    update public.sevashop_orders
       set status = 'packed', packed_at = now()
     where id = v_order.id returning * into v_order;

  else
    raise exception 'unsupported transition to % in this slice', p_status using errcode = '22023';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('sevashop_order', v_order.id, 'sevashop_order_' || p_status, v_caller,
          jsonb_build_object('reason', p_reason));

  return v_order;
end;
$$;

grant execute on function public.sevashop_order_transition(uuid, text, text) to authenticated;

-- =============================================================================
-- KNOWN FOLLOW-UP (P3.9.6): orders left in 'payment_pending' (buyer abandons the
-- Razorpay modal) hold reserved stock until a 'payment.failed' webhook arrives. Add
-- a scheduled sweeper to release reservations on payment_pending orders older than
-- N minutes once delivery lands. Tracked in the slice notes, not blocking flag-off.
-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
