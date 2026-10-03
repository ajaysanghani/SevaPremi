-- =============================================================================
-- P3.9 · SevaShop drop-ship-first checkout (implements ADR 012)
--
-- ADR 012 launches SevaShop drop-ship: merchants hold + ship their own stock,
-- there is NO serving Kendra and NO platform inventory at launch. This migration
-- makes the checkout path work without a Kendra, WITHOUT removing the Kendra
-- machinery (kept dormant for later reactivation per ADR 012 D4):
--
--   1. sevashop_orders.kendra_id  → nullable.
--   2. sevashop_place_order_dropship()  → new Kendra-free placement (no inventory
--      reserve, no stock ledger; prepaid + delivery only).
--   3. sevashop_record_payment() / sevashop_order_transition()  → re-declared with
--      an `if kendra_id is not null` guard around every kendra_inventory /
--      kendra_stock_ledger write, so a null-Kendra (drop-ship) order does not try
--      to insert a ledger row with kendra_id = null (NOT NULL / FK violation).
--
-- The Kendra placement fn (sevashop_place_order) and the operator/inventory paths
-- are left intact. Settlement-hold mechanism, multi-merchant cart, and 3PL/dispatch
-- are out of this slice (ADR 012 open items).
-- =============================================================================

-- 1. Orders may now exist without a serving Kendra (drop-ship).
alter table public.sevashop_orders alter column kendra_id drop not null;

-- ---------------------------------------------------------------------------
-- 2. sevashop_place_order_dropship — Kendra-free placement. Mirrors
--    sevashop_place_order's pricing / commission / audit, minus Kendra
--    validation, serviceability, inventory reservation and stock ledger.
--    Prepaid + delivery only (pickup returns with the Kendra layer).
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_place_order_dropship(
  p_fulfillment      text,
  p_contact_name     text,
  p_contact_phone    text,
  p_shipping_address text,
  p_items            jsonb
)
returns public.sevashop_orders
language plpgsql security definer set search_path = public as $$
declare
  v_caller    uuid := auth.uid();
  v_order     public.sevashop_orders;
  v_item      record;
  v_product   public.sevashop_products;
  v_agreement public.merchant_agreements;
  v_qty       integer;
  v_line_total integer;
  v_line_tax  integer;
  v_commission_pct numeric(5,2);
  v_commission integer;
  v_subtotal  integer := 0;
  v_tax_total integer := 0;
  v_total     integer;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  -- Drop-ship pilot: delivery only (pickup returns with the Kendra layer).
  if p_fulfillment <> 'delivery' then
    raise exception 'only delivery is available' using errcode = '22023';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'cart is empty' using errcode = '22023';
  end if;

  insert into public.sevashop_orders
    (buyer_id, kendra_id, locality_id, fulfillment_method, payment_method, status,
     contact_name, contact_phone, shipping_address, created_by)
  values
    (v_caller, null, null, 'delivery', 'prepaid', 'created',
     p_contact_name, p_contact_phone, p_shipping_address, v_caller)
  returning * into v_order;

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

    v_subtotal  := v_subtotal + v_line_total;
    v_tax_total := v_tax_total + v_line_tax;
  end loop;

  -- Delivery billed by the 3PL later; 0 at launch (ADR 012 open #2/#3).
  v_total := v_subtotal + v_tax_total;

  update public.sevashop_orders
     set subtotal_paise = v_subtotal,
         tax_paise = v_tax_total,
         delivery_fee_paise = 0,
         total_paise = v_total
   where id = v_order.id
   returning * into v_order;

  perform public.sevashop_audit('sevashop_order', v_order.id, 'sevashop_order_created', v_caller,
            jsonb_build_object('total_paise', v_total, 'fulfilment', 'dropship'));

  return v_order;
end;
$$;

grant execute on function public.sevashop_place_order_dropship(text, text, text, text, jsonb)
  to authenticated;

-- ---------------------------------------------------------------------------
-- 3a. sevashop_record_payment — guard the payment_failed inventory release so a
--     null-Kendra (drop-ship) order does not write kendra_stock_ledger.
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
      -- Drop-ship orders (kendra_id is null) hold no platform inventory.
      if v_order.kendra_id is not null then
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
      end if;

      update public.sevashop_orders
         set status = 'payment_failed'
       where id = v_order.id;
    end if;
  end if;

  perform public.sevashop_audit('sevashop_order', v_order.id, 'sevashop_payment_' || p_status, null,
            jsonb_build_object('razorpay_order_id', p_razorpay_order_id,
                               'razorpay_payment_id', p_razorpay_payment_id));
end;
$$;

grant execute on function public.sevashop_record_payment(text, text, text, text, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 3b. sevashop_order_transition — guard the cancel / pack inventory writes so a
--     null-Kendra (drop-ship) order does not touch kendra_inventory / ledger.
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
    if v_order.kendra_id is not null then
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
    end if;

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
    if v_order.kendra_id is not null then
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
    end if;

    update public.sevashop_orders
       set status = 'packed', packed_at = now()
     where id = v_order.id returning * into v_order;

  else
    raise exception 'unsupported transition to % in this slice', p_status using errcode = '22023';
  end if;

  perform public.sevashop_audit('sevashop_order', v_order.id, 'sevashop_order_' || p_status, v_caller,
            jsonb_build_object('reason', p_reason));

  return v_order;
end;
$$;

grant execute on function public.sevashop_order_transition(uuid, text, text) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
